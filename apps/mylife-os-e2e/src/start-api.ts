import { resolve } from "node:path"
import { SERVER_DIR, serverEnv } from "./env"
import { run } from "./run"

// The real server, from its source, with test settings and the replacements of api-preload.ts.
const preload = resolve(import.meta.dir, "api-preload.ts")
process.exit(await run(["bun", "--no-env-file", "--preload", preload, "src/server/server.ts"], SERVER_DIR, serverEnv()))
