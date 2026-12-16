import { resolveApiBaseUrl } from './app/utils/api-url.js';

/** @type {import('next').NextConfig} */
const apiBaseUrl = resolveApiBaseUrl(
  process.env.NEXT_PUBLIC_API_URL,
  process.env.NEXT_PUBLIC_API_BASE_URL,
);

export default {
  transpileOptions: true,
  async rewrites() {
    return [
      {
        source: "/trpc/:path*",
        destination: `${apiBaseUrl.replace(/\/$/, "")}/trpc/:path*`,
      },
    ];
  },
};
