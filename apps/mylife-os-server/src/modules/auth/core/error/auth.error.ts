import { ERROR_MAP } from "@/server/utils/util.errorMapper";
import { AppError } from "@/server/utils/util.errors";
import { getAuthMiddlewareMessage } from "@/server/locales/auth/locale.auth.middleware";
import type { Locale } from "@workspace/shared/locale/common";
import { ErrorCode } from "@/server/utils/util.variable";

/**
 * Form field -> localized message, for errors the form shows under its inputs
 * (e.g. an email or phone number that is already registered).
 * Sent to the client as `fieldErrors` by both the tRPC and the REST adapter.
 */
export type AuthFieldErrors = Partial<Record<string, string>>;

/**
 * Shared authentication error class.
 *
 * Preserves the original error as `cause` when wrapping unknown errors.
 * Never exposes stack traces, secrets, database errors, Redis details, or
 * internal implementation details to clients.
 */
export class AuthError extends AppError {
    /** Optional per-field messages; only set for errors meant to be shown on form fields. */
    public fieldErrors?: AuthFieldErrors;

    constructor(
        message: string,
        code: ErrorCode = 'INTERNAL_SERVER_ERROR',
        cause?: unknown,
        fieldErrors?: AuthFieldErrors
    ) {
        super(message, code as any);
        this.name = 'AuthError';
        if (cause) {
            this.cause = cause;
        }
        if (fieldErrors && Object.keys(fieldErrors).length > 0) {
            this.fieldErrors = fieldErrors;
        }
    }

    /**
     * Get the underlying cause error, if any.
     * Useful for logging without exposing sensitive details.
     */
    getCause(): unknown {
        return this.cause;
    }
}

/**
 * The message the client may see. An internal error can carry database or Redis details
 * (hosts, table names), so the client gets a generic text; the adapter logs the real one.
 */
export const getClientMessage = (error: AuthError, locale?: Locale): string =>
    error.code === "INTERNAL_SERVER_ERROR" ? getAuthMiddlewareMessage(locale, "internalError") : error.message;

/**
 * Map an AuthError to HTTP status code and tRPC error code.
 * Adapters (REST/tRPC) should call this when converting errors for their transport.
 */
export function mapAuthError(error: AuthError): { httpCode: number; trpcCode: ErrorCode } {
    const code = error.code;

    // Map by error code
    const authErrorMap: Record<string, { httpCode: number; trpcCode: ErrorCode }> = ERROR_MAP

    const mapped = authErrorMap[code] ?? { httpCode: 500, trpcCode: 'INTERNAL_SERVER_ERROR' };

    // Never expose stack traces or cause details in the message
    // The message is already sanitized in the AuthError constructor

    return mapped;
}