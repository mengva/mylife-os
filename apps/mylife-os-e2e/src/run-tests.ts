import { realpathSync } from "node:fs"
import { resolve } from "node:path"

// On Windows a terminal can be in "c:\..." while files are loaded from "C:\...". Playwright then
// loads itself twice and finds no tests. The path as the system writes it avoids that.
const written = realpathSync.native(resolve(import.meta.dir, ".."))
const folder = process.platform === "win32" ? written.charAt(0).toUpperCase() + written.slice(1) : written

const tests = Bun.spawn(["bunx", "playwright", "test", ...process.argv.slice(2)], { cwd: folder, stdin: "inherit", stdout: "inherit", stderr: "inherit" })
process.exit(await tests.exited)
