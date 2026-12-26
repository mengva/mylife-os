// Redis as Upstash offers it: commands as JSON over HTTP. Only the commands the server uses;
// another one is an error, so a new use in the server is noticed here.

interface Entry {
  value: string
  expiresAt: number
}
type Reply = string | number | null

const entries = new Map<string, Entry>()

const read = (key: string): Entry | undefined => {
  const entry = entries.get(key)
  if (entry && entry.expiresAt <= Date.now()) entries.delete(key)
  return entries.get(key)
}

const add = (key: string, amount: number): number => {
  const entry = read(key)
  const value = Number(entry?.value ?? 0) + amount
  entries.set(key, { value: String(value), expiresAt: entry?.expiresAt ?? Infinity })
  return value
}

function set(key: string, value: string, options: string[]): Reply {
  if (options.includes("nx") && read(key)) return null
  const numberAfter = (name: string) => (options.includes(name) ? Number(options[options.indexOf(name) + 1]) : 0)
  const lifetime = numberAfter("px") || numberAfter("ex") * 1000
  entries.set(key, { value, expiresAt: lifetime ? Date.now() + lifetime : Infinity })
  return "OK"
}

function expire(key: string, seconds: number, onlyWithout: boolean): Reply {
  const entry = read(key)
  if (!entry || (onlyWithout && entry.expiresAt !== Infinity)) return 0
  entry.expiresAt = Date.now() + seconds * 1000
  return 1
}

function execute(command: unknown[]): Reply {
  const [name = "", key = "", ...args] = command.map(String)
  const options = args.map((arg) => arg.toLowerCase())
  switch (name.toLowerCase()) {
    case "ping":
      return "PONG"
    case "get":
      return read(key)?.value ?? null
    case "getdel": {
      const value = read(key)?.value ?? null
      entries.delete(key)
      return value
    }
    case "del":
      return [key, ...args].filter((each) => entries.delete(each)).length
    case "set":
      return set(key, args[0] ?? "", options.slice(1))
    case "incr":
      return add(key, 1)
    case "incrby":
      return add(key, Number(args[0]))
    case "expire":
      return expire(key, Number(args[0]), options[1] === "nx")
    case "pttl": {
      const entry = read(key)
      if (!entry) return -2
      return entry.expiresAt === Infinity ? -1 : entry.expiresAt - Date.now()
    }
    default:
      throw new Error(`the e2e Redis does not know "${name}" (src/fakes/redis.ts)`)
  }
}

/** Texts are sent as base64 when the client asks for it; "OK" always stays as it is. */
const encode = (reply: Reply): Reply => (typeof reply === "string" && reply !== "OK" ? Buffer.from(reply).toString("base64") : reply)

const answer = (command: unknown[], inBase64: boolean): { result: Reply } | { error: string } => {
  try {
    const reply = execute(command)
    return { result: inBase64 ? encode(reply) : reply }
  } catch (error) {
    console.error(error)
    return { error: String(error) }
  }
}

export async function handleRedis(request: Request, pathname: string): Promise<Response> {
  const body = (await request.json()) as unknown[]
  const isBatch = pathname === "/pipeline" || pathname === "/multi-exec"
  const inBase64 = request.headers.get("upstash-encoding") === "base64"
  return Response.json(isBatch ? (body as unknown[][]).map((command) => answer(command, inBase64)) : answer(body, inBase64))
}

/** Forgets how many requests were made, but not sessions or codes. */
export function resetRateLimits(): number {
  const counters = [...entries.keys()].filter((key) => key.startsWith("ratelimit:") || key.startsWith("rl:"))
  counters.forEach((key) => entries.delete(key))
  return counters.length
}
