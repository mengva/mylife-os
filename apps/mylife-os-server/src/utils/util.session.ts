import crypto from "crypto";
import { prisma } from "@/server/config/config.db";

const DAY_SECONDS = 60 * 60 * 24;

/**
 * Sliding session. Every authenticated request moves the expiry forward, so:
 * - a session ends after its idle time without any use (idle timeout), and
 * - never later than SESSION_MAX_LIFETIME_SECONDS after sign-in (absolute limit),
 *   which caps how long a stolen cookie stays useful even if it keeps being used.
 *
 * "Remember me" picks the idle time:
 * - ticked (isPersistent): SESSION_IDLE_SECONDS, cookie kept across browser restarts;
 * - not ticked: SESSION_SHORT_IDLE_SECONDS, cookie deleted when the browser closes.
 *   The short idle time still matters because many browsers restore session cookies
 *   when they reopen the last tabs.
 */
export const SESSION_IDLE_SECONDS = 30 * DAY_SECONDS;
export const SESSION_SHORT_IDLE_SECONDS = 12 * 60 * 60;
export const SESSION_MAX_LIFETIME_SECONDS = 90 * DAY_SECONDS;
/**
 * The expiry is moved (DB write, plus Set-Cookie for a remembered session) only when it
 * gains at least 1/30 of the idle time: about once a day for a remembered session,
 * every 24 minutes for a short one, instead of on every request.
 */
const RENEW_FRACTION = 30;
/** Lifetime of a new remembered session and its cookie. */
export const SESSION_TTL_SECONDS = SESSION_IDLE_SECONDS;

/** Idle time of a session: long when "Remember me" was ticked. */
export const getSessionIdleSeconds = (isPersistent: boolean): number =>
    isPersistent ? SESSION_IDLE_SECONDS : SESSION_SHORT_IDLE_SECONDS;

/** Minimum gain, in seconds, before the expiry is moved. */
export const getSessionRenewIntervalSeconds = (isPersistent: boolean): number =>
    getSessionIdleSeconds(isPersistent) / RENEW_FRACTION;

/** When the session must end no matter how active it is. */
export const getSessionHardExpiry = (createdAt: Date): Date =>
    new Date(createdAt.getTime() + SESSION_MAX_LIFETIME_SECONDS * 1000);

/**
 * The new expiry for a session used right now, or null when it should stay as it is
 * (it would gain less than the renew interval, e.g. just renewed or near the absolute limit).
 */
export const getSlidingExpiry = (
    session: { createdAt: Date; expiresAt: Date; isPersistent: boolean },
    now: Date = new Date()
): Date | null => {
    const idleExpiry = now.getTime() + getSessionIdleSeconds(session.isPersistent) * 1000;
    const target = Math.min(idleExpiry, getSessionHardExpiry(session.createdAt).getTime());
    if (target - session.expiresAt.getTime() < getSessionRenewIntervalSeconds(session.isPersistent) * 1000) {
        return null;
    }
    return new Date(target);
};

export class SessionHelper {
    public static generateSessionToken(): string {
        return crypto.randomBytes(32).toString("base64url");
    }

    public static hashSessionToken(rawToken: string): string {
        return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
    }

    public static async createSession(params: {
        userId: string;
        deviceId: string;
        ttlSeconds?: number;
        /** "Remember me" (default true). Also picks the default lifetime. */
        isPersistent?: boolean;
    }) {
        const rawToken = this.generateSessionToken();
        const tokenHash = this.hashSessionToken(rawToken);
        const isPersistent = params.isPersistent ?? true;
        const ttl = params.ttlSeconds ?? getSessionIdleSeconds(isPersistent);
        const expiresAt = new Date(Date.now() + ttl * 1000);

        const session = await prisma.userSession.create({
            data: {
                userId: params.userId,
                deviceId: params.deviceId,
                tokenHash,
                expiresAt,
                isPersistent,
                lastUsedAt: new Date(),
            },
        });

        return { session, rawToken };
    }

    public static async findActiveSessionByToken(rawToken: string) {
        if (!rawToken) return null;

        const tokenHash = this.hashSessionToken(rawToken);
        const session = await prisma.userSession.findUnique({
            where: { tokenHash },
            include: {
                user: true,
                device: true,
            },
        });

        if (!session) return null;
        const now = new Date();
        if (session.revokedAt !== null) return null;
        if (session.expiresAt <= now) return null;
        if (getSessionHardExpiry(session.createdAt) <= now) return null;

        return session;
    }

    public static async revokeSessionByToken(rawToken: string): Promise<void> {
        if (!rawToken) return;
        const tokenHash = this.hashSessionToken(rawToken);

        await prisma.userSession.updateMany({
            where: {
                tokenHash,
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });
    }

    public static async revokeDeviceSessions(deviceId: string): Promise<void> {
        await prisma.userSession.updateMany({
            where: {
                deviceId,
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });
    }

    /**
     * Records that the session and device were just used. With `expiresAt` (from
     * getSlidingExpiry) the session's expiry is moved in the same update.
     */
    public static async touchSessionAndDevice(
        sessionId: string,
        deviceId: string,
        userAgent?: string,
        expiresAt?: Date
    ): Promise<void> {
        const now = new Date();
        await Promise.all([
            prisma.userSession.update({
                where: { id: sessionId },
                data: { lastUsedAt: now, ...(expiresAt ? { expiresAt } : {}) },
            }),
            prisma.userDevice.update({
                where: { id: deviceId },
                data: {
                    lastUsedAt: now,
                    ...(userAgent ? { userAgent } : {}),
                },
            }),
        ]);
    }
}
