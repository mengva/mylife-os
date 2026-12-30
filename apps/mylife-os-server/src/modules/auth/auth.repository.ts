import crypto from "crypto";
import { redis } from "@/server/lib/redis";
import { prisma } from "@/server/config/config.db";
import {
    AUTH_CONSTANTS as C,
    type PasswordResetOtpRecord,
    type PasswordResetSession,
    type RegisterOtpRecord,
    type RegisterSession,
    type SignInOtpRecord,
    type SignInOtpSession,
} from "./auth.type";
import { ActivityHistoryRepository } from "@/server/modules/settings/activity-history/activity-history.repository";

// ---------------------------------------------------------------------------
// Constants / small helpers (data layer only)
// ---------------------------------------------------------------------------

const SESSION_USER_SELECT = {
    id: true,
    email: true,
    phone: true,
    firstName: true,
    lastName: true,
    englishFirstName: true,
    englishLastName: true,
    nationality: true,
    ethnicGroup: true,
    religion: true,
    role: true,
    isActive: true,
    createdAt: true,
    countryName: true,
    provinceName: true,
    districtName: true,
    villageName: true,
} as const;

/** Upstash may return already-parsed JSON or a string depending on the client config. */
const parseRedisJson = <T>(raw: unknown): T | null => {
    if (!raw) return null;
    if (typeof raw === "string") {
        try {
            return JSON.parse(raw) as T;
        } catch {
            return null;
        }
    }
    return raw as T;
};

/** Works for both `prisma` and the `tx` inside prisma.$transaction. */
type DbClient = Pick<typeof prisma, "userDevice" | "deviceVerification">;

export type TrustedDeviceParams = {
    userId: string;
    deviceFingerprint: string;
    deviceName?: string | null;
    userAgent: string;
    ipAddress: string | null | undefined;
    publicKey: string;
    publicKeyAlgorithm: string;
    now: Date;
};

export type ChallengeWithUser = NonNullable<
    Awaited<ReturnType<typeof tRPCAuthRepository.findChallengeWithUser>>
>;

export class tRPCAuthRepository {

    // =======================================================================
    // Redis: generic
    // =======================================================================

    static hash(value: string): string {
        return crypto.createHash("sha256").update(value, "utf8").digest("hex");
    }

    /**
     * Atomic counter with a TTL that is only set on first increment.
     * INCR and EXPIRE NX run in one pipeline, so a crash cannot leave a key without a TTL.
     */
    static async incrementWithTtl(key: string, ttlSeconds: number): Promise<number> {
        const [count] = await redis
            .pipeline()
            .incr(key)
            .expire(key, ttlSeconds, "NX")
            .exec<[number, number]>();
        return count;
    }

    static async deleteKey(key: string): Promise<void> {
        await redis.del(key);
    }

    // =======================================================================
    // Redis: OTP challenge (password flow)
    // =======================================================================

    private static otpChallengeKey(token: string): string {
        return `${C.OTP_CHALLENGE_REDIS_PREFIX}${this.hash(token)}`;
    }

    static async getOtpChallengeId(token: string): Promise<string | null> {
        return (await redis.get<string>(this.otpChallengeKey(token))) ?? null;
    }

    static async setOtpChallenge(token: string, challengeId: string): Promise<void> {
        await redis.set(this.otpChallengeKey(token), challengeId, { ex: C.OTP_TTL_SECONDS });
    }

    static async deleteOtpChallenge(token: string): Promise<void> {
        await redis.del(this.otpChallengeKey(token));
    }

    // =======================================================================
    // Redis: email-code sign-in flow
    // =======================================================================

    private static signInSessionKey(token: string): string {
        return `${C.SIGN_IN_OTP_SESSION_PREFIX}${this.hash(token)}`;
    }

    private static signInOtpKey(userId: string, deviceFingerprint: string): string {
        return `sign_in_otp:${userId}:${deviceFingerprint}`;
    }

    private static signInOtpAttemptsKey(userId: string, deviceFingerprint: string): string {
        return `${this.signInOtpKey(userId, deviceFingerprint)}:attempts`;
    }

    static async getSignInSession(token: string): Promise<SignInOtpSession | null> {
        return parseRedisJson<SignInOtpSession>(await redis.get(this.signInSessionKey(token)));
    }

    static async setSignInSession(token: string, session: SignInOtpSession): Promise<void> {
        await redis.set(this.signInSessionKey(token), JSON.stringify(session), {
            ex: C.SIGN_IN_OTP_TTL_SECONDS,
        });
    }

