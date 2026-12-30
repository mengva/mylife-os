import type { WSContext } from "hono/ws";
import type { WsIdentity } from "@/server/utils/util.wsTicket";

/**
 * Open WebSocket connections of THIS process, by user and by device.
 *
 * Used to:
 *  - close a device's sockets when it signs out or is revoked (the ticket only
 *    authenticates the handshake, so without this a socket would outlive its session),
 *  - close every socket with 1001 on graceful shutdown.
 *
 * `identity.deviceId` must be the database device id (the same value as
 * AuthContext.deviceId) when the ticket is issued, otherwise revokeDevice cannot match it.
 *
 * NOTE: in-memory. With several server instances, a socket on another instance is not
 * closed by a sign-out handled here; that needs a pub/sub channel (e.g. Redis) later.
 */
type Entry = {
    identity: WsIdentity;
    stopHeartbeat: () => void;
};

const sockets = new Map<WSContext, Entry>();

export const WS_CLOSE = {
    GOING_AWAY: 1001,
    POLICY_VIOLATION: 1008,
} as const;

export const WS_HEARTBEAT_INTERVAL_MS = 30_000;

/** The parts of the `ws` WebSocket (ws.raw) the heartbeat needs. */
type RawSocket = {
    ping(): void;
    terminate(): void;
    on(event: "pong", listener: () => void): void;
};

const isRawSocket = (raw: unknown): raw is RawSocket =>
    !!raw &&
    typeof (raw as RawSocket).ping === "function" &&
    typeof (raw as RawSocket).terminate === "function" &&
    typeof (raw as RawSocket).on === "function";

/**
 * Pings the client every interval; a client that did not answer the previous ping is
 * terminated, so dead connections (lost network, sleeping laptop) do not pile up.
 */
const startHeartbeat = (ws: WSContext, intervalMs: number): (() => void) => {
    const raw = ws.raw;
    if (!isRawSocket(raw)) {
        return () => { };
    }

    let alive = true;
    raw.on("pong", () => {
        alive = true;
    });

    const timer = setInterval(() => {
        if (!alive) {
            raw.terminate();
            return;
        }
        alive = false;
        try {
            raw.ping();
        } catch {
            raw.terminate();
        }
    }, intervalMs);
    timer.unref?.();

    return () => clearInterval(timer);
};

export const registerSocket = (
    ws: WSContext,
    identity: WsIdentity,
    heartbeatIntervalMs = WS_HEARTBEAT_INTERVAL_MS
): void => {
    sockets.get(ws)?.stopHeartbeat();
    sockets.set(ws, { identity, stopHeartbeat: startHeartbeat(ws, heartbeatIntervalMs) });
};

export const unregisterSocket = (ws: WSContext): void => {
    sockets.get(ws)?.stopHeartbeat();
    sockets.delete(ws);
};

const closeWhere = (
    match: (identity: WsIdentity) => boolean,
    code: number,
    reason: string
): number => {
    let closed = 0;
    for (const [ws, entry] of [...sockets]) {
        if (!match(entry.identity)) continue;
        unregisterSocket(ws);
        try {
            ws.close(code, reason);
        } catch {
            // Already closing.
        }
        closed++;
    }
    return closed;
};

/** Closes every socket of one device. Returns how many were closed. */
export const closeDeviceSockets = (deviceId: string, reason = "Session ended"): number =>
    deviceId ? closeWhere((identity) => identity.deviceId === deviceId, WS_CLOSE.POLICY_VIOLATION, reason) : 0;

/** Closes every socket of one user. Returns how many were closed. */
export const closeUserSockets = (userId: string, reason = "Session ended"): number =>
    userId ? closeWhere((identity) => identity.userId === userId, WS_CLOSE.POLICY_VIOLATION, reason) : 0;

/** Closes every socket of one user, except on the device they are using. Returns how many were closed. */
export const closeOtherDeviceSockets = (userId: string, keepDeviceId: string, reason = "Session ended"): number =>
    userId
        ? closeWhere((identity) => identity.userId === userId && identity.deviceId !== keepDeviceId, WS_CLOSE.POLICY_VIOLATION, reason)
        : 0;

/** Closes every socket (graceful shutdown). Returns how many were closed. */
export const closeAllSockets = (code: number = WS_CLOSE.GOING_AWAY, reason = "Server shutting down"): number =>
    closeWhere(() => true, code, reason);

export const getOpenSocketCount = (): number => sockets.size;

/** Maximum concurrent WebSocket connections allowed per user on this process. */
export const MAX_SOCKETS_PER_USER = 10;

/** Counts open sockets for a given userId on this process. */
export const countUserSockets = (userId: string): number => {
    if (!userId) return 0;
    let count = 0;
    for (const entry of sockets.values()) {
        if (entry.identity.userId === userId) count++;
    }
    return count;
};

// ---------------------------------------------------------------------------
// Push events to users (used by chat). In-memory: only sockets of THIS process are
// reached. With several server instances, fan out through a pub/sub channel later.
// ---------------------------------------------------------------------------

/** True when the user has at least one open socket on this process. */
export const isUserOnline = (userId: string): boolean => {
    if (!userId) return false;
    for (const entry of sockets.values()) {
        if (entry.identity.userId === userId) return true;
    }
    return false;
};

/** Sends one JSON event `{ event, data }` to every open socket of a user. Returns how many sockets received it. */
export const sendToUser = (userId: string, event: string, data: unknown): number => {
    if (!userId) return 0;
    const frame = JSON.stringify({ event, data });
    let sent = 0;
    for (const [ws, entry] of sockets) {
        if (entry.identity.userId !== userId) continue;
        try {
            ws.send(frame);
            sent++;
        } catch {
            // Socket is closing; the heartbeat or onClose will clean it up.
        }
    }
    return sent;
};

/** Sends the same event to several users (duplicates are sent once). */
export const sendToUsers = (userIds: Iterable<string>, event: string, data: unknown): number => {
    let sent = 0;
    for (const userId of new Set(userIds)) {
        sent += sendToUser(userId, event, data);
    }
    return sent;
};
