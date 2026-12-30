import { startDatabase } from "./fakes/database"
import { handleMail } from "./fakes/mailbox"
import { handleRedis, resetRateLimits } from "./fakes/redis"
import { handleRole } from "./fakes/roles"
import { handleImages, handleUpload } from "./fakes/storage"
import { handleTrashFailure } from "./fakes/trash-failure"
import { FAKES_PORT } from "./settings"

// Everything outside the app, in memory: gone when this program stops.
await startDatabase()

Bun.serve({
  port: FAKES_PORT,
  hostname: "127.0.0.1",
  async fetch(request) {
    const { pathname, searchParams } = new URL(request.url)
    if (pathname === "/health") return new Response("ok")
    if (pathname === "/reset-rate-limits") return Response.json({ removed: resetRateLimits() })
    if (pathname === "/mail") return handleMail(request, searchParams)
    if (pathname === "/role") return handleRole(searchParams)
    if (pathname === "/trash-failure") return handleTrashFailure(searchParams)
    if (pathname === "/upload") return handleUpload(request)
    if (pathname.startsWith("/images/")) return handleImages(request, pathname)
    return handleRedis(request, pathname)
  },
})
console.log("e2e fakes ready")
