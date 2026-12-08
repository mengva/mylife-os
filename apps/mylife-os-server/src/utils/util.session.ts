import crypto from "crypto";
import { prisma } from "@/server/config/config.db";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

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
    }) {
        const rawToken = this.generateSessionToken();
        const tokenHash = this.hashSessionToken(rawToken);
        const ttl = params.ttlSeconds ?? SESSION_TTL_SECONDS;
        const expiresAt = new Date(Date.now() + ttl * 1000);

        const session = await prisma.userSession.create({
            data: {
                userId: params.userId,
                deviceId: params.deviceId,
                tokenHash,
                expiresAt,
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
        if (session.revokedAt !== null) return null;
        if (session.expiresAt <= new Date()) return null;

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

    public static async touchSessionAndDevice(
        sessionId: string,
        deviceId: string,
        userAgent?: string
    ): Promise<void> {
        const now = new Date();
        await Promise.all([
            prisma.userSession.update({
                where: { id: sessionId },
                data: { lastUsedAt: now },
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
