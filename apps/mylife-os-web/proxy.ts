// Next.js tools for building responses (redirect, continue) and typing requests
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// List of supported languages (en, lo, th, zh) and the Locale type
import { LOCALES, type Locale } from "@workspace/shared/locale/common";

// AUTH_TOKEN_NAME: cookie name that stores the login token
// PROTECTED_ROUTE_PREFIXES: paths that require login (e.g. "/dashboard")
import { AUTH_TOKEN_NAME, PROTECTED_ROUTE_PREFIXES } from "./config/constants";

// Work out the API server URL and the tRPC path from environment variables
import { resolveApiBaseUrl, resolveTrpcPath } from "./lib/api-url/api-url.js";

// Adds the visitor's real IP address to request headers
import { withClientIp } from "./lib/client-ip/client-ip";

// Name of the cookie that stores the user's chosen language
import { LOCALE_COOKIE } from "./lib/i18n/languages";

// Helpers for Content Security Policy (CSP), a browser security rule
import {
  NONCE_HEADER, // header name used to pass the nonce to Next.js
  buildContentSecurityPolicy, // builds the CSP string
  contentSecurityPolicyHeader, // picks enforce or report-only header name
  createNonce, // creates a random one-time value
} from "./lib/security-headers/content-security-policy";


// Fallback language when no valid language cookie exists
const DEFAULT_LOCALE = "en";


// Type guard: returns true if the string is a supported locale.
// TypeScript then treats the value as type Locale.
const isLocale = (value: string): value is Locale =>
  LOCALES.includes(value as Locale);


// Reads the user's language from the cookie.
// Returns the default language if the cookie is missing or invalid.
const getLocale = (request: NextRequest): Locale => {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  if (cookieLocale && isLocale(cookieLocale)) {
    return cookieLocale;
  }
  return DEFAULT_LOCALE;
};


// Splits a path like "/lo/dashboard" into its language and the rest.
// Example: "/lo/dashboard" -> { locale: "lo", pathWithoutLocale: "/dashboard" }
const stripLocalePrefix = (
  pathname: string
): { locale: Locale | null; pathWithoutLocale: string } => {
  // Split by "/" and remove empty pieces
  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0];


  // If the first piece is a supported language, separate it from the rest
  if (firstSegment && isLocale(firstSegment)) {
    const rest = segments.slice(1).join("/");
    return {
      locale: firstSegment,
      // If nothing is left, the path is the home page "/"
      pathWithoutLocale: rest ? `/${rest}` : "/",
    };
  }


  // No language prefix found: return the path unchanged
  return {
    locale: null,
    pathWithoutLocale: pathname || "/",
  };
};


// Returns true for paths that need no language or login handling
const isBypassedPath = (pathname: string): boolean => {
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") || // Next.js internal files
    pathname === "/favicon.ico" ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    // Generated SEO images (app/icon.tsx, app/opengraph-image.tsx, ...) have no extension.
    pathname === "/icon" ||
    pathname === "/apple-icon" ||
    pathname === "/opengraph-image"
  ) {
    return true;
  }


  // Any path ending in a file extension (.png, .css, .js ...) is a static file
  return /\.[a-zA-Z0-9]+$/.test(pathname);
};


/** Continues to the page. Next.js reads the nonce from the request and puts it on its own scripts. */
const nextWithPolicy = (request: NextRequest): NextResponse => {
  // Random one-time value, new for every request
  const nonce = createNonce();

  // Build the CSP string: which scripts and connections the browser may allow
  const policy = buildContentSecurityPolicy({
    nonce,
    apiBaseUrl: resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL, process.env.NEXT_PUBLIC_API_BASE_URL),
    isDevelopment: process.env.NODE_ENV === "development", // looser rules in dev
  });


  // Copy the request headers, then add the nonce and policy
  // so Next.js can read them while rendering the page
  const headers = new Headers(request.headers);
  headers.set(NONCE_HEADER, nonce);
  headers.set("Content-Security-Policy", policy);

  // Continue to the page using the modified request headers
  const response = NextResponse.next({ request: { headers } });

  // Send the policy to the browser on the response.
  // If WEB_CSP_REPORT_ONLY is set, the header only reports violations and does not block.
  response.headers.set(contentSecurityPolicyHeader(process.env.WEB_CSP_REPORT_ONLY), policy);
  return response;
};


/** Paths that next.config.js rewrites to the API server. */
const API_PATHS = [resolveTrpcPath(process.env.NEXT_PUBLIC_API_PREFIX), "/media"];

// True if the path is one of them, or anything under them
const isApiPath = (pathname: string): boolean =>
  API_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));


// Main function: runs on every matched request before the page loads
export async function proxy(request: NextRequest) {
  // Get the requested path, e.g. "/lo/dashboard"
  const { pathname } = request.nextUrl;


  // Tell the API server who the visitor is.
  if (isApiPath(pathname)) {
    // Add the visitor's real IP to the headers.
    // The secret proves the request came from this web server.
    const headers = withClientIp(request.headers, {
      secret: process.env.WEB_PROXY_SECRET,
      trustProxy: process.env.WEB_TRUST_PROXY,
    });
    // Continue to the API with the updated headers (no CSP, no locale logic)
    return NextResponse.next({ request: { headers } });
  }


  // Static files and similar: only add the security headers, nothing else
  if (isBypassedPath(pathname)) {
    return nextWithPolicy(request);
  }


  // Separate the language prefix (if any) from the path
  const { locale: pathLocale, pathWithoutLocale } = stripLocalePrefix(pathname);

  // Use the language from the URL first, otherwise the cookie, otherwise "en"
  const activeLocale = pathLocale ?? getLocale(request);


  // If the URL has /en/..., /lo/..., /th/... or /zh/..., remove the prefix
  // and redirect to the normal path
  if (pathLocale) {
    // Build the new URL without the language prefix
    const url = new URL(pathWithoutLocale, request.url);
    // Keep the query string, e.g. ?id=5
    url.search = request.nextUrl.search;


    const response = NextResponse.redirect(url);
    // Save the language in a cookie so it is remembered
    response.cookies.set(LOCALE_COOKIE, pathLocale, { path: "/" });
    return response;
  }


  // Read the login token from the cookie (undefined if not signed in)
  const token = request.cookies.get(AUTH_TOKEN_NAME)?.value;

  // True if the path equals a protected prefix or is inside one
  const isProtectedRoute = PROTECTED_ROUTE_PREFIXES.some(
    (prefix) =>
      pathWithoutLocale === prefix ||
      pathWithoutLocale.startsWith(`${prefix}/`)
  );

  // True if the user is on the home page
  const isRootRoute = pathWithoutLocale === "/";


  // 1. Root route ("/"): signed-in users go to /dashboard. Guests (and search / AI
  //    crawlers) get the public landing page, so the site has content to index.
  if (isRootRoute && token) {
    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.set(LOCALE_COOKIE, activeLocale, { path: "/" });
    return response;
  }


  // 2. Protected route without a session token: not signed in, so redirect to /login.
  if (!token && isProtectedRoute) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.set(LOCALE_COOKIE, activeLocale, { path: "/" });
    return response;
  }


  // Everything else: show the page with the security headers,
  // and refresh the language cookie
  const response = nextWithPolicy(request);
  response.cookies.set(LOCALE_COOKIE, activeLocale, { path: "/" });
  return response;
}


export const config = {
  // Run on every path except Next.js static files, images and the favicon.
  // /api is included: this app has no API routes, so those paths show the 404 page.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};