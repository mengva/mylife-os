'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { httpBatchLink, loggerLink } from '@trpc/client';
import { useState, type ReactNode } from 'react';
import superjson from 'superjson';
import trpc from './client';
import { getBrowserFingerprint } from '../device/fingerprint';
import { signCanonicalRequest } from '../device/device-crypto';
import { resolveApiBaseUrl } from '../api-url/api-url.js';
import { resolveLocale, type Locale } from '@workspace/shared/locale/common';
import { LOCALE_COOKIE } from '../i18n/languages';
import { TRPC_MAX_BATCH_SIZE } from '@workspace/shared/schema/common';

// Read the user's locale from the NEXT_LOCALE cookie.
// Falls back to 'en' on the server or when the cookie is missing/invalid.
const getCurrentLocale = (): Locale => {
  if (typeof document === 'undefined') return 'en';
  const cookie = document.cookie.split('; ').find((entry) => entry.startsWith(`${LOCALE_COOKIE}=`));
  return resolveLocale(cookie?.slice(LOCALE_COOKIE.length + 1));
};

// Resolve the API base URL.
// In production, fail loudly if the env variable is missing instead of
// silently sending requests to localhost.
const getApiUrl = (): string => {
  return resolveApiBaseUrl(
    process.env.NEXT_PUBLIC_API_URL,
    process.env.NEXT_PUBLIC_API_BASE_URL,
  );
};

// Module-level Promise cache: when many requests fire at the same time
// (e.g. on page load), the fingerprint (canvas + SHA-256) is computed only once.
let fingerprintPromise: Promise<string> | null = null;

const resolveFingerprint = (): Promise<string> => {
  // Fingerprinting needs browser APIs, so skip it during SSR.
  if (typeof window === 'undefined') return Promise.resolve('');

  if (!fingerprintPromise) {
    fingerprintPromise = getBrowserFingerprint()
      .then((fp) => {
        // Empty result: clear the cache so the next request tries again.
        if (!fp) fingerprintPromise = null;
        return fp || '';
      })
      .catch((error) => {
        // Never let a fingerprint failure break API calls.
        console.warn('Failed to compute browser fingerprint', error);
        fingerprintPromise = null;
        return '';
      });
  }

  return fingerprintPromise;
};

// Convert any fetch input type (string | URL | Request) into a URL string.
// Using url.toString() on a Request would give "[object Request]" and break
// the request signature.
const toUrlString = (input: RequestInfo | URL): string => {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
};

export function TRPCProvider({ children }: { children: ReactNode }) {
  // Create the QueryClient once per component instance.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Treat fetched data as fresh for 1 minute.
            staleTime: 60 * 1000,
            // Do not retry on auth errors: retrying will just return
            // 401/403 again. Otherwise retry up to 3 times.
            retry: (failureCount, error) => {
              const code = (error as { data?: { code?: string } } | null)?.data?.code;
              if (code === 'UNAUTHORIZED' || code === 'FORBIDDEN') return false;
              return failureCount < 3;
            },
          },
        },
      }),
  );

  // Create the tRPC client once per component instance.
  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        loggerLink({
          // Log everything in development; in other environments
          // only log errors coming back from the server.
          // enabled: (op) =>
          //   process.env.NODE_ENV === 'development' ||
          //   (op.direction === 'down' && op.result instanceof Error),
          enabled: () => false
        }),
        httpBatchLink({
          // superjson lets us send Date, Map, Set, etc. over the wire.
          transformer: superjson,
          // The server refuses a bigger batch; the link sends the rest in another request.
          maxItems: TRPC_MAX_BATCH_SIZE,
          url: typeof window !== 'undefined' ? '/trpc' : `${getApiUrl()}/trpc`,

          // Static-style headers attached to every request.
          // NOTE: these are NOT part of the signed payload, so they can be
          // modified in transit.
          async headers() {
            return {
              'x-device-fingerprint': await resolveFingerprint(),
              'x-locale': getCurrentLocale(),
              'user-agent': typeof navigator !== 'undefined' ? navigator.userAgent : '',
            };
          },

          // Custom fetch: sign each request with the device's private key.
          // This runs per attempt, so retries get a fresh requestId and timestamp.
          async fetch(input, init) {
            const headers = new Headers(init?.headers);

            try {
              const signatureHeaders = await signCanonicalRequest({
                url: toUrlString(input),
                method: init?.method ?? 'GET',
                body: init?.body,
                apiOrigin: new URL(getApiUrl()).origin,
              });

              // Returns null when the device is not registered yet
              // (no deviceId), in which case the request goes out unsigned.
              if (signatureHeaders) {
                for (const [key, value] of Object.entries(signatureHeaders)) {
                  headers.set(key, value);
                }
              }
            } catch (error) {
              // Signing failed: still send the request and let the server
              // reject it, instead of failing every call on the client.
              console.warn('Failed to sign request', error);
            }

            return fetch(input, {
              ...init,
              headers,
              // Send cookies (session) along with cross-origin requests.
              credentials: 'include',
            });
          },
        }),
      ],
    }),
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
