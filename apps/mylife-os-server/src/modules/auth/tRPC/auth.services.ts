import crypto from "crypto";
import { TRPCError } from "@trpc/server";
import { MyContext } from "@/server/server/trpc/trpc.context";
import { MailServices } from "@/server/lib/mail";
import { ServerResponseDto } from "@/server/interfaces/interface.constants";
import { BcryptHelper } from "@/server/utils/util.bcrypt";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";
import { CookieHelper } from "@/server/utils/util.cookie";
import { SessionHelper, SESSION_TTL_SECONDS } from "@/server/utils/util.session";
import { DeviceCryptoHelper, PUBLIC_KEY_ALGORITHM } from "@/server/utils/util.deviceCrypto";
import { HandlerSuccess } from "@/server/utils/util.handleSuccess";
import { tRPCErrorServices } from "@/server/utils/util.handleTRPCError";
import { EmailHelper, MailOptionsDto } from "@/server/utils/util.email";
import { OtpHelper } from "@/server/utils/util.otp";
import {
    getAuthErrorMessage,
    getAuthSuccessMessage,
} from "@/server/locales/auth/locale.auth.login";
import { env } from "@/server/config/config.env";
import { tRPCAuthRepository as repo } from "./auth.repository";
import {
    AUTH_CONSTANTS as C,
    type SignInOtpRecord,
    type SignInOtpSession,
    type SignInResponseDto,
} from "./auth.type";
import {
    ZodValidationRevokeDeviceInput,
    ZodValidationSendOTPToEmail,
    ZodValidationSignIn,
    ZodValidationSignInOTP,
    ZodValidationVerifyOtpInput,
} from "@/server/packages/schema/auth/auth.validate";

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const isPro = env("NODE_ENV") === "production";

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/**
 * A bcrypt hash of a random value. Compared against when the account does not
 * exist, so "unknown email" and "wrong password" take the same time.
 */
let dummyHashPromise: Promise<string> | null = null;
const getDummyHash = (): Promise<string> => {
    if (!dummyHashPromise) {
        dummyHashPromise = BcryptHelper.bcryptHash(crypto.randomBytes(16).toString("hex"));
    }
    return dummyHashPromise;
};

export class tRPCAuthServices {

    // -----------------------------------------------------------------------
    // Shared helpers
    // -----------------------------------------------------------------------

    private static rethrow(error: unknown): never {
        if (error instanceof TRPCError) {
            throw error;
        }
        throw tRPCErrorServices.tRPCError(error as Error | any);
    }

    /** httpOnly + lax + secure(prod). Every auth-related cookie goes through here. */
    private static setAuthCookie(ctx: MyContext, name: string, value: string, maxAge: number): void {
        ctx.setCookie(name, value, {
            ...CookieHelper.option,
            httpOnly: true,
            maxAge,
            secure: isPro,
            sameSite: "lax" as const,
        });
    }

    private static clearAuthCookie(ctx: MyContext, name: string): void {
        this.setAuthCookie(ctx, name, "", 0);
    }

    private static async enforceRateLimit(
        key: string,
        maxRequests: number = C.RATE_LIMIT_MAX_REQUESTS,
        ctx?: MyContext
    ): Promise<void> {
        const count = await repo.incrementWithTtl(`rl:auth:${key}`, C.RATE_LIMIT_WINDOW_SECONDS);
        if (count > maxRequests) {
            throw new TRPCError({
                code: "TOO_MANY_REQUESTS",
                message: getAuthErrorMessage(ctx?.locale, "accountLocked"),
            });
        }
    }

    private static async resetRateLimit(key: string): Promise<void> {
        await repo.deleteKey(`rl:auth:${key}`);
    }

    /** Waits until at least SIGN_IN_OTP_MIN_RESPONSE_MS passed since startedAt. */
    private static async padResponseTime(startedAt: number): Promise<void> {
        const remaining = C.SIGN_IN_OTP_MIN_RESPONSE_MS - (Date.now() - startedAt);
        if (remaining > 0) {
            await new Promise<void>((resolve) => setTimeout(resolve, remaining));
        }
    }

    private static async getOtpChallengeSession(ctx: MyContext) {
        const token = ctx.getCookie(C.OTP_CHALLENGE_COOKIE);
        const challengeId = token ? await repo.getOtpChallengeId(token) : null;

        if (!token || !challengeId) {
            throw new TRPCError({
                code: "UNAUTHORIZED",
                message: getAuthErrorMessage(ctx.locale, "otpChallengeInvalid"),
            });
        }

        return { challengeId, token };
    }

