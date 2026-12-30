# Sign-in and sessions

**Status:** Compared with the code and tests on 2026-12-30. Words are explained in [README.md](README.md).
**Risk:** High, or Critical when it can sign everyone out (`AGENTS.md`, section 3).

The rules of security, the table of codes and what ends a session are in `docs/security/SECURITY-STANDARD.md`,
sections 2 and 3. **Read that first.** This file adds the steps, the rules with their tests, and what is not tested.

---

## 1. Where the code is

| Part | Place |
|---|---|
| Steps of every way to sign in | `apps/mylife-os-server/src/modules/auth/auth.services.ts` |
| Queries and Redis keys | `apps/mylife-os-server/src/modules/auth/auth.repository.ts` |
| Times and limits | `AUTH_CONSTANTS` in `apps/mylife-os-server/src/modules/auth/auth.type.ts` |
| Check of every signed-in request | `requireAuth` in `apps/mylife-os-server/src/utils/util.authMiiddleware.ts` |
| Life of a session | `apps/mylife-os-server/src/utils/util.session.ts` |
| Pages | `apps/mylife-os-web/features/auth/` |
| List of devices, removing one, changing the password | `apps/mylife-os-web/features/settings/profile/` (`settings.profile.devices`, `auth.revokeDevice`, `auth.changePassword`) |
| Key and signature in the browser | `apps/mylife-os-web/lib/device/device-crypto.ts` |

---

## 2. Who may call what

17 procedures in `app.auth`. All except `changePassword` exist as REST routes under `/api/v1/auth` too.

| Who | Procedures |
|---|---|
| Everyone | `signOut`, `registrationStatus` |
| Only someone who is not signed in | `signIn`, `verifyOtp`, `resendOtp`, `sendCodeSignInOTP`, `resendCodeSignInOTP`, `signInOTP`, `sendResetPasswordOTP`, `resendResetPasswordOTP`, `resetPassword`, `register`, `resendRegisterCode`, `verifyRegister` |
| Only someone who is signed in | `getSession`, `revokeDevice`, `changePassword` |

---

## 3. Flow

### Password

1. Count the try, for this address and for this account.
2. Compare the password. An unknown email does the same work.
3. The device proves itself with its key: signed in.
4. It cannot: a code goes out by email. The right code makes the device trusted and signs in (`/login-otp`).

### Code, registration and password reset

Email → code → the last step. Between the steps, a cookie points to an entry in Redis. It works only in the browser
that started.

### States

| Thing | States |
|---|---|
| Code | waiting → used, or too old, or too many wrong tries. A new code replaces the old one |
| Device | unknown → trusted → revoked. A revoked device needs a code again |
| Session | active → ended (sign-out, device removed, password reset or changed, admin) or too old. It never becomes active again |

---

## 4. Rules

Test files are in `apps/mylife-os-server/src/modules/auth/` unless another place is named.

### Signing in

| # | Rule | Test |
|---|---|---|
| 1 | A new device needs a code once. After sign-out, the password is enough there | `auth.lifecycle.test.ts`: "verifies a new device once, preserves trust on logout, then skips OTP"; browser: `account.spec.ts` |
| 2 | 10 tries for one account from one address, in 15 minutes | `auth.signIn.test.ts`: "stops one address after 10 wrong tries, without checking the password again" |
| 3 | 30 tries for one account from all addresses together | "stops guessing spread over many addresses after 30 tries for one account" |
| 4 | Strangers cannot lock out the owner: a trusted device may still try, 10 times | "lets a trusted device in even from an address that is stopped", "limits the tries of a trusted device too (stolen browser)" |
| 5 | An unknown email gets the same answer | "answers the same for an email without an account" |
| 6 | The proof of a device works once | "uses the login nonce once, also when the device proof was checked before the password" |
| 7 | When Redis cannot count or check, nobody gets in | "refuses the sign-in when the email limit cannot be checked", "refuses the sign-in when the login nonce cannot be recorded" |
| 8 | An older, weaker password hash is replaced after a correct password | "saves a cost-12 hash after a correct password, only if the old hash is still stored" |
| 9 | A new session ends the older ones of the **same** device only | `auth.codes.test.ts`: "a new sign-in ends the older session of the same device only" |

