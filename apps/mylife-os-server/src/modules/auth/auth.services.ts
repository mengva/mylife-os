import crypto from "crypto";
import { AuthError, type AuthFieldErrors } from "@/server/modules/auth/core/error/auth.error";
import { ServerResponseDto } from "@/server/interfaces/interface.constants";
import { BcryptHelper } from "@/server/utils/util.bcrypt";
import {
    AUTH_TOKEN_NAME,
    OTP_CHALLENGE_TOKEN_NAME,
    REGISTER_TOKEN_NAME,
    RESET_TOKEN_NAME,
    SIGNIN_OTP_TOKEN_NAME,
} from "@/server/utils/util.variable";
import {
    type AuthServiceResult,
    type CookieOperation,
} from "@/server/modules/auth/core/cookie/auth.cookie";
import { SessionHelper, SESSION_TTL_SECONDS } from "@/server/utils/util.session";
import { DeviceCryptoHelper, PUBLIC_KEY_ALGORITHM } from "@/server/utils/util.deviceCrypto";
import { HandlerSuccess } from "@/server/utils/util.handleSuccess";
import { EmailHelper } from "@/server/utils/util.email";
import { OtpHelper } from "@/server/utils/util.otp";
import {
    getAuthErrorMessage,
    getAuthSuccessMessage,
} from "@/server/locales/auth/locale.auth.login";
import { tRPCAuthRepository as repo } from "./auth.repository";
import {
    AUTH_CONSTANTS as C,
    type PasswordResetOtpRecord,
    type PasswordResetSession,
    type RegisterOtpRecord,
    type RegisterSession,
    type SignInOtpRecord,
    type SignInOtpSession,
    type SignInResponseDto,
} from "./auth.type";
import {
    ZodValidationChangePassword,
    ZodValidationRegister,
    ZodValidationRevokeDeviceInput,
    ZodValidationSendOTPToEmail,
    ZodValidationServerResetPassword,
    ZodValidationSignIn,
    ZodValidationSignInOTP,
    ZodValidationVerifyOtpInput,
    ZodValidationVerifyRegister,
} from "@workspace/shared/schema/auth";
import { AuthContext } from "@/server/modules/auth/core/context/auth.context";
import { MailServices, type AuthCodeMailParams, type AuthNoticeMailParams } from "@/server/lib/mail";
import { getAuthRegisterMessage, type AuthRegisterMessageKey } from "@/server/locales/auth/locale.auth.register";
import { isPublicRegistrationOpen } from "@/server/config/config.env";
import { Locale } from "@workspace/shared/locale/common";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { closeDeviceSockets, closeOtherDeviceSockets, closeUserSockets } from "@/server/utils/util.wsRegistry";
import { toRateLimitIp } from "@/server/utils/util.rateLimitIp";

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