    static async deleteSignInSession(token: string): Promise<void> {
        await redis.del(this.signInSessionKey(token));
    }

    static async getSignInOtp(
        userId: string,
        deviceFingerprint: string
    ): Promise<SignInOtpRecord | null> {
        return parseRedisJson<SignInOtpRecord>(
            await redis.get(this.signInOtpKey(userId, deviceFingerprint))
        );
    }

    static async setSignInOtp(
        userId: string,
        deviceFingerprint: string,
        record: SignInOtpRecord
    ): Promise<void> {
        await redis.set(this.signInOtpKey(userId, deviceFingerprint), JSON.stringify(record), {
            ex: C.SIGN_IN_OTP_TTL_SECONDS,
        });
    }

    /** Returns how many keys were deleted. 1 means THIS call consumed the code. */
    static async deleteSignInOtp(userId: string, deviceFingerprint: string): Promise<number> {
        return redis.del(this.signInOtpKey(userId, deviceFingerprint));
    }

    static async incrementSignInOtpAttempts(
        userId: string,
        deviceFingerprint: string
    ): Promise<number> {
        return this.incrementWithTtl(
            this.signInOtpAttemptsKey(userId, deviceFingerprint),
            C.SIGN_IN_OTP_TTL_SECONDS
        );
    }

    static async deleteSignInOtpAttempts(userId: string, deviceFingerprint: string): Promise<void> {
        await redis.del(this.signInOtpAttemptsKey(userId, deviceFingerprint));
    }

    // =======================================================================
    // Redis: reset-password flow
    // =======================================================================

    private static passwordResetSessionKey(token: string): string {
        return `${C.PASSWORD_RESET_SESSION_PREFIX}${this.hash(token)}`;
    }

    private static passwordResetOtpKey(userId: string): string {
        return `${C.PASSWORD_RESET_OTP_PREFIX}${userId}`;
    }

    private static passwordResetAttemptsKey(userId: string): string {
        return `${this.passwordResetOtpKey(userId)}:attempts`;
    }

    static async getPasswordResetSession(token: string): Promise<PasswordResetSession | null> {
        return parseRedisJson<PasswordResetSession>(
            await redis.get(this.passwordResetSessionKey(token))
        );
    }

    static async setPasswordResetSession(token: string, session: PasswordResetSession): Promise<void> {
        await redis.set(this.passwordResetSessionKey(token), JSON.stringify(session), {
            ex: C.PASSWORD_RESET_TTL_SECONDS,
        });
    }

    static async deletePasswordResetSession(token: string): Promise<void> {
        await redis.del(this.passwordResetSessionKey(token));
    }

    static async getPasswordResetOtp(userId: string): Promise<PasswordResetOtpRecord | null> {
        return parseRedisJson<PasswordResetOtpRecord>(
            await redis.get(this.passwordResetOtpKey(userId))
        );
    }

    /** One code per account: a new request overwrites the old code. */
    static async setPasswordResetOtp(userId: string, record: PasswordResetOtpRecord): Promise<void> {
        await redis.set(this.passwordResetOtpKey(userId), JSON.stringify(record), {
            ex: C.PASSWORD_RESET_TTL_SECONDS,
        });
    }

    /** Returns how many keys were deleted. 1 means THIS call consumed the code. */
    static async deletePasswordResetOtp(userId: string): Promise<number> {
        return redis.del(this.passwordResetOtpKey(userId));
    }

    static async incrementPasswordResetAttempts(userId: string): Promise<number> {
        return this.incrementWithTtl(
            this.passwordResetAttemptsKey(userId),
            C.PASSWORD_RESET_TTL_SECONDS
        );
    }

    static async deletePasswordResetAttempts(userId: string): Promise<void> {
        await redis.del(this.passwordResetAttemptsKey(userId));
    }

    // =======================================================================
    // Redis: self-registration flow
    // =======================================================================

    private static registerSessionKey(token: string): string {
        return `${C.REGISTER_SESSION_PREFIX}${this.hash(token)}`;
    }

    private static registerOtpKey(emailHash: string): string {
        return `${C.REGISTER_OTP_PREFIX}${emailHash}`;
    }

    private static registerAttemptsKey(emailHash: string): string {
        return `${this.registerOtpKey(emailHash)}:attempts`;
    }

    static async getRegisterSession(token: string): Promise<RegisterSession | null> {
        return parseRedisJson<RegisterSession>(await redis.get(this.registerSessionKey(token)));
    }