### Codes

| # | Rule | Test |
|---|---|---|
| 10 | Registration: 5 wrong tries, 60 seconds between codes, only in the browser that started | `auth.register.test.ts`: "locks the code after too many wrong attempts", "waits for the cooldown before resending", "refuses a pending registration from another device" |
| 11 | New device: the same limits, valid for 5 minutes, and a code works once | `auth.codes.test.ts`, the same tests for 11, 12 and 13: "is lost after 5 wrong tries, and the right one comes too late", "can be asked for again after 60 seconds, and then the old one is refused", "works only in the browser that asked for it", "works once, also when the old cookie comes back", "works for one of two requests at the same moment" |
| 12 | Code sign-in: the same limits, a code works once, and an unknown email looks the same | The tests of 11, and "gets the same answers at every step, but no mail", "looks like a known one when the mail cannot be sent", "looks like a known one when the mail of a second code cannot be sent", "is answered without waiting for the mail, also for a second code"; browser: `email-code.spec.ts`: "signs in on a new device with a code, and later there with the password alone", "a page does not show whether an email has an account" |
| 13 | Password reset: the same as 12, but valid for 10 minutes. It ends every session of the user | The tests of 12, and "a new password ends every session of the user, and of nobody else"; browser: `email-code.spec.ts`: "a forgotten password is replaced with a code, and every device is signed out" |

### Registration

| # | Rule | Test |
|---|---|---|
| 14 | Always creates a `USER`, whatever the request says | `auth.register.test.ts`: "never accepts a role from the request" |
| 15 | An email or phone that is used is refused before a code is sent | "refuses an email that is already registered, before any code is generated or sent", and the same for the phone |
| 16 | Two people with the same phone at the same time: one account | "lets only one of two concurrent registrations with the same phone create an account" |
| 17 | Closed unless it is switched on, except in development | "is closed when PUBLIC_REGISTRATION=false", "is closed by default outside development" |

### Sessions and requests

| # | Rule | Test |
|---|---|---|
| 18 | 30 days without use, 12 hours without "Remember me", 90 days at most | `apps/mylife-os-server/src/utils/util.session.test.ts`: "getSlidingExpiry", "findActiveSessionByToken" |
| 19 | A request id works once, also when Redis is slow | `util.deviceCrypto.replay.test.ts`: "accepts an id once and refuses it when it is sent again" |
| 20 | A signature by another key, or for another address, body or method, is not valid | `util.deviceAuth.test.ts`: "ECDSA P-256 Request Signature" |
| 21 | `requireAuth` **refuses** the request when 19 or 20 fail, or the device is revoked or not the right one | `util.authMiiddleware.test.ts`, with real keys: "refuses a stolen cookie: the request is signed by another key", "is refused, although its signature is right", and one for each other check |
| 22 | All calls of one batch are checked once | `trpc.procedures.test.ts`: "checks auth once per request, so every procedure of the batch passes" |
| 23 | Sign-out clears the cookie always, and ends the session only when the browser proves that it is its own | `auth.lifecycle.test.ts`: "clears an invalid cookie without revoking any session" and the next test |
| 24 | A password reset closes all live connections of the user, and tells the user by email. A mail that fails does not stop the reset | `auth.resetPassword.test.ts`; browser: `email-code.spec.ts` |
| 25 | Sign-out and removing a device close the live connections of that device | `auth.codes.test.ts`: "signing out closes the live connections of this device only", "removing another device ends its sessions, its trust and its live connections" |
| 26 | The next person in the same tab sees nothing of the one before | Browser: `session.spec.ts`: "the next person in the same tab does not see the data of the one before" |
| 27 | A page stays open when the server does not answer for a moment. Only a refusal signs out | Browser: `session.spec.ts`: "a form keeps its text while the server does not answer for a moment" |
| 28 | A user sees only their own trusted devices, without keys or fingerprints, and the one in use is marked | `profile.services.test.ts` in `modules/settings/profile`: "asks only for trusted devices of this user that were not removed, with a maximum", "sends no key, fingerprint, address or raw browser text, also when the row has them" |
| 29 | A removed device is signed out and needs a code again. The device in use cannot be removed on the page: signing out does that | Browser: `account.spec.ts`: "removing another device signs it out, and its password is no longer enough" |

