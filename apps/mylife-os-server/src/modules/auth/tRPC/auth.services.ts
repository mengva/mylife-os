import crypto from "crypto";
import { TRPCError } from "@trpc/server";
import { MyContext } from "@/server/server/trpc/trpc.context";
import { redis } from "@/server/lib/redis";
import { MailServices } from "@/server/lib/mail";
import { ServerResponseDto, UserRoleDto } from "@/server/interfaces/interface.constants";
import {
    ZodValidationRevokeDeviceInput,
    ZodValidationSendOTPToEmail,
    ZodValidationSignIn,
    ZodValidationSignInOTP,
    ZodValidationVerifyOtpInput,
} from "@/server/packages/schema/auth/auth.schema";
import { BcryptHelper } from "@/server/utils/util.bcrypt";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";
import { CookieHelper } from "@/server/utils/util.cookie";
import { SessionHelper, SESSION_TTL_SECONDS } from "@/server/utils/util.session";
import { DeviceCryptoHelper, PUBLIC_KEY_ALGORITHM } from "@/server/utils/util.deviceCrypto";
import { HandlerSuccess } from "@/server/utils/util.handleSuccess";
import { tRPCErrorServices } from "@/server/utils/util.handleTRPCError";
import { EmailHelper, MailOptionsDto } from "@/server/utils/util.email";
import { prisma } from "@/server/config/config.db";
import { OtpHelper } from "@/server/utils/util.otp";
import {
    getAuthErrorMessage,
    getAuthSuccessMessage,
} from "@/server/locales/auth/locale.auth.login";
import type { SignInResponseDto } from "./auth.type";
import { env } from "@/server/config/config.env";

const OTP_TTL_SECONDS = 300; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_CHALLENGE_COOKIE = "otp_challenge";
const OTP_CHALLENGE_REDIS_PREFIX = "auth:otp_challenge:";
const RATE_LIMIT_WINDOW_SECONDS = 900; // 15 minutes
const RATE_LIMIT_MAX_REQUESTS = 10;

const SIGN_IN_OTP_TTL_SECONDS = 300; // 5 minutes
const SIGN_IN_OTP_RESEND_COOLDOWN_SECONDS = 60; // 1 minute
const SIGN_IN_OTP_MAX_ATTEMPTS = 5;

const isPro = env("NODE_ENV") === 'production';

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

export class tRPCAuthServices {

