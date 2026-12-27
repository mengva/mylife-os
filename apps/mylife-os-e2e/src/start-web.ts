import { existsSync } from "node:fs"
import { resolve } from "node:path"
import { WEB_DIR, webEnv } from "./env"
import { run } from "./run"
import { WEB_DIST_DIR } from "./settings"

if (!existsSync(resolve(WEB_DIR, WEB_DIST_DIR, "BUILD_ID"))) {
  console.error("e2e: the web app is not built yet. Run `bun run e2e` (or `bun run e2e:build` first).")
  process.exit(1)
}
process.exit(await run(["bun", "--no-env-file", "run", "start"], WEB_DIR, webEnv()))
