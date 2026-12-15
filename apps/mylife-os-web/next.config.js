/** @type {import('next').NextConfig} */
const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:8001";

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