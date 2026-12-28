// Ports used only by the e2e tests, next to the development ones (3000 and 8001).
export const WEB_PORT = 3101
export const API_PORT = 8101
export const FAKES_PORT = 5598
export const DATABASE_PORT = 5599

export const WEB_URL = `http://localhost:${WEB_PORT}`
export const API_URL = `http://localhost:${API_PORT}`
/** What the paths of all tRPC requests start with. */
export const TRPC_PREFIX = "/api/v1/trpc/"
/** Redis, mailbox and image storage of the tests (start-fakes.ts). */
export const FAKES_URL = `http://127.0.0.1:${FAKES_PORT}`
export const DATABASE_URL = `postgresql://postgres:postgres@127.0.0.1:${DATABASE_PORT}/postgres?sslmode=disable`

/** Build folder of the web app for the tests, so the developer's own `.next` stays as it is. */
export const WEB_DIST_DIR = ".next-e2e"
