import { HTTPException } from 'hono/http-exception';
import { TRPC_ERROR_CODE_KEY, TRPCError } from '@trpc/server';
import { AppError } from './util.errors';
import { ErrorCode } from './util.variable';

// Single source of truth
/** Single source of truth */
export const ERROR_MAP: Record<
    ErrorCode,
    { httpCode: number; trpcCode: TRPC_ERROR_CODE_KEY }
> = {
    PARSE_ERROR: { httpCode: 400, trpcCode: 'PARSE_ERROR' }, //Invalid JSON / parsing error
    BAD_REQUEST: { httpCode: 400, trpcCode: 'BAD_REQUEST' }, //Client error (bad input)
    UNAUTHORIZED: { httpCode: 401, trpcCode: 'UNAUTHORIZED' }, //Missing / invalid auth
    PAYMENT_REQUIRED: { httpCode: 402, trpcCode: 'PAYMENT_REQUIRED' }, //Payment required
    FORBIDDEN: { httpCode: 403, trpcCode: 'FORBIDDEN' }, //Authenticated but not allowed
    NOT_FOUND: { httpCode: 404, trpcCode: 'NOT_FOUND' }, //Resource not found
    METHOD_NOT_SUPPORTED: { httpCode: 405, trpcCode: 'METHOD_NOT_SUPPORTED' }, //HTTP method not allowed
    TIMEOUT: { httpCode: 408, trpcCode: 'TIMEOUT' }, //Request timed out
    CONFLICT: { httpCode: 409, trpcCode: 'CONFLICT' }, //Conflict (e.g. duplicate)
    PRECONDITION_FAILED: { httpCode: 412, trpcCode: 'PRECONDITION_FAILED' }, //Precondition failed
    PAYLOAD_TOO_LARGE: { httpCode: 413, trpcCode: 'PAYLOAD_TOO_LARGE' }, //Body too large
    UNSUPPORTED_MEDIA_TYPE: { httpCode: 415, trpcCode: 'UNSUPPORTED_MEDIA_TYPE' }, //Unsupported content type
    UNPROCESSABLE_CONTENT: { httpCode: 422, trpcCode: 'UNPROCESSABLE_CONTENT' }, //Validation / semantic error (note: older versions used UNPROCESSABLE_ENTITY)
    PRECONDITION_REQUIRED: { httpCode: 428, trpcCode: 'PRECONDITION_REQUIRED' }, //Missing required precondition header
    TOO_MANY_REQUESTS: { httpCode: 429, trpcCode: 'TOO_MANY_REQUESTS' }, //Rate limit
    CLIENT_CLOSED_REQUEST: { httpCode: 499, trpcCode: 'CLIENT_CLOSED_REQUEST' }, //Client closed connection
    INTERNAL_SERVER_ERROR: { httpCode: 500, trpcCode: 'INTERNAL_SERVER_ERROR' }, //Unexpected server error
    NOT_IMPLEMENTED: { httpCode: 501, trpcCode: 'NOT_IMPLEMENTED' }, //Feature not implemented
    BAD_GATEWAY: { httpCode: 502, trpcCode: 'BAD_GATEWAY' }, //Bad upstream response
    SERVICE_UNAVAILABLE: { httpCode: 503, trpcCode: 'SERVICE_UNAVAILABLE' }, //Service temporarily unavailable
    GATEWAY_TIMEOUT: { httpCode: 504, trpcCode: 'GATEWAY_TIMEOUT' }, //Upstream timeout
};

// 1️⃣ Hono
export const handleHonoError = (error: unknown): never => {
    if (error instanceof AppError) {
        const status = ERROR_MAP[error.code as keyof typeof ERROR_MAP]?.httpCode ?? 500;
        throw new HTTPException(status as any, { message: error.message });
    }
    if (error instanceof HTTPException) throw error;

    throw new HTTPException(500, { message: 'Internal Server Error' });
};

// 2️⃣ tRPC
export const handleTRPCError = (error: unknown): never => {
    if (error instanceof AppError) {
        const code = ERROR_MAP[error.code as keyof typeof ERROR_MAP]?.trpcCode ?? 'INTERNAL_SERVER_ERROR';
        throw new TRPCError({ code, message: error.message });
    }
    if (error instanceof TRPCError) throw error;

    throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal Server Error',
    });
};