    static async setRegisterSession(token: string, session: RegisterSession): Promise<void> {
        await redis.set(this.registerSessionKey(token), JSON.stringify(session), {
            ex: C.REGISTER_TTL_SECONDS,
        });
    }

    static async deleteRegisterSession(token: string): Promise<void> {
        await redis.del(this.registerSessionKey(token));
    }

    static async getRegisterOtp(emailHash: string): Promise<RegisterOtpRecord | null> {
        return parseRedisJson<RegisterOtpRecord>(await redis.get(this.registerOtpKey(emailHash)));
    }

    /** One code per email: a new request overwrites the old code. */
    static async setRegisterOtp(emailHash: string, record: RegisterOtpRecord): Promise<void> {
        await redis.set(this.registerOtpKey(emailHash), JSON.stringify(record), {
            ex: C.REGISTER_TTL_SECONDS,
        });
    }

    /** Returns how many keys were deleted. 1 means THIS call consumed the code. */
    static async deleteRegisterOtp(emailHash: string): Promise<number> {
        return redis.del(this.registerOtpKey(emailHash));
    }

    static async incrementRegisterAttempts(emailHash: string): Promise<number> {
        return this.incrementWithTtl(this.registerAttemptsKey(emailHash), C.REGISTER_TTL_SECONDS);
    }

    static async deleteRegisterAttempts(emailHash: string): Promise<void> {
        await redis.del(this.registerAttemptsKey(emailHash));
    }

    // =======================================================================
    // Prisma: user
    // =======================================================================

    /** Which of the email / phone are already used (by any account, deleted ones too: both columns are unique). */
    static async findTakenUserFields(email: string, phone: string) {
        const rows = await prisma.user.findMany({
            where: { OR: [{ email: { equals: email, mode: "insensitive" } }, { phone }] },
            select: { email: true, phone: true },
        });
        return {
            email: rows.some((row) => row.email.toLowerCase() === email.toLowerCase()),
            phone: rows.some((row) => row.phone === phone),
        };
    }