    private static async invalidateOtpChallenge(
        challengeId: string,
        token: string,
        ctx: MyContext
    ): Promise<void> {
        try {
            await repo.expireUnusedChallenge(challengeId);
            await repo.deleteOtpChallenge(token);
        } finally {
            this.clearAuthCookie(ctx, C.OTP_CHALLENGE_COOKIE);
        }
    }

    private static async sendOtpEmail(
        email: string,
        otpCode: string,
        locale?: MyContext["locale"]
    ): Promise<void> {
        const emailOption = MailServices.sendResetCodeEmailSignIn(email, otpCode) as MailOptionsDto;
        if (!emailOption) {
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: getAuthErrorMessage(locale, "serverError"),
            });
        }
        const transporter = EmailHelper.transporter();
        await transporter.sendMail(emailOption);
    }

    /**
     * Creates a new session for this user on THIS device and sets the cookie.
     * Only older sessions of the same device are revoked, so signing in on a phone
     * does not log the laptop out.
     */
    private static async issueAuthSession(
        ctx: MyContext,
        userId: string,
        deviceId: string
    ): Promise<void> {
        await repo.revokeActiveSessionsOfDevice(userId, deviceId);

        const { rawToken } = await SessionHelper.createSession({
            userId,
            deviceId,
            ttlSeconds: SESSION_TTL_SECONDS,
        });

        this.setAuthCookie(ctx, AUTH_TOKEN_NAME, rawToken, SESSION_TTL_SECONDS);
    }

    // -----------------------------------------------------------------------
    // Session
    // -----------------------------------------------------------------------

    public static async session(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const userId = ctx.userInfo?.userId;

            if (!userId) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "unauthorizedSession"),
                });
            }

            const user = await repo.findSessionUser(userId);

            if (!user || !user.isActive) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "userNotFoundOrInactive"),
                });
            }

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "session"), user);
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Password sign-in (+ trusted device or email OTP)
    // -----------------------------------------------------------------------

    public static async signIn(ctx: MyContext, info: ZodValidationSignIn): Promise<SignInResponseDto> {
        try {
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;
            // Already validated against the allowlist in the context ("" when not trusted)
            const loginOrigin = ctx.corsOrigin;

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "deviceInfoRequired"),
                });
            }

            // Key on the email (not on the client-supplied fingerprint) and do it BEFORE the lookup.
            const normalizedEmail = normalizeEmail(info.email);
            const emailRateKey = `signin:email:${repo.hash(normalizedEmail)}`;
            await this.enforceRateLimit(emailRateKey, C.RATE_LIMIT_MAX_REQUESTS, ctx);

            // 1. Find active user by email (case-insensitive)
            const userInfo = await repo.findActiveUserWithCredentialsByEmail(normalizedEmail);

            // 2. Verify password. Always run bcrypt (dummy hash if no account) so response time
            //    does not reveal whether the email exists.
            const passwordHash = userInfo?.userCredentials?.password || (await getDummyHash());
            const isMatch = await BcryptHelper.bcryptCompare(info.password, passwordHash);

            if (!userInfo || !isMatch) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "invalidCredentials"),
                });
            }

            await this.resetRateLimit(emailRateKey);

            // 3. Trusted device with proof-of-possession (private key signature).
            //    The fingerprint is NOT required to match here: the signature is the proof.
            if (
                info.deviceId &&
                info.clientTimestamp &&
                info.clientNonce &&
                info.deviceSignature &&
                loginOrigin
            ) {
                const device = await repo.findTrustedDevice(info.deviceId, userInfo.id);

                if (
                    device?.publicKey &&
                    DeviceCryptoHelper.isValidTimestamp(info.clientTimestamp)
                ) {
                    // Must be byte-identical to the frontend signLoginProof() payload.
                    const loginPayload = DeviceCryptoHelper.buildLoginProofPayload({
                        origin: loginOrigin,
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

                    // Consume the nonce only after a valid signature; it works once.
                    const isFreshProof = isSignatureValid
                        ? await DeviceCryptoHelper.checkAndRecordLoginNonce(device.id, info.clientNonce)
                        : false;

                    if (isSignatureValid && isFreshProof) {
                        // Keep the stored fingerprint fresh so drift never matters.
                        await repo.touchTrustedDevice(device.id, {
                            deviceFingerprint,
                            userAgent,
                            ipAddress: ctx.ip,
                            deviceName: info.deviceName,
                        });

                        await this.issueAuthSession(ctx, userInfo.id, device.id);

                        return HandlerSuccess.success(
                            getAuthSuccessMessage(ctx.locale, "signIn"),
                            { deviceId: device.id }
                        );
                    }
                }
            }

            // Scenario B: new, untrusted, or revoked device -> require email OTP.
            await this.enforceRateLimit(`otp_send:${userInfo.id}`, 6, ctx);

            const plainOtp = OtpHelper.generateSecureOtp();
            const otpHash = await BcryptHelper.bcryptHash(plainOtp);
            const challengeId = crypto.randomUUID();
            const challengeToken = crypto.randomBytes(32).toString("hex");
            const now = new Date();
            const expiresAt = new Date(now.getTime() + C.OTP_TTL_SECONDS * 1000);

            await repo.createOtpChallenge({
                challengeId,
                userId: userInfo.id,
                deviceFingerprint,
                userAgent,
                otpHash,
                now,
                expiresAt,
            });

            try {
                await repo.setOtpChallenge(challengeToken, challengeId);
                await this.sendOtpEmail(userInfo.email, plainOtp, ctx.locale);
            } catch (error) {
                await this.invalidateOtpChallenge(challengeId, challengeToken, ctx);
                throw error;
            }

            this.setAuthCookie(ctx, C.OTP_CHALLENGE_COOKIE, challengeToken, C.OTP_TTL_SECONDS);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "otpRequired"), {
                requiresOtp: true,
                expiresIn: C.OTP_TTL_SECONDS,
                cooldownSeconds: C.OTP_RESEND_COOLDOWN_SECONDS,
            });
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Sign out
    // -----------------------------------------------------------------------

    public static async signOut(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const rawToken = ctx.getCookie(AUTH_TOKEN_NAME);
            if (rawToken) {
                await SessionHelper.revokeSessionByToken(rawToken);
            }

            this.clearAuthCookie(ctx, AUTH_TOKEN_NAME);

            // Reset user info on this request context
            ctx.userInfo = {
                userId: "",
                role: "" as typeof ctx.userInfo.role,
                sessionId: "",
                deviceId: "",
            };

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "signOut"));
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Device verification (OTP) for the password flow
    // -----------------------------------------------------------------------

    public static async verifyOtp(
        ctx: MyContext,
        input: ZodValidationVerifyOtpInput
    ): Promise<ServerResponseDto> {
        try {
            const { otp, publicKey, deviceName } = input;
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;
            const challengeSession = await this.getOtpChallengeSession(ctx);

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "deviceInfoRequired"),
                });
            }

            const isValidPublicKey = await DeviceCryptoHelper.isValidSpkiPublicKey(publicKey);
            if (!isValidPublicKey) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "deviceInfoRequired"),
                });
            }

            const { challengeId, token } = challengeSession;
            await this.enforceRateLimit(`otp_verify:${challengeId}`, 10, ctx);

            const challenge = await repo.findChallengeWithUser(challengeId);

            if (!challenge) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "otpChallengeInvalid"),
                });
            }

            if (challenge.deviceFingerprint !== deviceFingerprint) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "deviceMismatchChallenge"),
                });
            }

            if (!challenge.user || !challenge.user.isActive || challenge.user.deletedAt) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "accountUnavailable"),
                });
            }

            const now = new Date();
            if (challenge.usedAt !== null || challenge.verifiedAt !== null) {
                await repo.deleteOtpChallenge(token);
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "otpAlreadyUsed"),
                });
            }

            if (challenge.expiresAt <= now) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "otpExpired"),
                });
            }

            if (challenge.attempts >= challenge.maxAttempts) {
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, "accountLocked"),
                });
            }

            // Claim an attempt atomically BEFORE comparing, so parallel requests cannot all
            // pass the attempts check at once.
            const claimedAttempt = await repo.claimOtpAttempt(challenge, now);
            if (claimedAttempt.count === 0) {
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, "accountLocked"),
                });
            }

            const isValidOtp = await BcryptHelper.bcryptCompare(otp, challenge.otpHash);
            if (!isValidOtp) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "invalidCredentials"),
                });
            }

            // Atomic consumption + trust device update.
            // The algorithm is fixed server-side; never trust a client-supplied value.
            const result = await repo.consumeChallengeAndTrustDevice({
                challenge,
                publicKey,
                publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
                deviceName,
                userAgent,
                ipAddress: ctx.ip,
                now,
            });

            if (!result) {
                throw new TRPCError({
                    code: "CONFLICT",
                    message: getAuthErrorMessage(ctx.locale, "challengeNoLongerValid"),
                });
            }

            this.clearAuthCookie(ctx, C.OTP_CHALLENGE_COOKIE);
            await repo.deleteOtpChallenge(token);

            await this.issueAuthSession(ctx, result.user.id, result.device.id);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "deviceVerifiedSignIn"), {
                deviceId: result.device.id,
            });
        } catch (error) {
            return this.rethrow(error);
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
                    message: getAuthErrorMessage(ctx.locale, "deviceInfoRequired"),
                });
            }

            const { challengeId, token } = challengeSession;
            await this.enforceRateLimit(`otp_resend:${challengeId}`, 6, ctx);

            const challenge = await repo.findChallengeWithUser(challengeId);

            if (!challenge || challenge.deviceFingerprint !== deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "otpChallengeInvalidShort"),
                });
            }

            if (!challenge.user || !challenge.user.isActive || challenge.user.deletedAt) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "accountUnavailable"),
                });
            }

            if (challenge.usedAt !== null || challenge.verifiedAt !== null) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "challengeAlreadyCompleted"),
                });
            }

            const now = new Date();
            if (challenge.expiresAt <= now) {
                await repo.deleteOtpChallenge(token);
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "otpExpired"),
                });
            }

            const elapsedSeconds = Math.floor((now.getTime() - challenge.lastSentAt.getTime()) / 1000);
            if (elapsedSeconds < C.OTP_RESEND_COOLDOWN_SECONDS) {
                const retryAfter = C.OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, "otpResendWait", { seconds: retryAfter }),
                });
            }

            const plainOtp = OtpHelper.generateSecureOtp();
            const otpHash = await BcryptHelper.bcryptHash(plainOtp);
            const expiresAt = new Date(now.getTime() + C.OTP_TTL_SECONDS * 1000);

            const updateResult = await repo.refreshChallengeOtp({
                challengeRowId: challenge.id,
                otpHash,
                expiresAt,
                userAgent,
                now,
            });

            if (updateResult.count === 0) {
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, "otpResendWait", {
                        seconds: C.OTP_RESEND_COOLDOWN_SECONDS,
                    }),
                });
            }

            try {
                await repo.setOtpChallenge(token, challenge.challengeId);
                await this.sendOtpEmail(challenge.user.email, plainOtp, ctx.locale);
            } catch (error) {
                await this.invalidateOtpChallenge(challenge.challengeId, token, ctx);
                throw error;
            }

            this.setAuthCookie(ctx, C.OTP_CHALLENGE_COOKIE, token, C.OTP_TTL_SECONDS);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "otpResent"), {
                expiresIn: C.OTP_TTL_SECONDS,
                cooldownSeconds: C.OTP_RESEND_COOLDOWN_SECONDS,
            });
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Revoke device
    // -----------------------------------------------------------------------

    public static async revokeDevice(
        ctx: MyContext,
        input: ZodValidationRevokeDeviceInput
    ): Promise<ServerResponseDto> {
        try {
            const { deviceId } = input;
            const authUserId = ctx.userInfo?.userId;

            if (!authUserId) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "authRequired"),
                });
            }

            const device = await repo.findOwnedDevice(deviceId, authUserId);

            if (!device) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: getAuthErrorMessage(ctx.locale, "deviceNotFound"),
                });
            }

            await repo.revokeDeviceWithSessions(device.id);

            if (ctx.userInfo?.deviceId === device.id) {
                this.clearAuthCookie(ctx, AUTH_TOKEN_NAME);
            }

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "deviceRevoked"));
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Email-code sign-in (no password)
    // -----------------------------------------------------------------------

    /**
     * Writes the session + OTP to Redis and sends the email. For an unknown email
     * (isDecoy) everything is stored the same way, only the email is not sent, so
     * later calls (resend / signInOTP) behave the same as for a real account.
     * Awaited by the caller: a detached promise can be frozen when a serverless
     * runtime ends right after the response.
     */
    private static async dispatchSignInOtp(params: {
        resetToken: string;
        userId: string;
        email: string;
        deviceFingerprint: string;
        userAgent: string;
        locale?: MyContext["locale"];
        isDecoy: boolean;
    }): Promise<void> {
        const otpCode = OtpHelper.generateSecureOtp();
        const otpHash = await BcryptHelper.bcryptHash(otpCode);

        const session: SignInOtpSession = {
            userId: params.userId,
            email: params.email,
            deviceFingerprint: params.deviceFingerprint,
            userAgent: params.userAgent,
            isDecoy: params.isDecoy,
        };
        const record: SignInOtpRecord = { otpHash, lastSentAt: Date.now() };

        await Promise.all([
            repo.setSignInSession(params.resetToken, session),
            repo.setSignInOtp(params.userId, params.deviceFingerprint, record),
            repo.deleteSignInOtpAttempts(params.userId, params.deviceFingerprint),
        ]);

        if (params.isDecoy) return;

        try {
            await this.sendOtpEmail(params.email, otpCode, params.locale);
        } catch (error) {
            // Never tell the caller: a mail failure must not look different from success.
            console.error("[auth] failed to send sign-in OTP email", error);
        }
    }

    public static async sendCodeSignInOTP(
        ctx: MyContext,
        input: ZodValidationSendOTPToEmail
    ): Promise<ServerResponseDto> {
        try {
            const startedAt = Date.now();
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "deviceInfoRequired"),
                });
            }

            const normalizedEmail = normalizeEmail(input.email);
            const emailHash = repo.hash(normalizedEmail);

            await this.enforceRateLimit(`signin_otp_send:${emailHash}`, 5, ctx);

            const user = await repo.findActiveUserByEmail(normalizedEmail);

            // Always hand out a cookie and always store a session, so the response (and every
            // later call) looks the same for unknown emails.
            const resetToken = crypto.randomBytes(32).toString("hex");

            await this.dispatchSignInOtp({
                resetToken,
                userId: user?.id ?? `decoy:${emailHash}`,
                email: user?.email ?? normalizedEmail,
                deviceFingerprint,
                userAgent,
                locale: ctx.locale,
                isDecoy: !user,
            });

            this.setAuthCookie(ctx, C.SIGN_IN_OTP_COOKIE, resetToken, C.SIGN_IN_OTP_TTL_SECONDS);

            await this.padResponseTime(startedAt);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "signInCodeSent"));
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async resendCodeSignInOTP(ctx: MyContext): Promise<ServerResponseDto> {
        try {
            const startedAt = Date.now();
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;

            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "deviceInfoRequired"),
                });
            }

            const tokenFromCookie = ctx.getCookie(C.SIGN_IN_OTP_COOKIE);
            if (!tokenFromCookie) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "sessionExpired"),
                });
            }

            const session = await repo.getSignInSession(tokenFromCookie);
            if (!session) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "sessionExpired"),
                });
            }

            if (session.deviceFingerprint !== deviceFingerprint) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "deviceMismatchDetected"),
                });
            }

            // Overall cap on resends, so repeated resending cannot give unlimited guesses.
            await this.enforceRateLimit(`signin_otp_resend:${session.userId}`, 6, ctx);

            const existingOtp = await repo.getSignInOtp(session.userId, deviceFingerprint);

            if (existingOtp?.lastSentAt) {
                const elapsedSeconds = Math.floor((Date.now() - existingOtp.lastSentAt) / 1000);
                if (elapsedSeconds < C.SIGN_IN_OTP_RESEND_COOLDOWN_SECONDS) {
                    const retryAfter = C.SIGN_IN_OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
                    throw new TRPCError({
                        code: "TOO_MANY_REQUESTS",
                        message: getAuthErrorMessage(ctx.locale, "codeResendWait", {
                            seconds: retryAfter,
                        }),
                    });
                }
            }

            // A decoy session has no real user: skip the lookup and the email, do the rest.
            let realUser: Awaited<ReturnType<typeof repo.findActiveUserByIdAndEmail>> = null;
            if (!session.isDecoy) {
                realUser = await repo.findActiveUserByIdAndEmail(session.userId, session.email);
                if (!realUser) {
                    throw new TRPCError({
                        code: "UNAUTHORIZED",
                        message: getAuthErrorMessage(ctx.locale, "userNotFoundOrInactive"),
                    });
                }
            }

            const otpCode = OtpHelper.generateSecureOtp();
            const otpHash = await BcryptHelper.bcryptHash(otpCode);

            // Overwrite the previous OTP so old codes die immediately, and reset the attempt counter.
            const record: SignInOtpRecord = { otpHash, lastSentAt: Date.now() };
            const refreshedSession: SignInOtpSession = {
                userId: session.userId,
                email: realUser?.email ?? session.email,
                deviceFingerprint,
                userAgent,
                isDecoy: session.isDecoy,
            };

            await Promise.all([
                repo.setSignInOtp(session.userId, deviceFingerprint, record),
                repo.deleteSignInOtpAttempts(session.userId, deviceFingerprint),
                repo.setSignInSession(tokenFromCookie, refreshedSession),
            ]);

            this.setAuthCookie(ctx, C.SIGN_IN_OTP_COOKIE, tokenFromCookie, C.SIGN_IN_OTP_TTL_SECONDS);

            if (realUser) {
                await this.sendOtpEmail(realUser.email, otpCode, ctx.locale);
            }

            await this.padResponseTime(startedAt);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "signInCodeResent"));
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async signInOTP(
        ctx: MyContext,
        info: ZodValidationSignInOTP
    ): Promise<ServerResponseDto> {
        try {
            const userAgent = ctx.userAgent || null;
            const deviceFingerprint = ctx.deviceFingerprint || null;

            // 1. Validate userAgent and deviceFingerprint
            // (publicKey is now required by the Zod schema, so the old manual check is gone)
            if (!userAgent || !deviceFingerprint) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "deviceSecurityInfoRequired"),
                });
            }

            // 2. Validate session cookie & retrieve session from Redis
            const tokenFromCookie = ctx.getCookie(C.SIGN_IN_OTP_COOKIE);
            if (!tokenFromCookie) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "sessionExpired"),
                });
            }

            const session = await repo.getSignInSession(tokenFromCookie);
            if (!session) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "sessionExpired"),
                });
            }

            if (session.deviceFingerprint !== deviceFingerprint) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "deviceMismatchDetected"),
                });
            }

            // 3. Retrieve and verify the OTP record
            const storedOtp = await repo.getSignInOtp(session.userId, deviceFingerprint);

            if (!storedOtp) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "invalidCredentials"),
                });
            }

            // Atomic attempt counter (INCR + EXPIRE NX in one pipeline).
            const attempts = await repo.incrementSignInOtpAttempts(session.userId, deviceFingerprint);
            if (attempts > C.SIGN_IN_OTP_MAX_ATTEMPTS) {
                await repo.deleteSignInOtp(session.userId, deviceFingerprint);
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: getAuthErrorMessage(ctx.locale, "otpMaxAttempts"),
                });
            }

            const isMatch = await BcryptHelper.bcryptCompare(String(info.code), storedOtp.otpHash);

            if (!isMatch || session.isDecoy) {
                if (attempts >= C.SIGN_IN_OTP_MAX_ATTEMPTS) {
                    await repo.deleteSignInOtp(session.userId, deviceFingerprint);
                }
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "invalidCredentials"),
                });
            }

            // Consume the code. del() returns 1 only for the ONE request that deleted it, so two
            // parallel requests with the correct code cannot both continue.
            const consumed = await repo.deleteSignInOtp(session.userId, deviceFingerprint);
            if (consumed !== 1) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "invalidCredentials"),
                });
            }

            // 4. Verify active user (UNAUTHORIZED, not NOT_FOUND, so deletion is not revealed)
            const userInfo = await repo.findActiveUserByIdAndEmail(session.userId, session.email);

            if (!userInfo) {
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: getAuthErrorMessage(ctx.locale, "userNotFoundOrInactive"),
                });
            }

            // 5. Register / refresh the trusted device
            const isValidPublicKey = await DeviceCryptoHelper.isValidSpkiPublicKey(info.publicKey as string);
            if (!isValidPublicKey) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: getAuthErrorMessage(ctx.locale, "deviceInfoRequired"),
                });
            }

            const device = await repo.registerTrustedDevice({
                userId: userInfo.id,
                deviceFingerprint,
                deviceName: info.deviceName,
                userAgent,
                ipAddress: ctx.ip,
                publicKey: info.publicKey as string,
                publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
                now: new Date(),
            });

            // 6. Clean up the attempt counter and temporary session
            await Promise.all([
                repo.deleteSignInOtpAttempts(session.userId, deviceFingerprint),
                repo.deleteSignInSession(tokenFromCookie),
            ]);
            this.clearAuthCookie(ctx, C.SIGN_IN_OTP_COOKIE);

            // 7. Create the UserSession and set the opaque HttpOnly auth cookie
            await this.issueAuthSession(ctx, userInfo.id, device.id);

            return HandlerSuccess.success(getAuthSuccessMessage(ctx.locale, "signIn"), {
                deviceId: device.id,
            });
        } catch (error) {
            return this.rethrow(error);
        }
    }
}