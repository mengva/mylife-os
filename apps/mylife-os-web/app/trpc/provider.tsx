'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { httpBatchLink, loggerLink } from '@trpc/client';
import { useState } from 'react';
import trpc from './client';
import superjson from 'superjson';
import { getBrowserFingerprint } from '../utils/fingerprint';
import { signCanonicalRequest } from '../utils/device-crypto';

const getCurrentLocale = (): 'lo' | 'en' => {
  if (typeof document === 'undefined') return 'en';
  const match = document.cookie.match(/(?:^|;\s*)NEXT_LOCALE=(lo|en)/);
  return match?.[1] === 'lo' ? 'lo' : 'en';
};

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
          },
        },
      }),
  );

  const [trpcClient] = useState(() => {
    let cachedFingerprint: string | null = null;

    const resolveFingerprint = async (): Promise<string> => {
      if (cachedFingerprint) return cachedFingerprint;
      const fp = await getBrowserFingerprint();
      if (fp) {
        cachedFingerprint = fp;
      }
      return fp || '';
    };

    return trpc.createClient({
      links: [
        loggerLink({
          enabled: () => false,
        }),
        httpBatchLink({
          transformer: superjson,
          url: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/trpc`,
          async headers() {
            const fingerprint = await resolveFingerprint();
            const locale = getCurrentLocale();

            return {
              'x-device-fingerprint': fingerprint,
              'x-locale': locale,
            };
          },
          async fetch(url, options) {
            const method = options?.method || 'GET';
            const signatureHeaders = await signCanonicalRequest({
              url: typeof url === 'string' ? url : url.toString(),
              method,
              body: options?.body,
            });

            const mergedHeaders = new Headers(options?.headers);
            if (signatureHeaders) {
              for (const [key, value] of Object.entries(signatureHeaders)) {
                mergedHeaders.set(key, value);
              }
            }

            return fetch(url, {
              ...options,
              headers: mergedHeaders,
              credentials: 'include',
            });
          },
        }),
      ],
    });
  });

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </trpc.Provider>
  );
}