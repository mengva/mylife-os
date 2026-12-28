/* eslint-disable no-undef */
import { resolveApiBaseUrl, resolveTrpcPath } from './lib/api-url/api-url.js';
import { getStaticSecurityHeaders } from './lib/security-headers/static-headers.js';
import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';

// Shared, non-secret validation settings are used by packages/shared in both
// server and client modules. Load the shared file before Next compiles them.
loadEnv({ path: resolve(process.cwd(), '../../packages/.env') });

const sharedEnvKeys = [
  'PROJECT_NAME',
  'VALIDATE_MAX_FILE_SIZE_STR',
  'CLOUDINARY_FOLDER',
  'CLOUDINARY_IMAGE_RESOURCE_TYPE',
  'CLOUDINARY_DOCUMENT_RESOURCE_TYPE',
  'VALIDATE_MAX_FILE_SIZE_NUMBER',
  'MAX_FILE_SIZE',
  'ALLOWED_IMAGE_FORMATS',
  'ALLOWED_IMAGE_MIME_TYPES',
  'ALLOWED_DOCUMENT_FORMATS',
  'ALLOWED_DOCUMENT_MIME_TYPES',
  'ALLOWED_FILE_FORMATS',
  'ALLOWED_FILE_MIME_TYPES',
  'ALLOWED_FILE_TYPES',
  'ALLOWED_FILE_SIGNATURES',
];

/** @type {import('next').NextConfig} */
const apiBaseUrl = resolveApiBaseUrl(
  process.env.NEXT_PUBLIC_API_URL,
  process.env.NEXT_PUBLIC_API_BASE_URL,
);
const trpcPath = resolveTrpcPath(process.env.NEXT_PUBLIC_API_PREFIX);

export default {
  // The e2e tests build into a folder of their own (apps/mylife-os-e2e).
  distDir: process.env.NEXT_DIST_DIR || '.next',
  devIndicators: false,
  poweredByHeader: false,
  // A link to a page that does not exist fails the typecheck.
  typedRoutes: true,
  env: Object.fromEntries(sharedEnvKeys.map((key) => [key, process.env[key] ?? ''])),
  async headers() {
    return [{ source: '/:path*', headers: getStaticSecurityHeaders(process.env.NODE_ENV === 'production') }];
  },
  async rewrites() {
    const apiOrigin = apiBaseUrl.replace(/\/$/, "");
    return [
      { source: `${trpcPath}/:path*`, destination: `${apiOrigin}${trpcPath}/:path*` },
      // Private photos: on this origin, so the browser sends the session cookie.
      { source: "/media/:path*", destination: `${apiOrigin}/media/:path*` },
    ];
  },
};
