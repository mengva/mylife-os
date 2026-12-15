import crypto from "crypto";
import { redis } from "@/server/lib/redis";

/**
 * Browsers cannot attach custom headers (like our device signature) to a WebSocket
 * handshake, so the socket is authenticated with a one-time ticket instead:
 *
 *   1. The logged-in client calls a protected tRPC procedure (signed + cookie as usual).
 *   2. The server issues a ticket bound to that user/device (valid for 30 seconds).
 *   3. The client opens  wss://api/.../ws?ticket=<ticket>
 *   4. The server consumes the ticket atomically (GETDEL), so it works exactly once.
 */
const WS_TICKET_TTL_SECONDS = 30;
const WS_TICKET_PREFIX = "auth:ws_ticket:";
const MAX_TICKET_LENGTH = 128;

export type WsIdentity = {
    userId: string;
    deviceId: string;
};

const ticketKey = (ticket: string): string =>
    `${WS_TICKET_PREFIX}${crypto.createHash("sha256").update(ticket, "utf8").digest("hex")}`;

export async function issueWsTicket(identity: WsIdentity): Promise<string> {
    const ticket = crypto.randomBytes(32).toString("base64url");

    await redis.set(ticketKey(ticket), JSON.stringify(identity), {
        ex: WS_TICKET_TTL_SECONDS,
    });

    return ticket;
}

export async function consumeWsTicket(ticket: string): Promise<WsIdentity | null> {
    if (!ticket || ticket.length > MAX_TICKET_LENGTH) {
        return null;
    }

    // GETDEL = read and delete in one atomic step, so a ticket cannot be reused.
    const raw = await redis.getdel(ticketKey(ticket));
    if (!raw) {
        return null;
    }

    const parsed: Partial<WsIdentity> | null =
        typeof raw === "string"
            ? (() => {
                try {
                    return JSON.parse(raw) as Partial<WsIdentity>;
                } catch {
                    return null;
                }
            })()
            : (raw as Partial<WsIdentity>);

    if (!parsed?.userId || !parsed.deviceId) {
        return null;
    }

    return { userId: parsed.userId, deviceId: parsed.deviceId };
}