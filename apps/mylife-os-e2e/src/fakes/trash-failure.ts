import { SQL } from "bun"
import { DATABASE_URL } from "../settings"

// A connection like the server's, so it waits for its turn and never lands in someone's transaction.
const sql = new SQL(DATABASE_URL, { max: 1, prepare: false })

/** From now on the database refuses to put anything of this person in the trash. Nobody else notices it. */
export async function handleTrashFailure(params: URLSearchParams): Promise<Response> {
  const email = params.get("email") ?? ""
  const [user] = await sql`SELECT id FROM users WHERE email = ${email}`
  if (!user) return new Response(`No user "${email}"`, { status: 404 })
  // An id from the database: a CHECK takes no parameters. NOT VALID leaves the rows of others alone.
  const id = String(user.id)
  await sql.unsafe(`ALTER TABLE trash_items ADD CONSTRAINT "e2e_no_trash_${id}" CHECK (user_id <> '${id}') NOT VALID`)
  return new Response("ok")
}