### Changing the password while signed in

| # | Rule | Test |
|---|---|---|
| 30 | Needs the current password. A wrong one is `BAD_REQUEST`, never `UNAUTHORIZED`: the web app would take that for a session that has ended | `auth.changePassword.test.ts`: "needs the current password, and says so at its field in the user's language" |
| 31 | 5 tries in 15 minutes for one account. When they cannot be counted, nothing is changed | "after 5 wrong tries, also with the right password", "counts tries at the same moment one by one", "when the tries cannot be counted" |
| 32 | Signs out every other device and closes its live connections. This device stays signed in | "signs out every other device of the user, and keeps this one and other people signed in"; browser: `account.spec.ts`: "changing the password signs out the other device, keeps this one, and only the new password works" |
| 33 | The user gets an email. When it cannot be sent, the password is changed all the same | "tells the user by email, without a password in it", "is saved also when the email cannot be sent" |
| 34 | The new password differs from the current one, and follows the rules for new passwords | "for an input that breaks a rule, before a try is counted, in the user's language" |
| 35 | A password reset at the same moment wins | "when the password was reset at the same moment: the reset stays" |

### Language and theme after signing in

| # | Rule | Test |
|---|---|---|
| 36 | A browser where this user was not the last one to sign in takes the language and theme saved in the account, if any were saved | `apps/mylife-os-web/lib/auth/saved-appearance.test.ts`; browser: `settings.spec.ts`: "a new device uses the saved language and theme from the first page" |
| 37 | The same user again: nothing changes, because the menus at the top do not save to the account | Browser: `settings.spec.ts`: "signing in again keeps what was chosen at the top, until somebody else used the browser" |
| 38 | When they cannot be loaded, signing in goes on. This browser does not try again until 36 is true again | Browser: `settings.spec.ts`: "signing in works when the saved language and theme cannot be loaded" |

`useStartSession` decides it by the device id: each account has its own, and the browser keeps the last one.

---

## 5. Validation and errors

- Fields: `packages/shared/schema/auth/`. New passwords have 12 characters or more; sign-in still accepts older ones
  (`auth.validation.test.ts`).
- Wrong email and wrong password give the same message.
- The reason of an unexpected error is only in the log (`app.security.test.ts`: "server errors").
- `UNAUTHORIZED` and `NOT_FOUND` from `getSession` mean "signed out" for the web app
  (`apps/mylife-os-web/lib/auth/session-state.ts`). Any other error keeps the page open. Keep these codes.

---

## 6. Data and other modules

| Uses | For |
|---|---|
| Tables `user`, `userCredentials`, `UserDevice`, `UserSession`, `DeviceVerification` | Accounts, devices, sessions, codes for a new device |
| Redis | All other codes, limits, used request ids. **Without Redis nobody can sign in** |
| Email | Every code, and the notice that the password was changed or reset |
| Activity history (settings) | A registration is written there |
| Preferences (settings) | The web app reads the saved language and theme (rule 36) |

Admin and chat also end or use sessions: `docs/architecture/DEPENDENCY-MAP.md`.

---

## 7. Not tested, problems and open questions

| What | Kind |
|---|---|
| The time that hides whether an email exists | Missing test |
| A stolen device: removing it is not enough when the thief knows the password and can read the email. The list of devices says to change the password too | Known limit |
| Code sign-in and password reset answer before the email is sent. When the server stops at that moment, the email is lost and the person asks again after 60 seconds | Known limit |