    /**
     * Creates a self-registered account with its password hash and an audit entry, in one transaction.
     * The role is always USER here: self-registration can never give a higher role.
     */
    static async createSelfRegisteredUser(
        data: { firstName: string; lastName: string; email: string; phone: string; passwordHash: string },
        audit: { description: string; ipAddress: string | null; userAgent: string | null }
    ) {
        const { passwordHash, ...profile } = data;
        return prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: { ...profile, role: "USER", userCredentials: { create: { password: passwordHash } } },
                select: { id: true, email: true, role: true },
            });
            await ActivityHistoryRepository.create(
                {
                    userId: user.id,
                    action: "CREATE",
                    entity: "user",
                    entityId: user.id,
                    changedFields: Object.keys(profile),
                    newData: { ...profile, role: "USER" },
                    description: audit.description,
                    ipAddress: audit.ipAddress,
                    userAgent: audit.userAgent,
                },
                tx
            );
            return user;
        });
    }

    static async findSessionUser(userId: string) {
        return prisma.user.findUnique({
            where: { id: userId },
            select: SESSION_USER_SELECT,
        });
    }

    /** Case-insensitive, so "A@x.com" and "a@x.com" are the same account. */
    static async findActiveUserWithCredentialsByEmail(email: string) {
        return prisma.user.findFirst({
            where: {
                email: { equals: email, mode: "insensitive" },
                isActive: true,
                deletedAt: null,
            },
            include: { userCredentials: true },
        });
    }

    static async findActiveUserByEmail(email: string) {
        return prisma.user.findFirst({
            where: {
                email: { equals: email, mode: "insensitive" },
                isActive: true,
                deletedAt: null,
            },
        });
    }

    static async findActiveUserWithCredentialsById(id: string) {
        return prisma.user.findFirst({
            where: { id, isActive: true, deletedAt: null },
            select: { id: true, email: true, userCredentials: { select: { password: true } } },
        });
    }

    static async findActiveUserByIdAndEmail(id: string, email: string) {
        return prisma.user.findFirst({
            where: { id, email, isActive: true, deletedAt: null },
        });
    }

    // =======================================================================
    // Prisma: devices
    // =======================================================================

    static async findTrustedDevice(deviceId: string, userId: string) {
        return prisma.userDevice.findFirst({
            where: {
                id: deviceId,
                userId,
                isTrusted: true,
                revokedAt: null,
                publicKey: { not: null },
            },
        });
    }

    /**
     * The user's own trusted device that has the same key as `deviceId`, a device of any user.
     * A browser has one key but remembers only the device id of the account that signed in last,
     * so another account of the same browser sends an id that is not its own.
     * The caller must still verify a signature made with this key.
     */
    static async findTrustedDeviceWithSameKey(deviceId: string, userId: string) {
        const known = await prisma.userDevice.findUnique({
            where: { id: deviceId },
            select: { publicKey: true },
        });
        if (!known?.publicKey) return null;

        return prisma.userDevice.findFirst({
            where: { userId, publicKey: known.publicKey, isTrusted: true, revokedAt: null },
        });
    }

    static async findOwnedDevice(deviceId: string, userId: string) {
        return prisma.userDevice.findFirst({
            where: { id: deviceId, userId },
        });
    }

    static async touchTrustedDevice(
        deviceId: string,
        data: {
            deviceFingerprint: string;
            userAgent: string;
            ipAddress: string | null | undefined;
            deviceName?: string;
        }
    ) {
        return prisma.userDevice.update({
            where: { id: deviceId },
            data: {
                deviceFingerprint: data.deviceFingerprint,
                userAgent: data.userAgent,
                ipAddress: data.ipAddress,
                lastUsedAt: new Date(),
                ...(data.deviceName ? { deviceName: data.deviceName } : {}),
            },
        });
    }

    /** Create or refresh a trusted device (same publicKey = same device). */
    static async upsertTrustedDevice(db: DbClient, p: TrustedDeviceParams) {
        const existingDevice = await db.userDevice.findFirst({
            where: { userId: p.userId, publicKey: p.publicKey, revokedAt: null },
        });

        const common = {
            deviceFingerprint: p.deviceFingerprint,
            userAgent: p.userAgent,
            ipAddress: p.ipAddress,
            publicKey: p.publicKey,
            publicKeyAlgorithm: p.publicKeyAlgorithm,
            isTrusted: true,
            trustedAt: p.now,
            lastUsedAt: p.now,
            revokedAt: null,
        };

        return existingDevice
            ? db.userDevice.update({
                where: { id: existingDevice.id },
                data: { ...common, deviceName: p.deviceName ?? existingDevice.deviceName },
            })
            : db.userDevice.create({
                data: { ...common, userId: p.userId, deviceName: p.deviceName ?? null },
            });
    }

    /** Same as upsertTrustedDevice, but outside a transaction (used by email-code sign-in). */
    static async registerTrustedDevice(p: TrustedDeviceParams) {
        return this.upsertTrustedDevice(prisma, p);
    }

    static async revokeDeviceWithSessions(deviceId: string): Promise<void> {
        await prisma.$transaction(async (tx) => {
            await tx.userDevice.update({
                where: { id: deviceId },
                data: { isTrusted: false, revokedAt: new Date() },
            });
            await tx.userSession.updateMany({
                where: { deviceId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
        });
    }

    // =======================================================================
    // Prisma: sessions
    // =======================================================================

    static async revokeActiveSessionsOfDevice(userId: string, deviceId: string): Promise<void> {
        await prisma.userSession.updateMany({
            where: { userId, deviceId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }

    /**
     * Replaces the hash of an unchanged password. Does nothing when `oldHash` is no longer the
     * stored one, so it can never undo a password reset that happened at the same time.
     */
    static async replacePasswordHash(userId: string, oldHash: string, newHash: string): Promise<void> {
        await prisma.userCredentials.updateMany({
            where: { userId, password: oldHash },
            data: { password: newHash },
        });
    }

    /**
     * Sets the new password hash and revokes EVERY active session of the user in one
     * transaction, so a stolen session cannot outlive a password reset.
     */
    static async updatePasswordAndRevokeSessions(userId: string, passwordHash: string): Promise<void> {
        await prisma.$transaction(async (tx) => {
            await tx.userCredentials.upsert({
                where: { userId },
                update: { password: passwordHash },
                create: { userId, password: passwordHash },
            });
            await tx.userSession.updateMany({
                where: { userId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
        });
    }

    /**
     * Sets the new password hash and revokes the sessions of every OTHER device, in one transaction.
     * False, and nothing is changed, when `oldHash` is no longer the stored one: a password reset at
     * the same moment wins.
     */
    static async changePasswordAndRevokeOtherSessions(p: {
        userId: string;
        oldHash: string;
        newHash: string;
        keepDeviceId: string;
    }): Promise<boolean> {
        return prisma.$transaction(async (tx) => {
            const changed = await tx.userCredentials.updateMany({
                where: { userId: p.userId, password: p.oldHash },
                data: { password: p.newHash },
            });
            if (changed.count === 0) return false;

            await tx.userSession.updateMany({
                where: { userId: p.userId, deviceId: { not: p.keepDeviceId }, revokedAt: null },
                data: { revokedAt: new Date() },
            });
            return true;
        });
    }

    // =======================================================================
    // Prisma: device verification (OTP challenge)
    // =======================================================================

    static async createOtpChallenge(p: {
        challengeId: string;
        userId: string;
        deviceFingerprint: string;
        userAgent: string;
        otpHash: string;
        now: Date;
        expiresAt: Date;
    }): Promise<void> {
        await prisma.$transaction(async (tx) => {
            // Expire any prior unused challenges for this user + device
            await tx.deviceVerification.updateMany({
                where: {
                    userId: p.userId,
                    deviceFingerprint: p.deviceFingerprint,
                    usedAt: null,
                    expiresAt: { gt: p.now },
                },
                data: { expiresAt: p.now },
            });

            await tx.deviceVerification.create({
                data: {
                    challengeId: p.challengeId,
                    userId: p.userId,
                    deviceFingerprint: p.deviceFingerprint,
                    userAgent: p.userAgent,
                    otpHash: p.otpHash,
                    expiresAt: p.expiresAt,
                    attempts: 0,
                    maxAttempts: C.OTP_MAX_ATTEMPTS,
                    lastSentAt: p.now,
                },
            });
        });
    }

    static async expireUnusedChallenge(challengeId: string): Promise<void> {
        await prisma.deviceVerification.updateMany({
            where: { challengeId, usedAt: null, verifiedAt: null },
            data: { expiresAt: new Date() },
        });
    }

    static async findChallengeWithUser(challengeId: string) {
        return prisma.deviceVerification.findUnique({
            where: { challengeId },
            include: { user: true },
        });
    }

    /** Claims one attempt atomically BEFORE the code is compared. count === 0 means "no attempt left". */
    static async claimOtpAttempt(challenge: { id: string; maxAttempts: number }, now: Date) {
        return prisma.deviceVerification.updateMany({
            where: {
                id: challenge.id,
                usedAt: null,
                verifiedAt: null,
                expiresAt: { gt: now },
                attempts: { lt: challenge.maxAttempts },
            },
            data: { attempts: { increment: 1 } },
        });
    }

    /**
     * Marks the challenge as used and trusts the device in one transaction.
     * Returns null when the challenge was already consumed or expired in the meantime.
     */
    static async consumeChallengeAndTrustDevice(p: {
        challenge: ChallengeWithUser;
        publicKey: string;
        publicKeyAlgorithm: string;
        deviceName?: string;
        userAgent: string;
        ipAddress: string | null | undefined;
        now: Date;
    }) {
        return prisma.$transaction(async (tx) => {
            const consumed = await tx.deviceVerification.updateMany({
                where: {
                    id: p.challenge.id,
                    usedAt: null,
                    verifiedAt: null,
                    expiresAt: { gt: new Date() },
                    // lte, because this attempt was already counted by claimOtpAttempt
                    attempts: { lte: p.challenge.maxAttempts },
                    otpHash: p.challenge.otpHash,
                },
                data: { verifiedAt: p.now, usedAt: p.now },
            });

            if (consumed.count === 0) return null;

            const device = await this.upsertTrustedDevice(tx, {
                userId: p.challenge.userId,
                deviceFingerprint: p.challenge.deviceFingerprint,
                deviceName: p.deviceName,
                userAgent: p.userAgent,
                ipAddress: p.ipAddress,
                publicKey: p.publicKey,
                publicKeyAlgorithm: p.publicKeyAlgorithm,
                now: p.now,
            });

            return { user: p.challenge.user, device };
        });
    }

    /** Replaces the OTP of a challenge for "resend". count === 0 means the cooldown is still running. */
    static async refreshChallengeOtp(p: {
        challengeRowId: string;
        otpHash: string;
        expiresAt: Date;
        userAgent: string;
        now: Date;
    }) {
        return prisma.deviceVerification.updateMany({
            where: {
                id: p.challengeRowId,
                usedAt: null,
                verifiedAt: null,
                expiresAt: { gt: p.now },
                lastSentAt: {
                    lte: new Date(p.now.getTime() - C.OTP_RESEND_COOLDOWN_SECONDS * 1000),
                },
            },
            data: {
                otpHash: p.otpHash,
                expiresAt: p.expiresAt,
                attempts: 0,
                lastSentAt: p.now,
                userAgent: p.userAgent,
            },
        });
    }
}
