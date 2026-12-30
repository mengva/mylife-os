import { SQL } from "bun"
import { DATABASE_URL } from "../settings"

const ROLES = ["USER", "ADMIN", "SUPER_ADMIN"]

// A connection like the server's, so it waits for its turn and never lands in someone's transaction.
const sql = new SQL(DATABASE_URL, { max: 1, prepare: false })

/** Gives a person a role. In the app only an administrator can, and nobody registers as one. */
export async function handleRole(params: URLSearchParams): Promise<Response> {
  const email = params.get("email") ?? ""
  const role = params.get("role") ?? ""
  if (!ROLES.includes(role)) return new Response(`No role "${role}"`, { status: 400 })
  const changed = await sql`UPDATE users SET role = ${role}::"user_role" WHERE email = ${email} RETURNING id`
  return changed.length === 1 ? new Response("ok") : new Response(`No user "${email}"`, { status: 404 })
}
