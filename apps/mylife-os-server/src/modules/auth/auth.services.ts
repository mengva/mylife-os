import crypto from "crypto";
import { AuthError } from "@/server/modules/auth/core/error/auth.error";
import { ServerResponseDto } from "@/server/interfaces/interface.constants";
import { BcryptHelper } from "@/server/utils/util.bcrypt";
import {
    AUTH_TOKEN_NAME,
    OTP_CHALLENGE_TOKEN_NAME,
    SIGNIN_OTP_TOKEN_NAME,
} from "@/server/utils/util.variable";
import {
    type AuthServiceResult,
    type CookieOperation,
} from "@/server/modules/auth/core/cookie/auth.cookie";
import { SessionHelper, SESSION_TTL_SECONDS } from "@/server/utils/util.session";
import { DeviceCryptoHelper, PUBLIC_KEY_ALGORITHM } from "@/server/utils/util.deviceCrypto";
import { HandlerSuccess } from "@/server/utils/util.handleSuccess";
import { EmailHelper, MailOptionsDto } from "@/server/utils/util.email";
import { OtpHelper } from "@/server/utils/util.otp";
import {
    getAuthErrorMessage,
    getAuthSuccessMessage,
} from "@/server/locales/auth/locale.auth.login";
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
} from "@/server/packages/schema/auth";
import { AuthContext } from "@/server/modules/auth/core/context/auth.context";
import { MailServices } from "@/server/lib/mail";
import { Locale } from "@/server/packages/locale/common";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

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
        if (error instanceof AuthError) {
            throw error;
        }
        throw new AuthError((error as Error).message || 'Internal Server Error', 'INTERNAL_SERVER_ERROR', error);
    }

    /** Records a set-cookie operation for the transport adapter to execute. */
    private static recordSetCookie(
        cookies: CookieOperation[],
        name: string,
        value: string,
        maxAge: number
    ): void {
        cookies.push({ action: "set", name, value, maxAge });
    }

    /** Records a clear-cookie operation for the transport adapter to execute. */
    private static recordClearCookie(cookies: CookieOperation[], name: string): void {
        cookies.push({ action: "clear", name });
    }

    /** Get auth token cookie value via generic AuthContext.getCookie */
    private static getAuthToken(authContext: AuthContext): string {
        return authContext.getCookie(AUTH_TOKEN_NAME) || "";
    }

    /**
     * True when the request carries a valid session token AND a valid device signature.
     * Used by signOut, which is public so that an invalid cookie can still be cleared.
     */
    private static async ownsActiveSession(authContext: AuthContext): Promise<boolean> {
        try {
            await UserAuthMiddlewareHelper.requireAuth({
                token: this.getAuthToken(authContext),
                deviceFingerprint: authContext.deviceFingerprint,
                deviceId: authContext.deviceId,
                requestId: authContext.requestId,
                timestamp: authContext.timestamp ? String(authContext.timestamp) : "",
                signature: authContext.signature,
                origin: authContext.apiOrigin,
                method: authContext.method,
                pathWithQuery: authContext.pathWithQuery,
                bodySha256: authContext.bodySha256,
                userAgent: authContext.userAgent,
                locale: authContext.locale,
            });
            return true;
        } catch {
            return false;
        }
    }

    /** Get OTP challenge cookie value via generic AuthContext.getCookie */
    private static getOtpChallengeCookie(authContext: AuthContext): string {
        return authContext.getCookie(OTP_CHALLENGE_TOKEN_NAME) || "";
    }

    /** Get sign-in OTP cookie value via generic AuthContext.getCookie */
    private static getSignInOtpCookie(authContext: AuthContext): string {
        return authContext.getCookie(SIGNIN_OTP_TOKEN_NAME) || "";
    }

    /** Get user ID from AuthContext */
    private static getUserId(authContext: AuthContext): string | undefined {
        return authContext.userId;
    }

    /** Get userAgent from AuthContext */
    private static getUserAgent(authContext: AuthContext): string | null {
        return authContext.userAgent || null;
    }

    /** Get deviceFingerprint from AuthContext */
    private static getDeviceFingerprint(authContext: AuthContext): string | null {
        return authContext.deviceFingerprint || null;
    }

    /** Get locale from AuthContext */
    private static getLocale(authContext: AuthContext): string | undefined {
        return authContext.locale;
    }

    private static async enforceRateLimit(
        key: string,
        maxRequests: number = C.RATE_LIMIT_MAX_REQUESTS,
        authContext?: AuthContext
    ): Promise<void> {
        const count = await repo.incrementWithTtl(`rl:auth:${key}`, C.RATE_LIMIT_WINDOW_SECONDS);
        const locale = authContext?.locale;
        if (count > maxRequests && locale) {
            throw new AuthError(
                getAuthErrorMessage(locale, "accountLocked"),
                "TOO_MANY_REQUESTS"
            );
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

    private static async sendOtpEmail(
        email: string,
        otpCode: string,
        locale?: Locale
    ): Promise<void> {
        const emailOption = MailServices.sendResetCodeEmailSignIn(email, otpCode) as MailOptionsDto;
        if (!emailOption) {
            throw new AuthError(
                getAuthErrorMessage(locale, "serverError"),
                "INTERNAL_SERVER_ERROR"
            );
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
        cookies: CookieOperation[],
        userId: string,
        deviceId: string
    ): Promise<void> {
        await repo.revokeActiveSessionsOfDevice(userId, deviceId);

        const { rawToken } = await SessionHelper.createSession({
            userId,
            deviceId,
            ttlSeconds: SESSION_TTL_SECONDS,
        });

        this.recordSetCookie(cookies, AUTH_TOKEN_NAME, rawToken, SESSION_TTL_SECONDS);
    }

    private static async getOtpChallengeSession(authContext: AuthContext) {
        const token = this.getOtpChallengeCookie(authContext);
        const challengeId = token ? await repo.getOtpChallengeId(token) : null;

        if (!token || !challengeId) {
            throw new AuthError(
                getAuthErrorMessage(authContext.locale, "otpChallengeInvalid"),
                "UNAUTHORIZED"
            );
        }

        return { challengeId, token };
    }

    private static async invalidateOtpChallenge(
        challengeId: string,
        token: string,
        cookies: CookieOperation[]
    ): Promise<void> {
        try {
            await repo.expireUnusedChallenge(challengeId);
            await repo.deleteOtpChallenge(token);
        } finally {
            this.recordClearCookie(cookies, OTP_CHALLENGE_TOKEN_NAME);
        }
    }

    // -----------------------------------------------------------------------
    // Session
    // -----------------------------------------------------------------------

    public static async session(authContext: AuthContext): Promise<AuthServiceResult<ServerResponseDto>> {
        try {
            const userId = this.getUserId(authContext);

            if (!userId) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "unauthorizedSession"),
                    "UNAUTHORIZED"
                );
            }

            const user = await repo.findSessionUser(userId);

            if (!user || !user.isActive) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "userNotFoundOrInactive"),
                    "UNAUTHORIZED"
                );
            }

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "session"), user),
                cookies: [],
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Password sign-in (+ trusted device or email OTP)
    // -----------------------------------------------------------------------

    public static async signIn(
        authContext: AuthContext,
        info: ZodValidationSignIn
    ): Promise<AuthServiceResult<SignInResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const userAgent = authContext.userAgent || null;
            const deviceFingerprint = authContext.deviceFingerprint || null;
            // Already validated against the allowlist in the context ("" when not trusted)
            const loginOrigin = authContext.browserOrigin;

            if (!userAgent || !deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            // Key on the email (not on the client-supplied fingerprint) and do it BEFORE the lookup.
            const normalizedEmail = normalizeEmail(info.email);
            const emailRateKey = `signin:email:${repo.hash(normalizedEmail)}`;
            await this.enforceRateLimit(emailRateKey, C.RATE_LIMIT_MAX_REQUESTS, authContext);

            // 1. Find active user by email (case-insensitive)
            const userInfo = await repo.findActiveUserWithCredentialsByEmail(normalizedEmail);

            // 2. Verify password. Always run bcrypt (dummy hash if no account) so response time
            //    does not reveal whether the email exists.
            const passwordHash = userInfo?.userCredentials?.password || (await getDummyHash());
            const isMatch = await BcryptHelper.bcryptCompare(info.password, passwordHash);

            if (!userInfo || !isMatch) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "invalidCredentials"),
                    "UNAUTHORIZED"
                );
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
                            ipAddress: authContext.ipAddress,
                            deviceName: info.deviceName,
                        });

                        await this.issueAuthSession(cookies, userInfo.id, device.id);

                        return {
                            response: HandlerSuccess.success(
                                getAuthSuccessMessage(authContext.locale, "signIn"),
                                { deviceId: device.id }
                            ),
                            cookies,
                        };
                    }
                }
            }

            // Scenario B: new, untrusted, or revoked device -> require email OTP.
            await this.enforceRateLimit(`otp_send:${userInfo.id}`, 6, authContext);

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
                await this.sendOtpEmail(userInfo.email, plainOtp, authContext.locale);
            } catch (error) {
                await this.invalidateOtpChallenge(challengeId, challengeToken, cookies);
                throw error;
            }

            this.recordSetCookie(cookies, OTP_CHALLENGE_TOKEN_NAME, challengeToken, C.OTP_TTL_SECONDS);

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "otpRequired"), {
                    requiresOtp: true,
                    expiresIn: C.OTP_TTL_SECONDS,
                    cooldownSeconds: C.OTP_RESEND_COOLDOWN_SECONDS,
                }),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Sign out
    // -----------------------------------------------------------------------

    public static async signOut(authContext: AuthContext): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const rawToken = this.getAuthToken(authContext);

            // Revoke the stored session only when the caller proves it owns it
            // (valid token + device signature). A bare or invalid cookie can never
            // sign out someone else's session; it is only removed from this browser.
            if (rawToken && (await this.ownsActiveSession(authContext))) {
                await SessionHelper.revokeSessionByToken(rawToken);
            }

            // Always clear the cookie, so an invalid/expired token does not stay behind
            this.recordClearCookie(cookies, AUTH_TOKEN_NAME);

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "signOut")),
                cookies,
                clearUserInfo: true,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Device verification (OTP) for the password flow
    // -----------------------------------------------------------------------

    public static async verifyOtp(
        authContext: AuthContext,
        input: ZodValidationVerifyOtpInput
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const { otp, publicKey, deviceName } = input;
            const userAgent = authContext.userAgent || null;
            const deviceFingerprint = authContext.deviceFingerprint || null;
            const challengeSession = await this.getOtpChallengeSession(authContext);

            if (!userAgent || !deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            const isValidPublicKey = await DeviceCryptoHelper.isValidSpkiPublicKey(publicKey);
            if (!isValidPublicKey) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            const { challengeId, token } = challengeSession;
            await this.enforceRateLimit(`otp_verify:${challengeId}`, 10, authContext);

            const challenge = await repo.findChallengeWithUser(challengeId);

            if (!challenge) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpChallengeInvalid"),
                    "BAD_REQUEST"
                );
            }

            if (challenge.deviceFingerprint !== deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceMismatchChallenge"),
                    "UNAUTHORIZED"
                );
            }

            if (!challenge.user || !challenge.user.isActive || challenge.user.deletedAt) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "accountUnavailable"),
                    "UNAUTHORIZED"
                );
            }

            const now = new Date();
            if (challenge.usedAt !== null || challenge.verifiedAt !== null) {
                await repo.deleteOtpChallenge(token);
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpAlreadyUsed"),
                    "BAD_REQUEST"
                );
            }

            if (challenge.expiresAt <= now) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpExpired"),
                    "BAD_REQUEST"
                );
            }

            if (challenge.attempts >= challenge.maxAttempts) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "accountLocked"),
                    "TOO_MANY_REQUESTS"
                );
            }

            // Claim an attempt atomically BEFORE comparing, so parallel requests cannot all
            // pass the attempts check at once.
            const claimedAttempt = await repo.claimOtpAttempt(challenge, now);
            if (claimedAttempt.count === 0) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "accountLocked"),
                    "TOO_MANY_REQUESTS"
                );
            }

            const isValidOtp = await BcryptHelper.bcryptCompare(otp, challenge.otpHash);
            if (!isValidOtp) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "invalidCredentials"),
                    "UNAUTHORIZED"
                );
            }

            // Atomic consumption + trust device update.
            // The algorithm is fixed server-side; never trust a client-supplied value.
            const result = await repo.consumeChallengeAndTrustDevice({
                challenge,
                publicKey,
                publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
                deviceName,
                userAgent,
                ipAddress: authContext.ipAddress,
                now,
            });

            if (!result) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "challengeNoLongerValid"),
                    "CONFLICT"
                );
            }

            this.recordClearCookie(cookies, OTP_CHALLENGE_TOKEN_NAME);
            await repo.deleteOtpChallenge(token);

            await this.issueAuthSession(cookies, result.user.id, result.device.id);

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "deviceVerifiedSignIn"), {
                    deviceId: result.device.id,
                }),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async resendOtp(authContext: AuthContext): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const userAgent = authContext.userAgent || null;
            const deviceFingerprint = authContext.deviceFingerprint || null;
            const challengeSession = await this.getOtpChallengeSession(authContext);

            if (!userAgent || !deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            const { challengeId, token } = challengeSession;
            await this.enforceRateLimit(`otp_resend:${challengeId}`, 6, authContext);

            const challenge = await repo.findChallengeWithUser(challengeId);

            if (!challenge || challenge.deviceFingerprint !== deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpChallengeInvalidShort"),
                    "BAD_REQUEST"
                );
            }

            if (!challenge.user || !challenge.user.isActive || challenge.user.deletedAt) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "accountUnavailable"),
                    "UNAUTHORIZED"
                );
            }

            if (challenge.usedAt !== null || challenge.verifiedAt !== null) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "challengeAlreadyCompleted"),
                    "BAD_REQUEST"
                );
            }

            const now = new Date();
            if (challenge.expiresAt <= now) {
                await repo.deleteOtpChallenge(token);
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpExpired"),
                    "BAD_REQUEST"
                );
            }

            const elapsedSeconds = Math.floor((now.getTime() - challenge.lastSentAt.getTime()) / 1000);
            if (elapsedSeconds < C.OTP_RESEND_COOLDOWN_SECONDS) {
                const retryAfter = C.OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpResendWait", { seconds: retryAfter }),
                    "TOO_MANY_REQUESTS"
                );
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
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpResendWait", {
                        seconds: C.OTP_RESEND_COOLDOWN_SECONDS,
                    }),
                    "TOO_MANY_REQUESTS"
                );
            }

            try {
                await repo.setOtpChallenge(token, challenge.challengeId);
                await this.sendOtpEmail(challenge.user.email, plainOtp, authContext.locale);
            } catch (error) {
                await this.invalidateOtpChallenge(challenge.challengeId, token, cookies);
                throw error;
            }

            this.recordSetCookie(cookies, OTP_CHALLENGE_TOKEN_NAME, token, C.OTP_TTL_SECONDS);

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "otpResent"), {
                    expiresIn: C.OTP_TTL_SECONDS,
                    cooldownSeconds: C.OTP_RESEND_COOLDOWN_SECONDS,
                }),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Revoke device
    // -----------------------------------------------------------------------

    public static async revokeDevice(
        authContext: AuthContext,
        input: ZodValidationRevokeDeviceInput
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const { deviceId } = input;
            const authUserId = authContext.userId;

            if (!authUserId) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "authRequired"),
                    "UNAUTHORIZED"
                );
            }

            const device = await repo.findOwnedDevice(deviceId, authUserId);

            if (!device) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceNotFound"),
                    "NOT_FOUND"
                );
            }

            await repo.revokeDeviceWithSessions(device.id);

            // Use authContext userId/deviceId instead of ctx.userInfo
            const userDeviceId = authContext.deviceId;
            let clearUserInfo = false;
            if (userDeviceId === device.id) {
                this.recordClearCookie(cookies, AUTH_TOKEN_NAME);
                clearUserInfo = true;
            }

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "deviceRevoked")),
                cookies,
                clearUserInfo,
            };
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
        locale?: AuthContext["locale"];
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
        authContext: AuthContext,
        input: ZodValidationSendOTPToEmail
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const startedAt = Date.now();
            const userAgent = authContext.userAgent || null;
            const deviceFingerprint = authContext.deviceFingerprint || null;

            if (!userAgent || !deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            const normalizedEmail = normalizeEmail(input.email);
            const emailHash = repo.hash(normalizedEmail);

            await this.enforceRateLimit(`signin_otp_send:${emailHash}`, 5, authContext);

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
                locale: authContext.locale,
                isDecoy: !user,
            });

            this.recordSetCookie(cookies, SIGNIN_OTP_TOKEN_NAME, resetToken, C.SIGN_IN_OTP_TTL_SECONDS);

            await this.padResponseTime(startedAt);

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "signInCodeSent")),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async resendCodeSignInOTP(authContext: AuthContext): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const startedAt = Date.now();
            const userAgent = authContext.userAgent || null;
            const deviceFingerprint = authContext.deviceFingerprint || null;

            if (!userAgent || !deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            const tokenFromCookie = this.getSignInOtpCookie(authContext);
            if (!tokenFromCookie) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "sessionExpired"),
                    "UNAUTHORIZED"
                );
            }

            const session = await repo.getSignInSession(tokenFromCookie);
            if (!session) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "sessionExpired"),
                    "UNAUTHORIZED"
                );
            }

            if (session.deviceFingerprint !== deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceMismatchDetected"),
                    "UNAUTHORIZED"
                );
            }

            // Overall cap on resends, so repeated resending cannot give unlimited guesses.
            await this.enforceRateLimit(`signin_otp_resend:${session.userId}`, 6, authContext);

            const existingOtp = await repo.getSignInOtp(session.userId, deviceFingerprint);

            if (existingOtp?.lastSentAt) {
                const elapsedSeconds = Math.floor((Date.now() - existingOtp.lastSentAt) / 1000);
                if (elapsedSeconds < C.SIGN_IN_OTP_RESEND_COOLDOWN_SECONDS) {
                    const retryAfter = C.SIGN_IN_OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
                    throw new AuthError(
                        getAuthErrorMessage(authContext.locale, "codeResendWait", {
                            seconds: retryAfter,
                        }),
                        "TOO_MANY_REQUESTS"
                    );
                }
            }

            // A decoy session has no real user: skip the lookup and the email, do the rest.
            let realUser: Awaited<ReturnType<typeof repo.findActiveUserByIdAndEmail>> = null;
            if (!session.isDecoy) {
                realUser = await repo.findActiveUserByIdAndEmail(session.userId, session.email);
                if (!realUser) {
                    throw new AuthError(
                        getAuthErrorMessage(authContext.locale, "userNotFoundOrInactive"),
                        "UNAUTHORIZED"
                    );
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

            this.recordSetCookie(cookies, SIGNIN_OTP_TOKEN_NAME, tokenFromCookie, C.SIGN_IN_OTP_TTL_SECONDS);

            if (realUser) {
                await this.sendOtpEmail(realUser.email, otpCode, authContext.locale);
            }

            await this.padResponseTime(startedAt);

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "signInCodeResent")),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async signInOTP(
        authContext: AuthContext,
        info: ZodValidationSignInOTP
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const userAgent = authContext.userAgent || null;
            const deviceFingerprint = authContext.deviceFingerprint || null;

            // 1. Validate userAgent and deviceFingerprint
            // (publicKey is now required by the Zod schema, so the old manual check is gone)
            if (!userAgent || !deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceSecurityInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            // 2. Validate session cookie & retrieve session from Redis
            const tokenFromCookie = this.getSignInOtpCookie(authContext);
            if (!tokenFromCookie) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "sessionExpired"),
                    "UNAUTHORIZED"
                );
            }

            const session = await repo.getSignInSession(tokenFromCookie);
            if (!session) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "sessionExpired"),
                    "UNAUTHORIZED"
                );
            }

            if (session.deviceFingerprint !== deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceMismatchDetected"),
                    "UNAUTHORIZED"
                );
            }

            // 3. Retrieve and verify the OTP record
            const storedOtp = await repo.getSignInOtp(session.userId, deviceFingerprint);

            if (!storedOtp) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "invalidCredentials"),
                    "UNAUTHORIZED"
                );
            }

            // Atomic attempt counter (INCR + EXPIRE NX in one pipeline).
            const attempts = await repo.incrementSignInOtpAttempts(session.userId, deviceFingerprint);
            if (attempts > C.SIGN_IN_OTP_MAX_ATTEMPTS) {
                await repo.deleteSignInOtp(session.userId, deviceFingerprint);
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpMaxAttempts"),
                    "TOO_MANY_REQUESTS"
                );
            }

            const isMatch = await BcryptHelper.bcryptCompare(String(info.code), storedOtp.otpHash);

            if (!isMatch || session.isDecoy) {
                if (attempts >= C.SIGN_IN_OTP_MAX_ATTEMPTS) {
                    await repo.deleteSignInOtp(session.userId, deviceFingerprint);
                }
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "invalidCredentials"),
                    "UNAUTHORIZED"
                );
            }

            // Consume the code. del() returns 1 only for the ONE request that deleted it, so two
            // parallel requests with the correct code cannot both continue.
            const consumed = await repo.deleteSignInOtp(session.userId, deviceFingerprint);
            if (consumed !== 1) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "invalidCredentials"),
                    "UNAUTHORIZED"
                );
            }

            // 4. Verify active user (UNAUTHORIZED, not NOT_FOUND, so deletion is not revealed)
            const userInfo = await repo.findActiveUserByIdAndEmail(session.userId, session.email);

            if (!userInfo) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "userNotFoundOrInactive"),
                    "UNAUTHORIZED"
                );
            }

            // 5. Register / refresh the trusted device
            const isValidPublicKey = await DeviceCryptoHelper.isValidSpkiPublicKey(info.publicKey as string);
            if (!isValidPublicKey) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            const device = await repo.registerTrustedDevice({
                userId: userInfo.id,
                deviceFingerprint,
                deviceName: info.deviceName,
                userAgent,
                ipAddress: authContext.ipAddress,
                publicKey: info.publicKey as string,
                publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
                now: new Date(),
            });

            // 6. Clean up the attempt counter and temporary session
            await Promise.all([
                repo.deleteSignInOtpAttempts(session.userId, deviceFingerprint),
                repo.deleteSignInSession(tokenFromCookie),
            ]);
            this.recordClearCookie(cookies, SIGNIN_OTP_TOKEN_NAME);

            // 7. Create the UserSession and set the opaque HttpOnly auth cookie
            await this.issueAuthSession(cookies, userInfo.id, device.id);

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "signIn"), {
                    deviceId: device.id,
                }),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }
}
