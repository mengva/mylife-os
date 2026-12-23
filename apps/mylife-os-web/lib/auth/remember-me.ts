/**
 * "Remember me" chosen on /login, kept until the device-verification step on /login-otp
 * sends it with the code. sessionStorage is per tab and cleared when the tab closes.
 * A missing value means "remembered", the server's default.
 *
 * This is only a preference: not ticking it can only make the session shorter.
 */
const PENDING_REMEMBER_ME_KEY = "mylife:pending-remember-me"

export function savePendingRememberMe(rememberMe: boolean) {
  try {
    sessionStorage.setItem(PENDING_REMEMBER_ME_KEY, rememberMe ? "1" : "0")
  } catch {
    // Storage blocked (private mode): the session is remembered, as before.
  }
}

export function readPendingRememberMe(): boolean {
  try {
    return sessionStorage.getItem(PENDING_REMEMBER_ME_KEY) !== "0"
  } catch {
    return true
  }
}

export function clearPendingRememberMe() {
  try {
    sessionStorage.removeItem(PENDING_REMEMBER_ME_KEY)
  } catch {
    // Nothing to clear.
  }
}
