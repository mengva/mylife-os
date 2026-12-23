export const AUTH_TOKEN_NAME = "tok_auth";
export const RESET_TOKEN_NAME = "tok_pwd_reset";
export const SIGNIN_RESET_TOKEN_NAME = "tok_signin_reset";
export const OTP_CHALLENGE_TOKEN_NAME = "otp_challenge";
export const SIGNIN_OTP_TOKEN_NAME = "reset_tok_sign_in";
/** Pending self-registration (email code step). */
export const REGISTER_TOKEN_NAME = "tok_register";

import { TRPC_ERROR_CODE_KEY } from "@trpc/server";

export type ErrorCode = TRPC_ERROR_CODE_KEY;