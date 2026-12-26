import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { LOCALES, type Locale } from "@workspace/shared/locale/common";
import { AUTH_TOKEN_NAME, PROTECTED_ROUTE_PREFIXES } from "./config/constants";
import { resolveApiBaseUrl } from "./lib/api-url/api-url.js";
import { withClientIp } from "./lib/client-ip/client-ip";
import { LOCALE_COOKIE } from "./lib/i18n/languages";
import {
  NONCE_HEADER,
  buildContentSecurityPolicy,
  contentSecurityPolicyHeader,
  createNonce,
} from "./lib/security-headers/content-security-policy";

const DEFAULT_LOCALE = "en";

const isLocale = (value: string): value is Locale =>
  LOCALES.includes(value as Locale);

const getLocale = (request: NextRequest): Locale => {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  if (cookieLocale && isLocale(cookieLocale)) {
    return cookieLocale;
  }
  return DEFAULT_LOCALE;
};

const stripLocalePrefix = (
  pathname: string
): { locale: Locale | null; pathWithoutLocale: string } => {
  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0];

  if (firstSegment && isLocale(firstSegment)) {
    const rest = segments.slice(1).join("/");
    return {
      locale: firstSegment,
      pathWithoutLocale: rest ? `/${rest}` : "/",
    };
  }

  return {
    locale: null,
    pathWithoutLocale: pathname || "/",
  };
};

const isBypassedPath = (pathname: string): boolean => {
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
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

  return /\.[a-zA-Z0-9]+$/.test(pathname);
};

/** Continues to the page. Next.js reads the nonce from the request and puts it on its own scripts. */
const nextWithPolicy = (request: NextRequest): NextResponse => {
  const nonce = createNonce();
  const policy = buildContentSecurityPolicy({
    nonce,
    apiBaseUrl: resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL, process.env.NEXT_PUBLIC_API_BASE_URL),
    isDevelopment: process.env.NODE_ENV === "development",
  });

  const headers = new Headers(request.headers);
  headers.set(NONCE_HEADER, nonce);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set(contentSecurityPolicyHeader(process.env.WEB_CSP_REPORT_ONLY), policy);
  return response;
};

/** Paths that next.config.js rewrites to the API server. */
const isApiPath = (pathname: string): boolean =>
  ["/trpc", "/media"].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Tell the API server who the visitor is.
  if (isApiPath(pathname)) {
    const headers = withClientIp(request.headers, {
      secret: process.env.WEB_PROXY_SECRET,
      trustProxy: process.env.WEB_TRUST_PROXY,
    });
    return NextResponse.next({ request: { headers } });
  }

  if (isBypassedPath(pathname)) {
    return nextWithPolicy(request);
  }

  const { locale: pathLocale, pathWithoutLocale } = stripLocalePrefix(pathname);
  const activeLocale = pathLocale ?? getLocale(request);

  // if /en/..., /lo/..., /th/... or /zh/... ຕິດມາ ໃຫ້ strip ອອກແລ້ວ redirect ໄປ path ປົກກະຕິ
  if (pathLocale) {
    const url = new URL(pathWithoutLocale, request.url);
    url.search = request.nextUrl.search;

    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE, pathLocale, { path: "/" });
    return response;
  }

  const token = request.cookies.get(AUTH_TOKEN_NAME)?.value;
  const isProtectedRoute = PROTECTED_ROUTE_PREFIXES.some(
    (prefix) =>
      pathWithoutLocale === prefix ||
      pathWithoutLocale.startsWith(`${prefix}/`)
  );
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

  const response = nextWithPolicy(request);
  response.cookies.set(LOCALE_COOKIE, activeLocale, { path: "/" });
  return response;
}

export const config = {
  // /api is included: this app has no API routes, so those paths show the 404 page.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};