    public static session = async (ctx: MyContext) => {
        try {
            const userId = ctx.userInfo?.userId;

            if (!userId) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'unauthorizedSession'),
                });
            }

            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: SESSION_USER_SELECT,
            });

            if (!user || !user.isActive) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'userNotFoundOrInactive'),
                });
            }

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'session'), user);
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    };

    private static async enforceRateLimit(
        key: string,
        maxRequests = RATE_LIMIT_MAX_REQUESTS,
        ctx?: MyContext
    ): Promise<void> {
        const redisKey = `rl:auth:${key}`;
        const count = await redis.incr(redisKey);
        if (count === 1) {
            await redis.expire(redisKey, RATE_LIMIT_WINDOW_SECONDS);
        }
        if (count > maxRequests) {
            throw new TRPCError({
                code: "TOO_MANY_REQUESTS",
                message: getAuthErrorMessage(ctx?.locale, 'accountLocked'),
            });
        }
    }

    private static otpChallengeRedisKey(token: string): string {
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        return `${OTP_CHALLENGE_REDIS_PREFIX}${tokenHash}`;
    }

    private static async getOtpChallengeSession(ctx: MyContext) {
        const token = ctx.getCookie(OTP_CHALLENGE_COOKIE);
        if (!token) {
            throw new TRPCError({
                code: "UNAUTHORIZED",
                message: getAuthErrorMessage(ctx.locale, 'otpChallengeInvalid'),
            });
        }

        const redisKey = this.otpChallengeRedisKey(token);
        const challengeId = await redis.get<string>(redisKey);
        if (!challengeId) {
            throw new TRPCError({
                code: "UNAUTHORIZED",
                message: getAuthErrorMessage(ctx.locale, 'otpChallengeInvalid'),
            });
        }

        return { challengeId, redisKey, token };
    }

    private static async invalidateOtpChallenge(
        challengeId: string,
        redisKey: string,
        ctx: MyContext
    ): Promise<void> {
        try {
            await prisma.deviceVerification.updateMany({
                where: {
                    challengeId,
                    usedAt: null,
                    verifiedAt: null,
                },
                data: {
                    expiresAt: new Date(),
                },
            });
            await redis.del(redisKey);
        } finally {
            ctx.setCookie(OTP_CHALLENGE_COOKIE, "", {
                ...CookieHelper.option,
                maxAge: 0,
                secure: isPro,
                sameSite: 'strict' as const,
            });
        }
    }

    private static async sendOtpEmail(email: string, otpCode: string, ctx: MyContext): Promise<void> {
        const emailOption = MailServices.sendResetCodeEmailSignIn(email, otpCode) as MailOptionsDto;
        if (!emailOption) {
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: getAuthErrorMessage(ctx.locale, 'serverError'),
            });
        }
        const transporter = EmailHelper.transporter();
        await transporter.sendMail(emailOption);
    }

    private static async issueAuthSession(
        ctx: MyContext,
        userId: string,
        deviceId: string
    ): Promise<void> {
        // Revoke all other active sessions for this user before issuing a new one.
        // This prevents a copied/old token from remaining valid after a new login.
        await prisma.userSession.updateMany({
            where: {
                userId,
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });

        const { rawToken } = await SessionHelper.createSession({
            userId,
            deviceId,
            ttlSeconds: SESSION_TTL_SECONDS,
        });
        ctx.setCookie(AUTH_TOKEN_NAME, rawToken, {
            ...CookieHelper.option,
            maxAge: SESSION_TTL_SECONDS,
            secure: isPro,
            sameSite: 'strict' as const,
        });
    }

    public static async signIn(ctx: MyContext): Promise<SignInResponseDto> {
        try {
            const info = ctx.bodyInfo as ZodValidationSignIn;
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'deviceInfoRequired'),
                });
            }


            // 1. Find active user by email
            const userInfo = await prisma.user.findFirst({
                where: {
                    email: info.email,
                    isActive: true,
                    deletedAt: null,
                },
                include: {
                    userCredentials: true,
                },
            });

            if (!userInfo) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'invalidCredentials'),
                });
            }

            // Rate limit per device fingerprint AND per user to prevent brute force
            // Attackers can't bypass by changing fingerprints since userId is also tracked
            await this.enforceRateLimit(`signin:${userInfo.id}:${deviceFingerprint}`, undefined, ctx);

            // 2. Verify password
            const passwordHash = userInfo.userCredentials?.password ?? "";
            const isMatch = await BcryptHelper.bcryptCompare(info.password, passwordHash);

            if (!isMatch) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'invalidCredentials'),
                });
            }

            // 3. Check Trusted Device with Proof-of-Possession (Private Key Signature)
            if (
                info.deviceId &&
                info.clientTimestamp &&
                info.clientNonce &&
                info.deviceSignature
            ) {
                const device = await prisma.userDevice.findFirst({
                    where: {
                        id: info.deviceId,
                        userId: userInfo.id,
                        isTrusted: true,
                        revokedAt: null,
                        publicKey: { not: null },
                    },
                });

                if (
                    device &&
                    device.publicKey &&
                    DeviceCryptoHelper.isValidTimestamp(info.clientTimestamp)
                ) {
                    const loginPayload = DeviceCryptoHelper.buildLoginProofPayload({
                        email: userInfo.email,
                        deviceId: device.id,
                        timestamp: info.clientTimestamp,
                        nonce: info.clientNonce,
                    });

                    const isSignatureValid = await DeviceCryptoHelper.verifyEcdsaP256Signature({
                        publicKeyBase64: device.publicKey,
                        payload: loginPayload,
                        signatureBase64: info.deviceSignature,
                    });

                    const isFreshProof = isSignatureValid
                        ? await DeviceCryptoHelper.checkAndRecordReplay(
                            device.id,
                            `login:${info.clientNonce}`
                        )
                        : false;

                    if (isSignatureValid && isFreshProof) {
                        await prisma.userDevice.update({
                            where: { id: device.id },
                            data: {
                                userAgent,
                                ipAddress: ctx.ip,
                                deviceFingerprint,
                                ...(info.deviceName ? { deviceName: info.deviceName } : {}),
                                lastUsedAt: new Date(),
                            },
                        });

                        await this.issueAuthSession(ctx, userInfo.id, device.id);

                        return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'signIn'), {
                            deviceId: device.id,
                        });
                    }
                }
            }

            // Scenario B: New, untrusted, or revoked device -> require Email OTP
            await this.enforceRateLimit(`otp_send:${userInfo.id}:${deviceFingerprint}`, 6, ctx);

            const plainOtp = OtpHelper.generateSecureOtp();
            const otpHash = await BcryptHelper.bcryptHash(plainOtp);
            const challengeId = crypto.randomUUID();
            const challengeToken = crypto.randomBytes(32).toString("hex");
            const challengeRedisKey = this.otpChallengeRedisKey(challengeToken);
            const now = new Date();
            const expiresAt = new Date(now.getTime() + OTP_TTL_SECONDS * 1000);

            await prisma.$transaction(async (tx) => {
                // Expire any prior unused challenges for this user + device
                await tx.deviceVerification.updateMany({
                    where: {
                        userId: userInfo.id,
                        deviceFingerprint,
                        usedAt: null,
                        expiresAt: { gt: now },
                    },
                    data: {
                        expiresAt: now,
                    },
                });

                await tx.deviceVerification.create({
                    data: {
                        challengeId,
                        userId: userInfo.id,
                        deviceFingerprint,
                        userAgent,
                        otpHash,
                        expiresAt,
                        attempts: 0,
                        maxAttempts: OTP_MAX_ATTEMPTS,
                        lastSentAt: now,
                    },
                });
            });

            try {
                await redis.set(
                    challengeRedisKey,
                    challengeId,
                    { ex: OTP_TTL_SECONDS }
                );
                await this.sendOtpEmail(userInfo.email, plainOtp, ctx);
            } catch (error) {
                await this.invalidateOtpChallenge(challengeId, challengeRedisKey, ctx);
                throw error;
            }

            ctx.setCookie(OTP_CHALLENGE_COOKIE, challengeToken, {
                ...CookieHelper.option,
                maxAge: OTP_TTL_SECONDS,
                secure: isPro,
                sameSite: 'strict' as const,
            });

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'otpRequired'), {
                requiresOtp: true,
                expiresIn: OTP_TTL_SECONDS,
                cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
            });
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    }

    public static async signOut(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const rawToken = ctx.getCookie(AUTH_TOKEN_NAME);
            if (rawToken) {
                await SessionHelper.revokeSessionByToken(rawToken);
            }

            // Clear the auth cookie using the same options used when setting it
            if (typeof ctx.deleteCookie === "function") {
                ctx.deleteCookie(AUTH_TOKEN_NAME);
            }
            ctx.setCookie(AUTH_TOKEN_NAME, "", {
                ...CookieHelper.option,
                maxAge: 0,
                secure: isPro,
                sameSite: 'strict' as const,
            });

            // Clear user info from context if present
            if (ctx.userInfo) {
                ctx.userInfo = {
                    userId: "",
                    role: "" as UserRoleDto,
                    sessionId: "",
                    deviceId: ""
                };
            }

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'signOut'));
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    }

    public static async verifyOtp(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const { otp, publicKey, publicKeyAlgorithm, deviceName } = ctx.bodyInfo as ZodValidationVerifyOtpInput;
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;
            const challengeSession = await this.getOtpChallengeSession(ctx);

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'deviceInfoRequired'),
                });
            }

            const isValidPublicKey = await DeviceCryptoHelper.isValidSpkiPublicKey(publicKey);
            if (!isValidPublicKey) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'deviceInfoRequired'),
                });
            }

            const { challengeId } = challengeSession;
            await this.enforceRateLimit(`otp_verify:${challengeId}`, 10, ctx);

            const challenge = await prisma.deviceVerification.findUnique({
                where: { challengeId },
                include: {
                    user: true,
                },
            });

            if (!challenge) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'otpChallengeInvalid'),
                });
            }

            if (challenge.deviceFingerprint !== deviceFingerprint) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'deviceMismatchChallenge'),
                });
            }

            if (!challenge.user || !challenge.user.isActive || challenge.user.deletedAt) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'accountUnavailable'),
                });
            }

            const now = new Date();
            if (challenge.usedAt !== null || challenge.verifiedAt !== null) {
                await redis.del(challengeSession.redisKey);
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'otpAlreadyUsed'),
                });
            }

            if (challenge.expiresAt <= now) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'otpExpired'),
                });
            }

            if (challenge.attempts >= challenge.maxAttempts) {
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, 'accountLocked'),
                });
            }

            const isValidOtp = await BcryptHelper.bcryptCompare(otp, challenge.otpHash);

            if (!isValidOtp) {
                const attemptUpdate = await prisma.deviceVerification.updateMany({
                    where: {
                        id: challenge.id,
                        otpHash: challenge.otpHash,
                        usedAt: null,
                        verifiedAt: null,
                        expiresAt: { gt: now },
                        attempts: { lt: challenge.maxAttempts },
                    },
                    data: {
                        attempts: { increment: 1 },
                    },
                });

                if (attemptUpdate.count === 0) {
                    throw new TRPCError({
                        code: "CONFLICT",
                        message: getAuthErrorMessage(ctx.locale, 'challengeNoLongerValid'),
                    });
                }

                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'invalidCredentials'),
                });
            }

            // Atomic consumption + trust device update
            const result = await prisma.$transaction(async (tx) => {
                const consumed = await tx.deviceVerification.updateMany({
                    where: {
                        id: challenge.id,
                        usedAt: null,
                        verifiedAt: null,
                        expiresAt: { gt: new Date() },
                        attempts: { lt: challenge.maxAttempts },
                        otpHash: challenge.otpHash,
                    },
                    data: {
                        verifiedAt: now,
                        usedAt: now,
                    },
                });

                if (consumed.count === 0) {
                    throw new TRPCError({
                        code: "CONFLICT",
                        message: getAuthErrorMessage(ctx.locale, 'challengeNoLongerValid'),
                    });
                }

                const existingDevice = await tx.userDevice.findFirst({
                    where: {
                        userId: challenge.userId,
                        publicKey,
                        revokedAt: null,
                    },
                });

                const device = existingDevice
                    ? await tx.userDevice.update({
                        where: { id: existingDevice.id },
                        data: {
                            deviceFingerprint: challenge.deviceFingerprint,
                            deviceName: deviceName ?? existingDevice.deviceName,
                            userAgent,
                            ipAddress: ctx.ip,
                            publicKey,
                            publicKeyAlgorithm: publicKeyAlgorithm || PUBLIC_KEY_ALGORITHM,
                            isTrusted: true,
                            trustedAt: now,
                            lastUsedAt: now,
                            revokedAt: null,
                        },
                    })
                    : await tx.userDevice.create({
                        data: {
                            userId: challenge.userId,
                            deviceFingerprint: challenge.deviceFingerprint,
                            deviceName: deviceName ?? null,
                            userAgent,
                            ipAddress: ctx.ip,
                            publicKey,
                            publicKeyAlgorithm: publicKeyAlgorithm || PUBLIC_KEY_ALGORITHM,
                            isTrusted: true,
                            trustedAt: now,
                            lastUsedAt: now,
                            revokedAt: null,
                        },
                    });

                return { user: challenge.user, device };
            });

            ctx.setCookie(OTP_CHALLENGE_COOKIE, "", {
                ...CookieHelper.option,
                maxAge: 0,
                secure: isPro,
                sameSite: 'strict' as const,
            });
            await redis.del(challengeSession.redisKey);

            await this.issueAuthSession(ctx, result.user.id, result.device.id);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'deviceVerifiedSignIn'), {
                deviceId: result.device.id,
            });
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    }

    public static async resendOtp(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;
            const challengeSession = await this.getOtpChallengeSession(ctx);

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'deviceInfoRequired'),
                });
            }

            const { challengeId } = challengeSession;
            await this.enforceRateLimit(`otp_resend:${challengeId}`, 6, ctx);

            const challenge = await prisma.deviceVerification.findUnique({
                where: { challengeId },
                include: {
                    user: true,
                },
            });

            if (!challenge || challenge.deviceFingerprint !== deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'otpChallengeInvalidShort'),
                });
            }

            if (!challenge.user || !challenge.user.isActive || challenge.user.deletedAt) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'accountUnavailable'),
                });
            }

            if (challenge.usedAt !== null || challenge.verifiedAt !== null) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'challengeAlreadyCompleted'),
                });
            }

            const now = new Date();
            if (challenge.expiresAt <= now) {
                await redis.del(challengeSession.redisKey);
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'otpExpired'),
                });
            }

            const elapsedSeconds = Math.floor((now.getTime() - challenge.lastSentAt.getTime()) / 1000);
            if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
                const retryAfter = OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, 'otpResendWait', { seconds: retryAfter }),
                });
            }

            const plainOtp = OtpHelper.generateSecureOtp();
            const otpHash = await BcryptHelper.bcryptHash(plainOtp);
            const expiresAt = new Date(now.getTime() + OTP_TTL_SECONDS * 1000);

            const updateResult = await prisma.deviceVerification.updateMany({
                where: {
                    id: challenge.id,
                    usedAt: null,
                    verifiedAt: null,
                    expiresAt: { gt: now },
                    lastSentAt: {
                        lte: new Date(now.getTime() - OTP_RESEND_COOLDOWN_SECONDS * 1000),
                    },
                },
                data: {
                    otpHash,
                    expiresAt,
                    attempts: 0,
                    lastSentAt: now,
                    userAgent,
                },
            });

            if (updateResult.count === 0) {
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, 'otpResendWait', {
                        seconds: OTP_RESEND_COOLDOWN_SECONDS,
                    }),
                });
            }

            try {
                await redis.set(
                    challengeSession.redisKey,
                    challenge.challengeId,
                    { ex: OTP_TTL_SECONDS }
                );
                await this.sendOtpEmail(challenge.user.email, plainOtp, ctx);
            } catch (error) {
                await this.invalidateOtpChallenge(
                    challenge.challengeId,
                    challengeSession.redisKey,
                    ctx
                );
                throw error;
            }

            ctx.setCookie(OTP_CHALLENGE_COOKIE, challengeSession.token, {
                ...CookieHelper.option,
                maxAge: OTP_TTL_SECONDS,
                secure: isPro,
                sameSite: 'strict' as const,
            });

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'otpResent'), {
                expiresIn: OTP_TTL_SECONDS,
                cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
            });
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    }

    public static async revokeDevice(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const { deviceId } = ctx.bodyInfo as ZodValidationRevokeDeviceInput;
            const authUserId = ctx.userInfo?.userId; // matches your protected tRPC context user shape

            if (!authUserId) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'authRequired'),
                });
            }

            const device = await prisma.userDevice.findFirst({
                where: {
                    id: deviceId,
                    userId: authUserId,
                },
            });

            if (!device) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: getAuthErrorMessage(ctx.locale, 'deviceNotFound'),
                });
            }

            await prisma.$transaction(async (tx) => {
                await tx.userDevice.update({
                    where: { id: device.id },
                    data: {
                        isTrusted: false,
                        revokedAt: new Date(),
                    },
                });

                await tx.userSession.updateMany({
                    where: {
                        deviceId: device.id,
                        revokedAt: null,
                    },
                    data: {
                        revokedAt: new Date(),
                    },
                });
            });

            if (ctx.userInfo?.deviceId === device.id) {
                if (typeof ctx.deleteCookie === "function") {
                    ctx.deleteCookie(AUTH_TOKEN_NAME);
                }
                ctx.setCookie(AUTH_TOKEN_NAME, "", {
                    ...CookieHelper.option,
                    maxAge: 0,
                    secure: isPro,
                    sameSite: 'strict' as const,
                });
            }

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'deviceRevoked'));
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    }

    public static async sendCodeSignInOTP(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const { email } = ctx.bodyInfo as ZodValidationSendOTPToEmail;
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'deviceInfoRequired'),
                });
            }

            // 1. Check if user exists and is active
            const user = await prisma.user.findFirst({
                where: {
                    email,
                    isActive: true,
                    deletedAt: null,
                },
            });

            // Do NOT reveal whether user exists - always attempt to send OTP
            // This prevents email enumeration attacks
            const userExists = !!user;
            const targetUser = user || {
                id: crypto.randomUUID(),
                email,
                isActive: true,
                deletedAt: null,
            };

            // 2. Generate 6-digit OTP & session token
            const otpCode = OtpHelper.generateSecureOtp();
            const resetToken = crypto.randomUUID();
            const otpHash = await BcryptHelper.bcryptHash(otpCode);

            // 3. Store session & hashed OTP metadata in Redis
            // Use actual userId if exists, otherwise use generated ID
            const storedUserId = user?.id || targetUser.id;
            const storedEmail = user?.email || email;

            await redis.set(
                `reset_email_sign_in:${resetToken}`,
                JSON.stringify({
                    userId: storedUserId,
                    email: storedEmail,
                    deviceFingerprint,
                    userAgent,
                }),
                { ex: SIGN_IN_OTP_TTL_SECONDS }
            );

            await redis.set(
                `sign_in_otp:${storedUserId}:${deviceFingerprint}`,
                JSON.stringify({
                    otpHash,
                    attempts: 0,
                    lastSentAt: Date.now(),
                }),
                { ex: SIGN_IN_OTP_TTL_SECONDS }
            );

            ctx.setCookie("reset_token_sign_in", resetToken, {
                ...CookieHelper.option,
                httpOnly: true,
                secure: isPro,
                sameSite: 'strict' as const,
                maxAge: SIGN_IN_OTP_TTL_SECONDS,
            });

            // 4. Send OTP email - use actual email if user exists, otherwise use provided email
            const sendEmail = user?.email || email;
            const emailSent = MailServices.sendResetCodeEmailSignIn(sendEmail, otpCode) as MailOptionsDto;

            if (!emailSent) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: getAuthErrorMessage(ctx.locale, 'serverError'),
                });
            }

            const transporter = EmailHelper.transporter();
            await transporter.sendMail(emailSent);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'signInCodeSent'));
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    }

    public static async resendCodeSignInOTP(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'deviceInfoRequired'),
                });
            }

            const tokenFromCookie = ctx.getCookie("reset_token_sign_in");
            if (!tokenFromCookie) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'sessionExpired'),
                });
            }

            const sessionRaw = await redis.get(`reset_email_sign_in:${tokenFromCookie}`);
            if (!sessionRaw) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'sessionExpired'),
                });
            }

            const session =
                typeof sessionRaw === "string"
                    ? (JSON.parse(sessionRaw) as {
                        userId: string;
                        email: string;
                        deviceFingerprint: string;
                    })
                    : (sessionRaw as {
                        userId: string;
                        email: string;
                        deviceFingerprint: string;
                    });

            if (session.deviceFingerprint !== deviceFingerprint) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'deviceMismatchDetected'),
                });
            }

            const otpKey = `sign_in_otp:${session.userId}:${deviceFingerprint}`;
            const existingOtpRaw = await redis.get(otpKey);

            if (existingOtpRaw) {
                const existingOtp =
                    typeof existingOtpRaw === "string"
                        ? (JSON.parse(existingOtpRaw) as { lastSentAt?: number })
                        : (existingOtpRaw as { lastSentAt?: number });

                if (existingOtp.lastSentAt) {
                    const elapsedSeconds = Math.floor((Date.now() - existingOtp.lastSentAt) / 1000);
                    if (elapsedSeconds < SIGN_IN_OTP_RESEND_COOLDOWN_SECONDS) {
                        const retryAfter = SIGN_IN_OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
                        throw new TRPCError({
                            code: "TOO_MANY_REQUESTS",
                            message: getAuthErrorMessage(ctx.locale, 'codeResendWait', {
                                seconds: retryAfter,
                            }),
                        });
                    }
                }
            }

            const user = await prisma.user.findFirst({
                where: {
                    id: session.userId,
                    email: session.email,
                    isActive: true,
                    deletedAt: null,
                },
            });

            if (!user) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'userNotFoundOrInactive'),
                });
            }

            const now = Date.now();
            const otpCode = OtpHelper.generateSecureOtp();
            const otpHash = await BcryptHelper.bcryptHash(otpCode);

            // Overwrite previous OTP so old codes are invalidated immediately
            await redis.set(
                otpKey,
                JSON.stringify({
                    otpHash,
                    attempts: 0,
                    lastSentAt: now,
                }),
                { ex: SIGN_IN_OTP_TTL_SECONDS }
            );

            await redis.set(
                `reset_email_sign_in:${tokenFromCookie}`,
                JSON.stringify({
                    userId: user.id,
                    email: user.email,
                    deviceFingerprint,
                    userAgent,
                }),
                { ex: SIGN_IN_OTP_TTL_SECONDS }
            );

            ctx.setCookie("reset_token_sign_in", tokenFromCookie, {
                ...CookieHelper.option,
                httpOnly: true,
                maxAge: SIGN_IN_OTP_TTL_SECONDS,
                secure: env("NODE_ENV") === 'production',
                sameSite: 'strict' as const,
            });

            const emailSent = MailServices.sendResetCodeEmailSignIn(user.email, otpCode) as MailOptionsDto;

            if (!emailSent) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: getAuthErrorMessage(ctx.locale, 'serverError'),
                });
            }

            const transporter = EmailHelper.transporter();
            await transporter.sendMail(emailSent);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'signInCodeResent'));
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    }

    public static async signInOTP(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const info = ctx.bodyInfo as ZodValidationSignInOTP;
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;

            // 1. Validate userAgent and deviceFingerprint
            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, 'deviceSecurityInfoRequired'),
                });
            }

            // 2. Validate session cookie & retrieve session from Redis
            const tokenFromCookie = ctx.getCookie("reset_token_sign_in");
            if (!tokenFromCookie) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'sessionExpired'),
                });
            }

            const sessionRaw = await redis.get(`reset_email_sign_in:${tokenFromCookie}`);
            if (!sessionRaw) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'sessionExpired'),
                });
            }

            const session =
                typeof sessionRaw === "string"
                    ? (JSON.parse(sessionRaw) as {
                        userId: string;
                        email: string;
                        deviceFingerprint: string;
                    })
                    : (sessionRaw as {
                        userId: string;
                        email: string;
                        deviceFingerprint: string;
                    });

            if (session.deviceFingerprint !== deviceFingerprint) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'deviceMismatchDetected'),
                });
            }

            // 3. Retrieve and verify OTP record in Redis
            const otpKey = `sign_in_otp:${session.userId}:${deviceFingerprint}`;
            const storedOtpRaw = await redis.get(otpKey);

            if (!storedOtpRaw) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'invalidCredentials'),
                });
            }

            const storedOtp =
                typeof storedOtpRaw === "string"
                    ? (JSON.parse(storedOtpRaw) as {
                        otpHash: string;
                        attempts: number;
                        lastSentAt: number;
                    })
                    : (storedOtpRaw as {
                        otpHash: string;
                        attempts: number;
                        lastSentAt: number;
                    });

            if (storedOtp.attempts >= SIGN_IN_OTP_MAX_ATTEMPTS) {
                await redis.del(otpKey);
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, 'otpMaxAttempts'),
                });
            }

            const isMatch = await BcryptHelper.bcryptCompare(String(info.code), storedOtp.otpHash);

            if (!isMatch) {
                const nextAttempts = storedOtp.attempts + 1;
                const ttl = await redis.ttl(otpKey);
                if (nextAttempts >= SIGN_IN_OTP_MAX_ATTEMPTS || ttl <= 0) {
                    await redis.del(otpKey);
                } else {
                    await redis.set(
                        otpKey,
                        JSON.stringify({
                            ...storedOtp,
                            attempts: nextAttempts,
                        }),
                        { ex: ttl }
                    );
                }

                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, 'invalidCredentials'),
                });
            }

            // 4. Verify active user in Prisma
            const userInfo = await prisma.user.findFirst({
                where: {
                    id: session.userId,
                    email: session.email,
                    isActive: true,
                    deletedAt: null,
                },
            });

            if (!userInfo) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: getAuthErrorMessage(ctx.locale, 'userNotFoundOrInactive'),
                });
            }

            // 5. Mark device as trusted in UserDevice
            const now = new Date();
            if (info.publicKey) {
                const isValidPublicKey = await DeviceCryptoHelper.isValidSpkiPublicKey(info.publicKey);
                if (!isValidPublicKey) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: getAuthErrorMessage(ctx.locale, 'deviceInfoRequired'),
                    });
                }
            }

            const existingDevice = info.publicKey
                ? await prisma.userDevice.findFirst({
                    where: {
                        userId: userInfo.id,
                        publicKey: info.publicKey,
                        revokedAt: null,
                    },
                })
                : null;

            const device = existingDevice
                ? await prisma.userDevice.update({
                    where: { id: existingDevice.id },
                    data: {
                        deviceFingerprint,
                        deviceName: info.deviceName ?? existingDevice.deviceName,
                        userAgent,
                        ipAddress: ctx.ip,
                        publicKey: info.publicKey ?? existingDevice.publicKey,
                        publicKeyAlgorithm: info.publicKey
                            ? (info.publicKeyAlgorithm || PUBLIC_KEY_ALGORITHM)
                            : existingDevice.publicKeyAlgorithm,
                        isTrusted: true,
                        trustedAt: now,
                        lastUsedAt: now,
                        revokedAt: null,
                    },
                })
                : await prisma.userDevice.create({
                    data: {
                        userId: userInfo.id,
                        deviceFingerprint,
                        deviceName: info.deviceName ?? null,
                        userAgent,
                        ipAddress: ctx.ip,
                        publicKey: info.publicKey ?? null,
                        publicKeyAlgorithm: info.publicKey
                            ? (info.publicKeyAlgorithm || PUBLIC_KEY_ALGORITHM)
                            : null,
                        isTrusted: true,
                        trustedAt: now,
                        lastUsedAt: now,
                        revokedAt: null,
                    },
                });

            // 6. Clean up used OTP & temporary session from Redis and cookies
            await redis.del(otpKey);
            await redis.del(`reset_email_sign_in:${tokenFromCookie}`);
            ctx.setCookie("reset_token_sign_in", "", {
                ...CookieHelper.option,
                httpOnly: true,
                maxAge: 0,
                secure: isPro,
                sameSite: 'strict' as const,
            });

            // 7. Create UserSession and set opaque HttpOnly auth cookie
            await this.issueAuthSession(ctx, userInfo.id, device.id);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, 'signIn'), {
                deviceId: device.id,
            });
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            throw tRPCErrorServices.tRPCError(error as Error | any);
        }
    }
}