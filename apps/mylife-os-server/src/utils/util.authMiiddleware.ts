import type { Locale } from "../server/trpc/trpc.context.js";
import { UserRoleDto } from "../interfaces/interface.constants.js";
import { getAuthMiddlewareMessage } from "../locales/auth/locale.auth.middleware.js";
import { SessionHelper, getSlidingExpiry } from "./util.session.js";
import { DeviceCryptoHelper } from "./util.deviceCrypto.js";
import { AuthError } from "../modules/auth/core/error/auth.error.js";

export interface RequireAuthParams {
    token: string;
    deviceFingerprint?: string;
    deviceId: string;
    requestId: string;
    timestamp: string;
    signature: string;
    origin: string;
    method: string;
    pathWithQuery: string;
    bodySha256: string;
    userAgent?: string;
    locale?: Locale;
}

export interface AuthResult {
    userId: string;
    role: UserRoleDto;
    deviceId: string;
    sessionId: string;
    deviceFingerprint: string;
    /**
     * Set when this request extended a remembered session (sliding session): the new
     * max-age, in seconds, of the auth cookie. The transport (tRPC / REST) must send the
     * auth cookie again with this max-age, otherwise the browser drops it at the old
     * expiry. Never set for a session without "Remember me": its cookie has no expiry
     * (it ends with the browser), so only the server-side expiry moves.
     */
    renewedCookieMaxAge?: number;
}

export class UserAuthMiddlewareHelper {

    private static unauthorized(locale: Locale | undefined, key: Parameters<typeof getAuthMiddlewareMessage>[1]): never {
        throw new AuthError(
            getAuthMiddlewareMessage(locale, key),
            "UNAUTHORIZED"
        );
    }

    /**
     * Blocks sign-in only when the caller proves it owns an authenticated, device-bound session.
     * A bare cookie (copied/stolen) proves nothing, so it is ignored and the normal login flow continues.
     *
     * `checkAuth` lets tRPC pass its once-per-request check, so a guest procedure in a batch
     * does not use up the request id that other procedures of the same batch also verify.
     * Defaults to a direct requireAuth() call (REST: one procedure per request).
     */
    public static async preventReAuth(
        params: RequireAuthParams,
        checkAuth: () => Promise<AuthResult> = () => this.requireAuth(params)
    ): Promise<void> {
        if (!params.token) {
            return;
        }

        let isAuthenticated: boolean;
        try {
            await checkAuth();
            isAuthenticated = true;
        } catch {
            isAuthenticated = false;
        }

        if (isAuthenticated) {
            throw new AuthError(
                getAuthMiddlewareMessage(params.locale, "alreadyAuthenticated"),
                "BAD_REQUEST"
            );
        }
    }

    /**
     * The user of a session cookie, without the device signature. Weaker than requireAuth, so
     * only for what an <img> loads, together with a link that a signed request gave out.
     */
    public static async requireSessionCookie(token: string | undefined, locale?: Locale): Promise<string> {
        if (!token) return this.unauthorized(locale, "tokenMissing");
        const session = await SessionHelper.findActiveSessionByToken(token);
        const isUsable =
            session?.user?.isActive && session.user.deletedAt === null && session.device?.isTrusted && session.device.revokedAt === null;
        if (!isUsable) return this.unauthorized(locale, "invalidOrExpiredToken");
        return session.user.id;
    }

    public static async requireAuth(params: RequireAuthParams): Promise<AuthResult> {
        const {
            token,
            deviceFingerprint,
            deviceId,
            requestId,
            timestamp,
            signature,
            origin,
            method,
            pathWithQuery,
            bodySha256,
            userAgent,
            locale,
        } = params;

        if (!token) {
            throw new AuthError(
                getAuthMiddlewareMessage(locale, "tokenMissing"),
                "UNAUTHORIZED"
            );
        }

        // 1. Device-proof headers are mandatory: a cookie alone is never enough
        if (!deviceId || !requestId || !timestamp || !signature) {
            this.unauthorized(locale, "deviceNotTrusted");
        }

        // 2. Validate timestamp window before any DB/Redis work
        const timestampMs = Number(timestamp);
        if (!Number.isFinite(timestampMs) || !DeviceCryptoHelper.isValidTimestamp(timestampMs)) {
            this.unauthorized(locale, "invalidOrExpiredToken");
        }

        // 3. Lookup active UserSession by SHA-256 tokenHash
        const session = await SessionHelper.findActiveSessionByToken(token);
        if (!session) {
            this.unauthorized(locale, "invalidOrExpiredToken");
        }

        // 4. Trusted device bound to this session AND matching the claimed deviceId
        const device = session.device;
        if (
            !device ||
            device.id !== deviceId ||
            device.id !== session.deviceId ||
            !device.isTrusted ||
            device.revokedAt !== null ||
            !device.publicKey ||
            !device.deviceFingerprint
        ) {
            this.unauthorized(locale, "deviceNotTrusted");
        }

        // 5. Proof of possession: ECDSA P-256 signature over the canonical request.
        //    Done BEFORE any user-state checks so a token holder without the key learns nothing.
        const canonicalPayload = DeviceCryptoHelper.buildCanonicalPayload({
            origin: origin,
            method,
            pathWithQuery,
            timestamp,
            requestId,
            bodySha256,
            deviceId: device.id,
        });

        const isValidSignature = await DeviceCryptoHelper.verifyEcdsaP256Signature({
            publicKeyBase64: device.publicKey,
            payload: canonicalPayload,
            signatureBase64: signature,
        });

        if (!isValidSignature) {
            this.unauthorized(locale, "deviceNotTrusted");
        }

        // 6. Replay protection (only reached by validly signed requests)
        const isFreshRequest = await DeviceCryptoHelper.checkAndRecordReplay(device.id, requestId);
        if (!isFreshRequest) {
            this.unauthorized(locale, "invalidOrExpiredToken");
        }

        // 7. Validate user status
        if (!session.user || !session.user.isActive || session.user.deletedAt !== null) {
            throw new AuthError(
                getAuthMiddlewareMessage(locale, "accountGone"),
                "NOT_FOUND"
            );
        }

        // 8. Strict fingerprint match (secondary signal; the signature is the real proof)
        if (!DeviceCryptoHelper.isDeviceFingerprintMatch(device.deviceFingerprint, deviceFingerprint)) {
            this.unauthorized(locale, "deviceMismatchSession");
        }

        // 9. Update lastUsedAt and, about once a day, slide the expiry forward (non-blocking).
        //    If the write fails the expiry is unchanged, so the next request renews again.
        const now = new Date();
        const renewedExpiresAt = getSlidingExpiry(session, now);
        void SessionHelper.touchSessionAndDevice(session.id, device.id, userAgent, renewedExpiresAt ?? undefined).catch(
            (error) => {
                if (renewedExpiresAt) console.warn("[session] could not extend session", session.id, error);
            }
        );

        return {
            userId: session.user.id,
            role: session.user.role as UserRoleDto,
            deviceId: device.id,
            sessionId: session.id,
            deviceFingerprint: device.deviceFingerprint,
            ...(renewedExpiresAt && session.isPersistent && {
                renewedCookieMaxAge: Math.floor((renewedExpiresAt.getTime() - now.getTime()) / 1000),
            }),
        };
    }
}