/** Stands in for the user id of an unknown email, so the same queries run as for a real account. */
const NO_USER_ID = "00000000-0000-0000-0000-000000000000";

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
    /** maxAge in seconds; undefined = a browser-session cookie. */
    private static recordSetCookie(
        cookies: CookieOperation[],
        name: string,
        value: string,
        maxAge: number | undefined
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

    /** Counts one request; true while the key is within its limit for this window. */
    private static async isWithinRateLimit(key: string, maxRequests: number): Promise<boolean> {
        const count = await repo.incrementWithTtl(`rl:auth:${key}`, C.RATE_LIMIT_WINDOW_SECONDS);
        return count <= maxRequests;
    }

    private static rateLimitError(authContext?: AuthContext): AuthError {
        return new AuthError(getAuthErrorMessage(authContext?.locale, "accountLocked"), "TOO_MANY_REQUESTS");
    }

    private static async enforceRateLimit(
        key: string,
        maxRequests: number = C.RATE_LIMIT_MAX_REQUESTS,
        authContext?: AuthContext
    ): Promise<void> {
        if (!(await this.isWithinRateLimit(key, maxRequests))) {
            throw this.rateLimitError(authContext);
        }
    }

    /**
     * Best effort: the password was already correct, so a Redis failure here must not stop
     * the sign-in. The counter that stays behind expires with its window.
     */
    private static async resetRateLimit(...keys: string[]): Promise<void> {
        try {
            await Promise.all(keys.map((key) => repo.deleteKey(`rl:auth:${key}`)));
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            console.warn(`[auth] could not reset the sign-in rate limit: ${reason}`);
        }
    }

    /** Waits until at least SIGN_IN_OTP_MIN_RESPONSE_MS passed since startedAt. */
    private static async padResponseTime(startedAt: number): Promise<void> {
        const remaining = C.SIGN_IN_OTP_MIN_RESPONSE_MS - (Date.now() - startedAt);
        if (remaining > 0) {
            await new Promise<void>((resolve) => setTimeout(resolve, remaining));
        }
    }

    /** Sends one of the auth code emails in the request's language. */
    private static async sendAuthCodeEmail(params: AuthCodeMailParams): Promise<void> {
        const transporter = EmailHelper.transporter();
        await transporter.sendMail(MailServices.authCodeEmail(params));
    }

    /**
     * Creates a new session for this user on THIS device and sets the cookie.
     * Only older sessions of the same device are revoked, so signing in on a phone
     * does not log the laptop out.
     *
     * rememberMe (default true): a remembered session lasts 30 days idle / 90 days max
     * and its cookie survives a browser restart. Otherwise it lasts 12 hours idle and
     * the cookie has no max-age, so the browser deletes it when it closes.
     */
    private static async issueAuthSession(
        cookies: CookieOperation[],
        userId: string,
        deviceId: string,
        rememberMe: boolean = true
    ): Promise<void> {
        await repo.revokeActiveSessionsOfDevice(userId, deviceId);

        const { rawToken } = await SessionHelper.createSession({
            userId,
            deviceId,
            isPersistent: rememberMe,
        });

        this.recordSetCookie(cookies, AUTH_TOKEN_NAME, rawToken, rememberMe ? SESSION_TTL_SECONDS : undefined);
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

    /**
     * The user's trusted device that signed this sign-in with its private key, or null.
     * A valid proof uses up its nonce, so call this once per request.
     */
    private static async findProvenDevice(
        authContext: AuthContext,
        info: ZodValidationSignIn,
        user: { id: string; email: string } | null
    ) {
        // Already validated against the allowlist in the context ("" when not trusted)
        const loginOrigin = authContext.browserOrigin;
        if (
            !info.deviceId ||
            !info.clientTimestamp ||
            !info.clientNonce ||
            !info.deviceSignature ||
            !loginOrigin
        ) {
            return null;
        }

        // The id may belong to another account of this browser (same key): then use this
        // user's own device with that key. Without one, this user never verified here.
        const userId = user?.id ?? NO_USER_ID;
        const device =
            (await repo.findTrustedDevice(info.deviceId, userId)) ??
            (await repo.findTrustedDeviceWithSameKey(info.deviceId, userId));

        if (!user || !device?.publicKey || !DeviceCryptoHelper.isValidTimestamp(info.clientTimestamp)) {
            return null;
        }

        // Must be byte-identical to the frontend signLoginProof() payload,
        // which signs the device id the browser sent.
        const isSignatureValid = await DeviceCryptoHelper.verifyEcdsaP256Signature({
            publicKeyBase64: device.publicKey,
            payload: DeviceCryptoHelper.buildLoginProofPayload({
                origin: loginOrigin,
                email: user.email,
                deviceId: info.deviceId,
                timestamp: info.clientTimestamp,
                nonce: info.clientNonce,
            }),
            signatureBase64: info.deviceSignature,
        });

        // Consume the nonce only after a valid signature; it works once.
        const isFreshProof =
            isSignatureValid && (await DeviceCryptoHelper.checkAndRecordLoginNonce(device.id, info.clientNonce));
        return isFreshProof ? device : null;
    }

    /** Best effort: the password was already correct, so a failure here must not stop the sign-in. */
    private static async upgradePasswordHash(userId: string, password: string, oldHash: string): Promise<void> {
        try {
            await repo.replacePasswordHash(userId, oldHash, await BcryptHelper.bcryptHash(password));
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            console.warn(`[auth] could not upgrade a password hash: ${reason}`);
        }
    }

    public static async signIn(
        authContext: AuthContext,
        info: ZodValidationSignIn
    ): Promise<AuthServiceResult<SignInResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const userAgent = authContext.userAgent || null;
            const deviceFingerprint = authContext.deviceFingerprint || null;

            if (!userAgent || !deviceFingerprint) {
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                    "BAD_REQUEST"
                );
            }

            // Two limits, never keyed on the client-supplied fingerprint: one per account AND address,
            // so a stranger only stops themselves, and a wider one per account for guessing spread
            // over many addresses (not counted again for an address that is already stopped).
            const normalizedEmail = normalizeEmail(info.email);
            const addressRateKey = `signin:address:${repo.hash(`${normalizedEmail}|${toRateLimitIp(authContext.ipAddress ?? "")}`)}`;
            const emailRateKey = `signin:email:${repo.hash(normalizedEmail)}`;
            const isWithinLimits =
                (await this.isWithinRateLimit(addressRateKey, C.RATE_LIMIT_MAX_REQUESTS)) &&
                (await this.isWithinRateLimit(emailRateKey, C.SIGN_IN_MAX_PER_EMAIL));

            // 1. Find active user by email (case-insensitive)
            const userInfo = await repo.findActiveUserWithCredentialsByEmail(normalizedEmail);

            // Over the limit, only the user's own trusted device may still try, up to its own limit.
            let device: Awaited<ReturnType<typeof this.findProvenDevice>> = null;
            const usedRateKeys = [addressRateKey, emailRateKey];
            if (!isWithinLimits) {
                device = await this.findProvenDevice(authContext, info, userInfo);
                if (!device) throw this.rateLimitError(authContext);

                const deviceRateKey = `signin:device:${device.id}`;
                usedRateKeys.push(deviceRateKey);
                await this.enforceRateLimit(deviceRateKey, C.RATE_LIMIT_MAX_REQUESTS, authContext);
            }

            // 2. Verify password. Always run bcrypt (dummy hash if no account) so response time
            //    does not reveal whether the email exists.
            const passwordHash = userInfo?.userCredentials?.password || (await getDummyHash());
            const isMatch = await BcryptHelper.bcryptCompare(info.password, passwordHash);

            if (!userInfo || !isMatch) {
                await BcryptHelper.padFailedCompare(info.password, passwordHash);
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "invalidCredentials"),
                    "UNAUTHORIZED"
                );
            }

            await this.resetRateLimit(...usedRateKeys);
            if (BcryptHelper.needsRehash(passwordHash)) {
                await this.upgradePasswordHash(userInfo.id, info.password, passwordHash);
            }

            // 3. Trusted device with proof-of-possession (private key signature).
            //    The fingerprint is NOT required to match here: the signature is the proof.
            device ??= await this.findProvenDevice(authContext, info, userInfo);
            if (device) {
                // Keep the stored fingerprint fresh so drift never matters.
                await repo.touchTrustedDevice(device.id, {
                    deviceFingerprint,
                    userAgent,
                    ipAddress: authContext.ipAddress,
                    deviceName: info.deviceName,
                });

                await this.issueAuthSession(cookies, userInfo.id, device.id, info.rememberMe);

                return {
                    response: HandlerSuccess.success(
                        getAuthSuccessMessage(authContext.locale, "signIn"),
                        { deviceId: device.id }
                    ),
                    cookies,
                };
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
                await this.sendAuthCodeEmail({
                    kind: "deviceVerification",
                    to: userInfo.email,
                    code: plainOtp,
                    ttlSeconds: C.OTP_TTL_SECONDS,
                    locale: authContext.locale,
                });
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
                // The WebSocket ticket only authenticated the handshake: end the live sockets too.
                closeDeviceSockets(authContext.deviceId);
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

            await this.issueAuthSession(cookies, result.user.id, result.device.id, input.rememberMe);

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
                await this.sendAuthCodeEmail({
                    kind: "deviceVerification",
                    to: challenge.user.email,
                    code: plainOtp,
                    ttlSeconds: C.OTP_TTL_SECONDS,
                    locale: authContext.locale,
                });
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
            closeDeviceSockets(device.id, "Device revoked");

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
        signInToken: string;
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
            repo.setSignInSession(params.signInToken, session),
            repo.setSignInOtp(params.userId, params.deviceFingerprint, record),
            repo.deleteSignInOtpAttempts(params.userId, params.deviceFingerprint),
        ]);

        if (params.isDecoy) return;

        try {
            await this.sendAuthCodeEmail({
                kind: "signInCode",
                to: params.email,
                code: otpCode,
                ttlSeconds: C.SIGN_IN_OTP_TTL_SECONDS,
                locale: params.locale,
            });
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
            const signInToken = crypto.randomBytes(32).toString("hex");

            await this.dispatchSignInOtp({
                signInToken,
                userId: user?.id ?? `decoy:${emailHash}`,
                email: user?.email ?? normalizedEmail,
                deviceFingerprint,
                userAgent,
                locale: authContext.locale,
                isDecoy: !user,
            });

            this.recordSetCookie(cookies, SIGNIN_OTP_TOKEN_NAME, signInToken, C.SIGN_IN_OTP_TTL_SECONDS);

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
                await this.sendAuthCodeEmail({
                    kind: "signInCode",
                    to: realUser.email,
                    code: otpCode,
                    ttlSeconds: C.SIGN_IN_OTP_TTL_SECONDS,
                    locale: authContext.locale,
                });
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
            await this.issueAuthSession(cookies, userInfo.id, device.id, info.rememberMe);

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

    // -----------------------------------------------------------------------
    // Reset password (email code)
    // -----------------------------------------------------------------------

    /** Device info is required so the reset session is bound to this browser. */
    private static requirePasswordResetDevice(authContext: AuthContext) {
        const userAgent = authContext.userAgent || null;
        const deviceFingerprint = authContext.deviceFingerprint || null;
        if (!userAgent || !deviceFingerprint) {
            throw new AuthError(
                getAuthErrorMessage(authContext.locale, "deviceInfoRequired"),
                "BAD_REQUEST"
            );
        }
        return { userAgent, deviceFingerprint };
    }

    /** Reads the reset session from the cookie and checks it belongs to this device. */
    private static async getPasswordResetSessionFromCookie(
        authContext: AuthContext,
        deviceFingerprint: string
    ): Promise<{ token: string; session: PasswordResetSession }> {
        const token = authContext.getCookie(RESET_TOKEN_NAME) || "";
        const session = token ? await repo.getPasswordResetSession(token) : null;

        if (!token || !session) {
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

        return { token, session };
    }

    /**
     * Stores a fresh code (old code dies), resets the attempt counter and sends the email.
     * For an unknown email (isDecoy) everything is stored the same way, only no email is sent.
     */
    private static async issuePasswordResetOtp(
        token: string,
        session: PasswordResetSession,
        locale?: Locale
    ): Promise<void> {
        const otpCode = OtpHelper.generateSecureOtp();
        const otpHash = await BcryptHelper.bcryptHash(otpCode);
        const record: PasswordResetOtpRecord = { otpHash, lastSentAt: Date.now() };

        await Promise.all([
            repo.setPasswordResetSession(token, session),
            repo.setPasswordResetOtp(session.userId, record),
            repo.deletePasswordResetAttempts(session.userId),
        ]);

        if (session.isDecoy) return;

        try {
            await this.sendAuthCodeEmail({
                kind: "passwordReset",
                to: session.email,
                code: otpCode,
                ttlSeconds: C.PASSWORD_RESET_TTL_SECONDS,
                locale,
            });
        } catch (error) {
            // Never tell the caller: a mail failure must not look different from success.
            console.error("[auth] failed to send password reset email", error);
        }
    }

    public static async sendResetPasswordOTP(
        authContext: AuthContext,
        input: ZodValidationSendOTPToEmail
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const startedAt = Date.now();
            const { deviceFingerprint } = this.requirePasswordResetDevice(authContext);

            const normalizedEmail = normalizeEmail(input.email);
            const emailHash = repo.hash(normalizedEmail);

            await this.enforceRateLimit(`pwd_reset_send:${emailHash}`, 5, authContext);

            const user = await repo.findActiveUserByEmail(normalizedEmail);

            // Always store a session and hand out a cookie, so unknown emails look the same.
            const token = crypto.randomBytes(32).toString("hex");
            const session: PasswordResetSession = {
                userId: user?.id ?? `decoy:${emailHash}`,
                email: user?.email ?? normalizedEmail,
                deviceFingerprint,
                isDecoy: !user,
            };

            await this.issuePasswordResetOtp(token, session, authContext.locale);

            this.recordSetCookie(cookies, RESET_TOKEN_NAME, token, C.PASSWORD_RESET_TTL_SECONDS);

            await this.padResponseTime(startedAt);

            return {
                response: HandlerSuccess.success(
                    getAuthSuccessMessage(authContext.locale, "passwordResetCodeSent"),
                    { cooldownSeconds: C.PASSWORD_RESET_RESEND_COOLDOWN_SECONDS }
                ),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async resendResetPasswordOTP(
        authContext: AuthContext
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const startedAt = Date.now();
            const { deviceFingerprint } = this.requirePasswordResetDevice(authContext);
            const { token, session } = await this.getPasswordResetSessionFromCookie(
                authContext,
                deviceFingerprint
            );

            // Overall cap on resends, so repeated resending cannot give unlimited guesses.
            await this.enforceRateLimit(`pwd_reset_resend:${session.userId}`, 6, authContext);

            const existingOtp = await repo.getPasswordResetOtp(session.userId);
            if (existingOtp?.lastSentAt) {
                const elapsedSeconds = Math.floor((Date.now() - existingOtp.lastSentAt) / 1000);
                if (elapsedSeconds < C.PASSWORD_RESET_RESEND_COOLDOWN_SECONDS) {
                    throw new AuthError(
                        getAuthErrorMessage(authContext.locale, "codeResendWait", {
                            seconds: C.PASSWORD_RESET_RESEND_COOLDOWN_SECONDS - elapsedSeconds,
                        }),
                        "TOO_MANY_REQUESTS"
                    );
                }
            }

            let email = session.email;
            if (!session.isDecoy) {
                const realUser = await repo.findActiveUserByIdAndEmail(session.userId, session.email);
                if (!realUser) {
                    throw new AuthError(
                        getAuthErrorMessage(authContext.locale, "sessionExpired"),
                        "UNAUTHORIZED"
                    );
                }
                email = realUser.email;
            }

            await this.issuePasswordResetOtp(token, { ...session, email }, authContext.locale);

            this.recordSetCookie(cookies, RESET_TOKEN_NAME, token, C.PASSWORD_RESET_TTL_SECONDS);

            await this.padResponseTime(startedAt);

            return {
                response: HandlerSuccess.success(
                    getAuthSuccessMessage(authContext.locale, "passwordResetCodeResent"),
                    { cooldownSeconds: C.PASSWORD_RESET_RESEND_COOLDOWN_SECONDS }
                ),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async resetPassword(
        authContext: AuthContext,
        input: ZodValidationServerResetPassword
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const { deviceFingerprint } = this.requirePasswordResetDevice(authContext);
            const { token, session } = await this.getPasswordResetSessionFromCookie(
                authContext,
                deviceFingerprint
            );

            const invalidCode = () =>
                new AuthError(
                    getAuthErrorMessage(authContext.locale, "resetCodeInvalid"),
                    "UNAUTHORIZED"
                );

            const storedOtp = await repo.getPasswordResetOtp(session.userId);
            if (!storedOtp) {
                throw invalidCode();
            }

            // Atomic attempt counter (INCR + EXPIRE NX in one pipeline).
            const attempts = await repo.incrementPasswordResetAttempts(session.userId);
            if (attempts > C.PASSWORD_RESET_MAX_ATTEMPTS) {
                await repo.deletePasswordResetOtp(session.userId);
                throw new AuthError(
                    getAuthErrorMessage(authContext.locale, "otpMaxAttempts"),
                    "TOO_MANY_REQUESTS"
                );
            }

            const isMatch = await BcryptHelper.bcryptCompare(String(input.code), storedOtp.otpHash);
            if (!isMatch || session.isDecoy) {
                if (attempts >= C.PASSWORD_RESET_MAX_ATTEMPTS) {
                    await repo.deletePasswordResetOtp(session.userId);
                }
                throw invalidCode();
            }

            // Consume the code. Only the ONE request that deleted it may continue.
            const consumed = await repo.deletePasswordResetOtp(session.userId);
            if (consumed !== 1) {
                throw invalidCode();
            }

            const user = await repo.findActiveUserByIdAndEmail(session.userId, session.email);
            if (!user) {
                throw invalidCode();
            }

            const passwordHash = await BcryptHelper.bcryptHash(input.password);
            await repo.updatePasswordAndRevokeSessions(user.id, passwordHash);
            closeUserSockets(user.id, "Password changed");

            await Promise.all([
                repo.deletePasswordResetAttempts(session.userId),
                repo.deletePasswordResetSession(token),
                // The new password is saved: a failed mail never fails the reset.
                this.sendAuthNoticeEmail({ kind: "passwordChanged", to: session.email, locale: authContext.locale }),
            ]);
            this.recordClearCookie(cookies, RESET_TOKEN_NAME);
            // Every session was revoked, including any on this browser.
            this.recordClearCookie(cookies, AUTH_TOKEN_NAME);

            return {
                response: HandlerSuccess.success(
                    getAuthSuccessMessage(authContext.locale, "passwordReset")
                ),
                cookies,
                clearUserInfo: true,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Change password (signed in)
    // -----------------------------------------------------------------------

    /**
     * Needs the current password, so an unlocked phone is not enough to take over the account.
     * Every other device is signed out; this one keeps its session.
     */
    public static async changePassword(
        authContext: AuthContext,
        input: ZodValidationChangePassword
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        try {
            const { userId, deviceId } = authContext;
            if (!userId || !deviceId) {
                throw new AuthError(getAuthErrorMessage(authContext.locale, "authRequired"), "UNAUTHORIZED");
            }

            // Not UNAUTHORIZED: the web app would take that for a session that has ended.
            const wrongPassword = () => {
                const message = getAuthErrorMessage(authContext.locale, "currentPasswordWrong");
                return new AuthError(message, "BAD_REQUEST", undefined, { currentPassword: message });
            };

            // Counted BEFORE the password is compared, so parallel tries cannot pass the limit together.
            const rateKey = `change_password:${userId}`;
            await this.enforceRateLimit(rateKey, C.CHANGE_PASSWORD_MAX_ATTEMPTS, authContext);

            const user = await repo.findActiveUserWithCredentialsById(userId);
            const oldHash = user?.userCredentials?.password;
            if (!user || !oldHash || !(await BcryptHelper.bcryptCompare(input.currentPassword, oldHash))) {
                throw wrongPassword();
            }

            const newHash = await BcryptHelper.bcryptHash(input.password);
            const isChanged = await repo.changePasswordAndRevokeOtherSessions({
                userId,
                oldHash,
                newHash,
                keepDeviceId: deviceId,
            });
            if (!isChanged) {
                throw wrongPassword();
            }
            closeOtherDeviceSockets(userId, deviceId, "Password changed");

            // The change is saved: neither of these can fail it.
            await this.resetRateLimit(rateKey);
            await this.sendAuthNoticeEmail({ kind: "passwordChanged", to: user.email, locale: authContext.locale });

            return {
                response: HandlerSuccess.success(getAuthSuccessMessage(authContext.locale, "passwordChanged")),
                cookies: [],
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    // -----------------------------------------------------------------------
    // Self-registration (email code)
    //
    // 1. register: an email or phone that is already registered is refused (CONFLICT with
    //    fieldErrors) before any code exists. Otherwise the details wait in Redis (password
    //    already hashed) and a code is emailed. Nothing is written to the database yet.
    // 2. verifyRegister: the right code creates the account (role is ALWAYS USER), trusts this
    //    device and signs the user in ("Remember me" from the details step decides the session).
    //    Email and phone are checked again here, and the unique constraints catch a race.
    // -----------------------------------------------------------------------

    /** Whether visitors may register themselves (PUBLIC_REGISTRATION). */
    public static registrationStatus(): { open: boolean } {
        return { open: isPublicRegistrationOpen() };
    }

    private static registerError(
        authContext: AuthContext,
        key: AuthRegisterMessageKey,
        code: ConstructorParameters<typeof AuthError>[1]
    ): AuthError {
        return new AuthError(getAuthRegisterMessage(authContext.locale, key), code);
    }

    /**
     * CONFLICT for an email and/or phone that is already registered, with one message per
     * taken field (`fieldErrors`), so the form shows each under its input.
     */
    private static registeredFieldsError(
        authContext: AuthContext,
        taken: { email: boolean; phone: boolean },
        message: string = getAuthRegisterMessage(authContext.locale, "detailsRegistered")
    ): AuthError {
        const fieldErrors: AuthFieldErrors = {};
        if (taken.email) fieldErrors.email = getAuthRegisterMessage(authContext.locale, "emailRegistered");
        if (taken.phone) fieldErrors.phone = getAuthRegisterMessage(authContext.locale, "phoneRegistered");
        return new AuthError(message, "CONFLICT", undefined, fieldErrors);
    }

    private static requireRegistrationOpen(authContext: AuthContext): void {
        if (!isPublicRegistrationOpen()) {
            throw this.registerError(authContext, "registrationClosed", "FORBIDDEN");
        }
    }

    /** Reads the pending registration from the cookie and checks it belongs to this device. */
    private static async getRegisterSessionFromCookie(
        authContext: AuthContext,
        deviceFingerprint: string
    ): Promise<{ token: string; session: RegisterSession }> {
        const token = authContext.getCookie(REGISTER_TOKEN_NAME) || "";
        const session = token ? await repo.getRegisterSession(token) : null;

        if (!token || !session) {
            throw new AuthError(getAuthErrorMessage(authContext.locale, "sessionExpired"), "UNAUTHORIZED");
        }
        if (session.deviceFingerprint !== deviceFingerprint) {
            throw new AuthError(getAuthErrorMessage(authContext.locale, "deviceMismatchDetected"), "UNAUTHORIZED");
        }
        return { token, session };
    }

    /** Ends a pending registration (session, code attempts and cookie). */
    private static async endRegisterSession(
        token: string,
        session: RegisterSession,
        cookies: CookieOperation[]
    ): Promise<void> {
        try {
            await Promise.all([
                repo.deleteRegisterSession(token),
                repo.deleteRegisterOtp(session.emailHash),
                repo.deleteRegisterAttempts(session.emailHash),
            ]);
        } finally {
            this.recordClearCookie(cookies, REGISTER_TOKEN_NAME);
        }
    }

    /**
     * Stores the session and a fresh code (old code dies), resets the attempt counter and
     * emails the code. A decoy gets everything stored the same way, but no code email.
     */
    private static async issueRegisterOtp(token: string, session: RegisterSession, locale?: Locale): Promise<void> {
        const otpCode = OtpHelper.generateSecureOtp();
        const otpHash = await BcryptHelper.bcryptHash(otpCode);
        const record: RegisterOtpRecord = { otpHash, lastSentAt: Date.now() };

        await Promise.all([
            repo.setRegisterSession(token, session),
            repo.setRegisterOtp(session.emailHash, record),
            repo.deleteRegisterAttempts(session.emailHash),
        ]);

        if (session.isDecoy) return;

        try {
            await this.sendAuthCodeEmail({
                kind: "registerCode",
                to: session.email,
                code: otpCode,
                ttlSeconds: C.REGISTER_TTL_SECONDS,
                locale,
            });
        } catch (error) {
            // Never tell the caller: a mail failure must not look different from success.
            console.error("[auth] failed to send registration code email", error);
        }
    }

    private static async sendAuthNoticeEmail(params: AuthNoticeMailParams): Promise<void> {
        try {
            const transporter = EmailHelper.transporter();
            await transporter.sendMail(MailServices.authNoticeEmail(params));
        } catch (error) {
            console.error("[auth] failed to send auth notice email", error);
        }
    }

    public static async register(
        authContext: AuthContext,
        input: ZodValidationRegister
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const startedAt = Date.now();
            this.requireRegistrationOpen(authContext);
            // Same device check as reset password: the pending registration is bound to this browser.
            const { deviceFingerprint } = this.requirePasswordResetDevice(authContext);

            const email = normalizeEmail(input.email);
            const emailHash = repo.hash(email);

            await this.enforceRateLimit(
                `register_ip:${repo.hash(toRateLimitIp(authContext.ipAddress || "unknown"))}`,
                C.REGISTER_MAX_PER_IP,
                authContext
            );
            await this.enforceRateLimit(`register_send:${emailHash}`, 5, authContext);
            // The phone is checked below too, so limit how often one number can be tried.
            await this.enforceRateLimit(
                `register_phone:${repo.hash(input.phone)}`,
                C.REGISTER_MAX_PER_PHONE,
                authContext
            );

            // Duplicate check BEFORE anything is hashed, stored, generated or emailed.
            // Email: trimmed + lower-cased here, compared case-insensitively.
            // Phone: already normalized to +85620XXXXXXXX by the shared schema (same as stored).
            const taken = await repo.findTakenUserFields(email, input.phone);
            if (taken.email || taken.phone) {
                throw this.registeredFieldsError(authContext, taken);
            }

            const passwordHash = await BcryptHelper.bcryptHash(input.password);

            const session: RegisterSession = {
                emailHash,
                email,
                firstName: input.firstName.trim(),
                lastName: input.lastName.trim(),
                phone: input.phone,
                passwordHash,
                deviceFingerprint,
            };

            const token = crypto.randomBytes(32).toString("hex");
            await this.issueRegisterOtp(token, session, authContext.locale);

            this.recordSetCookie(cookies, REGISTER_TOKEN_NAME, token, C.REGISTER_TTL_SECONDS);
            await this.padResponseTime(startedAt);

            return {
                response: HandlerSuccess.success(getAuthRegisterMessage(authContext.locale, "codeSent"), {
                    cooldownSeconds: C.REGISTER_RESEND_COOLDOWN_SECONDS,
                }),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async resendRegisterCode(authContext: AuthContext): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            const startedAt = Date.now();
            this.requireRegistrationOpen(authContext);
            const { deviceFingerprint } = this.requirePasswordResetDevice(authContext);
            const { token, session } = await this.getRegisterSessionFromCookie(authContext, deviceFingerprint);

            // Overall cap on resends, so repeated resending cannot give unlimited guesses.
            await this.enforceRateLimit(`register_resend:${session.emailHash}`, 6, authContext);

            const existingOtp = await repo.getRegisterOtp(session.emailHash);
            if (existingOtp?.lastSentAt) {
                const elapsedSeconds = Math.floor((Date.now() - existingOtp.lastSentAt) / 1000);
                if (elapsedSeconds < C.REGISTER_RESEND_COOLDOWN_SECONDS) {
                    throw new AuthError(
                        getAuthErrorMessage(authContext.locale, "codeResendWait", {
                            seconds: C.REGISTER_RESEND_COOLDOWN_SECONDS - elapsedSeconds,
                        }),
                        "TOO_MANY_REQUESTS"
                    );
                }
            }

            await this.issueRegisterOtp(token, session, authContext.locale);
            this.recordSetCookie(cookies, REGISTER_TOKEN_NAME, token, C.REGISTER_TTL_SECONDS);
            await this.padResponseTime(startedAt);

            return {
                response: HandlerSuccess.success(getAuthRegisterMessage(authContext.locale, "codeResent"), {
                    cooldownSeconds: C.REGISTER_RESEND_COOLDOWN_SECONDS,
                }),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }

    public static async verifyRegister(
        authContext: AuthContext,
        input: ZodValidationVerifyRegister
    ): Promise<AuthServiceResult<ServerResponseDto>> {
        const cookies: CookieOperation[] = [];
        try {
            this.requireRegistrationOpen(authContext);
            const { userAgent, deviceFingerprint } = this.requirePasswordResetDevice(authContext);
            const { token, session } = await this.getRegisterSessionFromCookie(authContext, deviceFingerprint);

            // Check the device key first, so a bad key does not use up the code.
            if (!(await DeviceCryptoHelper.isValidSpkiPublicKey(input.publicKey))) {
                throw new AuthError(getAuthErrorMessage(authContext.locale, "deviceInfoRequired"), "BAD_REQUEST");
            }

            const invalidCode = () => this.registerError(authContext, "codeInvalid", "UNAUTHORIZED");

            const storedOtp = await repo.getRegisterOtp(session.emailHash);
            if (!storedOtp) throw invalidCode();

            // Atomic attempt counter (INCR + EXPIRE NX in one pipeline).
            const attempts = await repo.incrementRegisterAttempts(session.emailHash);
            if (attempts > C.REGISTER_MAX_ATTEMPTS) {
                await repo.deleteRegisterOtp(session.emailHash);
                throw new AuthError(getAuthErrorMessage(authContext.locale, "otpMaxAttempts"), "TOO_MANY_REQUESTS");
            }

            const isMatch = await BcryptHelper.bcryptCompare(String(input.code), storedOtp.otpHash);
            if (!isMatch || session.isDecoy) {
                if (attempts >= C.REGISTER_MAX_ATTEMPTS) {
                    await repo.deleteRegisterOtp(session.emailHash);
                }
                throw invalidCode();
            }

            // Consume the code. Only the ONE request that deleted it may continue.
            if ((await repo.deleteRegisterOtp(session.emailHash)) !== 1) {
                throw invalidCode();
            }

            // Checked again: another registration may have used the email / phone since the code was sent.
            const taken = await repo.findTakenUserFields(session.email, session.phone);
            if (taken.email || taken.phone) {
                await this.endRegisterSession(token, session, cookies);
                throw this.registeredFieldsError(
                    authContext,
                    taken,
                    getAuthRegisterMessage(authContext.locale, taken.email ? "emailTaken" : "phoneTaken")
                );
            }

            let user: { id: string };
            try {
                user = await repo.createSelfRegisteredUser(
                    {
                        firstName: session.firstName,
                        lastName: session.lastName,
                        email: session.email,
                        phone: session.phone,
                        passwordHash: session.passwordHash,
                    },
                    {
                        description: getAuthRegisterMessage(authContext.locale, "auditRegistered"),
                        ipAddress: authContext.ipAddress ?? null,
                        userAgent,
                    }
                );
            } catch (error) {
                // Same email / phone saved by another request between the check and the insert
                if ((error as { code?: string })?.code === "P2002") {
                    await this.endRegisterSession(token, session, cookies);
                    const target = String((error as { meta?: { target?: unknown } }).meta?.target ?? "");
                    const isPhone = target.includes("phone");
                    throw this.registeredFieldsError(
                        authContext,
                        { email: !isPhone, phone: isPhone },
                        getAuthRegisterMessage(authContext.locale, isPhone ? "phoneTaken" : "emailTaken")
                    );
                }
                throw error;
            }

            await this.endRegisterSession(token, session, cookies);

            // Trust this device and sign the new user in, like the email-code sign-in.
            const device = await repo.registerTrustedDevice({
                userId: user.id,
                deviceFingerprint,
                deviceName: input.deviceName,
                userAgent,
                ipAddress: authContext.ipAddress,
                publicKey: input.publicKey,
                publicKeyAlgorithm: PUBLIC_KEY_ALGORITHM,
                now: new Date(),
            });
            await this.issueAuthSession(cookies, user.id, device.id, input.rememberMe);

            return {
                response: HandlerSuccess.success(getAuthRegisterMessage(authContext.locale, "registered"), {
                    deviceId: device.id,
                }),
                cookies,
            };
        } catch (error) {
            return this.rethrow(error);
        }
    }
}
