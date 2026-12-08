export const AUTH_TOKEN_NAME = "tok_auth";
export const RESET_TOKEN_NAME = "tok_pwd_reset";
export const SIGNIN_RESET_TOKEN_NAME = "tok_signin_reset";

import { TRPC_ERROR_CODE_KEY } from "@trpc/server";

export type ErrorCode = TRPC_ERROR_CODE_KEY;