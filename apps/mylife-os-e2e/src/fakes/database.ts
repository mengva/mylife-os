import { createServer, type Socket } from "node:net"
import { PGlite } from "@electric-sql/pglite"
import { readMigrations } from "../../../mylife-os-server/src/utils/util.databaseRules"
import { DATABASE_PORT } from "../settings"

/** PostgreSQL in memory with every migration of the server, so its rules and indexes count too. */
export async function startDatabase(port = DATABASE_PORT): Promise<void> {
  const db = await PGlite.create()
  for (const sql of readMigrations()) await db.exec(sql)
  await listen(db, port)
}

// PGlite has one session, but the server opens several connections. They take turns: a query is
// a few messages (parse, bind, ... sync) that must not be mixed with another connection's, and a
// transaction keeps the session until it ends. (@electric-sql/pglite-socket takes turns per
// message, which mixes up queries that arrive at the same time.)

interface Turn {
  socket: Socket
  messages: Uint8Array[]
}

const SYNC = "S"
const SIMPLE_QUERY = "Q"
const TERMINATE = "X"

function listen(db: PGlite, port: number): Promise<void> {
  const waiting: Turn[] = []
  let isBusy = false
  /** The connection of the open transaction. */
  let owner: Socket | null = null

  const nextTurn = (): Turn | undefined => {
    if (!owner) return waiting.shift()
    const index = waiting.findIndex((turn) => turn.socket === owner)
    return index === -1 ? undefined : waiting.splice(index, 1)[0]
  }

  const work = async () => {
    if (isBusy) return
    isBusy = true
    try {
      for (;;) {
        // The connection was lost in the middle of its transaction.
        if (owner?.destroyed) {
          await db.exec("ROLLBACK")
          owner = null
        }
        const turn = nextTurn()
        if (!turn) return
        if (turn.socket.destroyed) continue
        await db.runExclusive(async () => {
          for (const message of turn.messages) {
            await db.execProtocolRawStream(message, { onRawData: (data) => void turn.socket.write(Buffer.from(data)) })
          }
        })
        owner = db.isInTransaction() ? turn.socket : null
      }
    } finally {
      isBusy = false
    }
  }

  const server = createServer((socket) => {
    let received = Buffer.alloc(0)
    let isStarted = false
    let messages: Uint8Array[] = []

    const endTurn = () => {
      waiting.push({ socket, messages })
      messages = []
      void work()
    }

    socket.setNoDelay(true)
    socket.on("data", (data) => {
      received = Buffer.concat([received, data])
      for (;;) {
        // The first message of a connection has no type letter before its length.
        const lengthAt = isStarted ? 1 : 0
        if (received.length < lengthAt + 4) return
        const size = lengthAt + received.readInt32BE(lengthAt)
        if (received.length < size) return
        const type = isStarted ? String.fromCharCode(received[0] ?? 0) : null
        if (type === TERMINATE) return void socket.end()
        messages.push(new Uint8Array(received.subarray(0, size)))
        received = received.subarray(size)
        isStarted = true
        if (type === null || type === SYNC || type === SIMPLE_QUERY) endTurn()
      }
    })
    socket.on("error", () => socket.destroy())
    socket.on("close", () => void work())
  })

  return new Promise((resolve, reject) => {
    server.once("error", reject)
    server.listen(port, "127.0.0.1", () => resolve())
  })
}
