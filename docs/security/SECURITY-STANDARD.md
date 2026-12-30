# Security standard

**Status:** Mandatory, except where a line says Planned or Known Issue. Compared with the code on 2026-12-29.
**Applies to:** every change in `apps/mylife-os-server`, `apps/mylife-os-web` and `packages/shared` that touches
sign-in, sessions, permissions, a user's data, files, secrets or headers.

How a feature is built is in `docs/architecture/BACKEND-ARCHITECTURE.md`. Queries are in `docs/architecture/DATABASE-STANDARD.md`.
Environment variables and proxies are in `docs/operations/DOCKER.md`.

Do not change anything described in sections 2, 3, 5 and 7 without approval. A small change there can sign
every user out, or let someone in.

---

## 1. Rules for every change

1. The server decides. A hidden button or a redirect in the web app is not protection.
2. Take the user from the session (`ctx`), never from the input.
3. Limit every query on a user's data to that user. Someone else's data is answered with `NOT_FOUND`.
4. Check every input on the server with the shared schema, even when the web app has checked it.
5. When a check cannot be done, refuse. Do not let the request through.
6. An answer or a log never contains a password, a code, a token, a signature or a secret.
7. Do not write your own cryptography, tokens or sessions. Use the helpers named in this document.
8. Do not weaken a limit, a header or a check to make a test or a page work.

---

## 2. Sign-in

| Way | Steps |
|---|---|
| Password, known device | Email, password and a signature by the device's key |
| Password, new or revoked device | The same, then a code by email. The device is trusted after the code |
| Code only | A code by email, then the device is trusted |
| Registration | Details, then a code by email. The account is written after the code, always with the role `USER` |
| Password reset | A code by email, then the new password. **Every session of the user ends** |

Registration is closed unless `PUBLIC_REGISTRATION` is `true`; when it is not set, it is open only in development.

**Passwords.** New passwords have 12 characters or more, and at most 72 bytes (bcrypt ignores the rest).
Hash and compare only with `BcryptHelper` (cost 12). Sign-in still accepts older, shorter passwords.

**Codes** come from `OtpHelper` (6 digits) and are stored only as a hash.

| Code | Valid for | Wrong tries |
|---|---|---|
| New device, code sign-in | 5 minutes | 5 |
| Registration, password reset | 10 minutes | 5 |

A code works once, and a new one can be asked for after 60 seconds.

**Do not show whether an account exists.** Sign-in and password reset answer an unknown email like a known one:
the same message, the same work (a dummy hash) and a decoy session. Keep this when you change them.
Registration is the exception: it says that an email or phone number is already used.

Multi-factor sign-in is **not built**, by decision. Do not add it without a request.

---

## 3. Sessions and signed requests

### The session

`apps/mylife-os-server/src/utils/util.session.ts`. A session is a random token, not a JWT.

- The browser gets the token in the cookie `tok_auth`: `httpOnly`, `secure` in production, `sameSite` `strict` in
  production and `lax` in development. JavaScript cannot read it, and it must stay that way.
- The database keeps only its SHA-256 hash.
- With "Remember me" it ends after 30 days without use; without it after 12 hours, or when the browser closes.
  It never lasts longer than 90 days.

### The signature

A stolen cookie alone is not enough: every signed-in request is also signed by a key of the device.

- The browser makes an ECDSA P-256 key pair that cannot be exported, and keeps it in IndexedDB
  (`apps/mylife-os-web/lib/device/device-crypto.ts`).
- The signature covers the API origin, method, path with query, time, request id, hash of the body and device id.
- The server accepts a time within 60 seconds, and each request id once (`DeviceCryptoHelper`).
- `UserAuthMiddlewareHelper.requireAuth` does all checks. The text that is signed is built in two places, the web
  app and the server: change both together or nobody can sign in.
- Without a valid `API_ORIGIN`, every signed request is refused.

The fingerprint header is only an extra sign, not a proof. Never use it alone to decide anything.

### What ends a session

| Event | Ends |
|---|---|
| Sign out | This session |
| Remove a device | Its sessions and its trust |
| Password reset | All sessions of the user |
| Password changed while signed in | All sessions of the user, except those of this device |
| Admin deactivates a user, or ends their sessions | All sessions of the user |

Each of these also closes the live WebSockets (`closeDeviceSockets`, `closeOtherDeviceSockets`, `closeUserSockets`). A new way to end a
session must do the same.

---

## 4. Permissions

### Procedures

| Use | For |
|---|---|
| `protectedProcedure` | Everything a signed-in user does with their own data. **The default** |
| `permissionProcedure("...")` | Managing the system |
| `guestProcedure` | Sign-in, registration and password reset |
| `publicProcedure` | Only `signOut` and `registrationStatus`. A new one needs approval |

### Roles

`ROLE_PERMISSIONS` in `packages/shared/schema/auth/auth.constants.ts` is the only list.

| Role | May |
|---|---|
| `USER` | Use their own data |
| `ADMIN` | Also see and create users, switch them on and off, and end their sessions |
| `SUPER_ADMIN` | Also change roles, and holds every other permission |

- Check a permission, never the name of a role.
- A role gives no access to private data. An admin cannot read a user's journal, finance or chats.
- A person manages only users with a lower role, and never themselves
  (`modules/admin/users/users.policy.ts` in the server).
- The role is read from the database for every request, so a change works at once.
- What an admin does to another user is written to the activity history in the same transaction.

### Ownership

- Put `userId` in the `where` of the query itself. Do not read a row first and compare afterwards.
- Check also every id inside the input: the category, folder, account or file must belong to the same user.
- Data that friends share (chat) is checked by membership, on every read and write.
- Only accepted friends are told that a user is online or has read a message, in answers and in live events. Everyone
  else is told "offline" and gets no read time (`toChatUserDto` in `modules/chat/chat.utils.ts` in the server). In a group,
  every member is told what was read.

### Pages

`PROTECTED_ROUTE_PREFIXES` in `apps/mylife-os-web/config/constants.ts` must list every folder in `(protected)`.
The redirect to `/login` only looks for the cookie; it does not check it. The server does the real check.

---

## 5. Limits

| What | Limit |
|---|---|
| Sign-in, registration, reset, codes | 15 calls in 15 minutes for one address, then blocked for 5 minutes |
| Password tries for one account | 10 in 15 minutes from one address, 30 from all addresses. A trusted device gets 10 more |
| Other API calls | 100 a minute for one address |
| `/media` | 300 a minute for one address |
| Calls in one tRPC batch | 10. Each sign-in call in it counts |
| Body | 1 MB under `/api`, 50 MB elsewhere |
| WebSocket | 10 for one user, 20 messages a second, 64K characters |

- Counters are in Redis. When Redis does not answer, each server counts in its own memory.
- A new sign-in or code procedure must be added to `AUTH_LIMITED_PROCEDURES`
  (`apps/mylife-os-server/src/middleware/middleware.http.rateLimit.ts`), or it gets only the normal limit.
- Never read `X-Forwarded-For` yourself. The address comes from the rate limiter, by the rules of `TRUST_PROXY`,
  `WEB_TRUST_PROXY` and `WEB_PROXY_SECRET`. A wrong value lets people avoid the limits: `docs/operations/DOCKER.md`.

---

## 6. Input and output

### Input

- Validate with a shared Zod schema: `docs/development/SHARED-SCHEMA-LOCALE.md`.
- Give every text a maximum (`.max`), every list a maximum with `zodLimitedList`, and every page of results a limit.
- Text from users is plain text. `zodSanitizeInput` refuses HTML and links; `zodForbidHtml` refuses only HTML.
- A field for a link accepts only `http://` and `https://`. Anything else, such as `javascript:`, could run code.

### In the page

- React escapes text. Do not use `dangerouslySetInnerHTML`. It exists in two places, the palette script in
  `apps/mylife-os-web/app/layout.tsx` and `apps/mylife-os-web/lib/seo/json-ld.tsx`, and neither shows text of users.
- HTML read from a Word file is only turned into text, never shown.
- A link to another site has `target="_blank"` and `rel="noopener noreferrer"`.
- `localStorage` and `sessionStorage` hold only harmless choices, such as the palette. No token, no private data.

### Database

Use Prisma queries. Raw SQL is only in `check-database-rules.ts`; never join input into SQL.

### Errors and logs

- Expected errors have a message in four languages. For others the user sees a general message in production, and the
  details go to the server log.
- The access log has the path without the query, because links to private files carry a signature there.
- Do not log an input, a header, a cookie or an email address.

---

## 7. Files

Uploads go from the browser directly to Cloudinary, with a signature the server makes for one file.

1. `MediaServices` creates the upload, with the kind, size and owner.
2. The browser sends the file.
3. `verifyUpload` asks Cloudinary what really arrived: owner, kind, format and size. A wrong file is deleted.

Never trust the name, type or size that the browser reports, and never save a link that the browser sends.
Save the id of the file.

### Private and public

`MEDIA_PURPOSE_RULES` in `apps/mylife-os-server/src/modules/media/media.utils.ts` decides for each kind.

| Private | Anyone who has the link can open it |
|---|---|
| Contact photos, receipts, chat and gallery photos and videos | Profile photos, song covers, song audio |

A new kind of file is private, unless there is a reason that I approved.

### Reading a private file

An `<img>` cannot sign a request, so `/media` needs **both**:

- the session cookie, and
- a link made by `createPrivateLinks` for this user and this file. It works for one to two hours.

Rules:

- Make links only in an answer to a signed request, after checking that the user may see the file.
- A new kind of link gets its own `purpose` text, so that one link never fits another kind.
- After sign-in, every refusal is 404, so it does not show whether the file exists.
- Answers use `Cache-Control: private` or `no-store`. Never `public`.
- A Cloudinary link of a private file never leaves the server.
- An original can contain the place where a photo was taken. Only its owner can
  download it. For viewing, also in a chat, a photo is a smaller copy, and an MP4 or MOV
  video is sent without its notes, such as the place and the phone (`media.videoPrivacy.ts`). A video whose structure
  cannot be read is not sent.

Deleting: the trash keeps the file, and a permanent delete also removes it from Cloudinary.

---

## 8. Headers

| Where | File |
|---|---|
| API: headers and CORS | `apps/mylife-os-server/src/config/config.secureHeader.ts` |
| Web: the same for every page | `apps/mylife-os-web/lib/security-headers/static-headers.js` |
| Web: Content-Security-Policy | `apps/mylife-os-web/lib/security-headers/content-security-policy.ts` |

- **CORS** answers only the origins in `CORS_ORIGIN`. Never use `*`: the API uses cookies.
- **CSP:** a script runs only with the nonce of the request. Do not add `'unsafe-inline'` or `'unsafe-eval'` to
  `script-src`. A new outside service needs its exact address in the right line, and approval.
- `WEB_CSP_REPORT_ONLY=true` switches the protection off and only reports. Use it for a short test, never to stay.
- Other sites cannot show the app in a frame.
- **WebSocket:** CORS does not protect it. The server checks the origin itself and needs a ticket that works once,
  within 30 seconds (`apps/mylife-os-server/src/utils/util.wsTicket.ts`).

---

## 9. Secrets

- Secrets are only in `.env` files and in the settings of the host. Git ignores every `.env*` file.
- Never print, log, copy or commit a value. In a report, write only the name.
- The server reads variables through `env()` or `SecureEnv`. `SecureEnv` checks them at the start, and the server does
  not start when a required one is missing or wrong. A new variable is added there too.
- `USER_SECRET`, `SESSION_SECRET` and `WEB_PROXY_SECRET` have 32 characters or more, and are all different.
- A variable that starts with `NEXT_PUBLIC_` is in the browser and **public**. Never put a secret in it.
- A new `SESSION_SECRET` makes every open link to a private file invalid. Sessions continue.
- If a secret was ever shown or committed: tell me at once. It must be replaced; deleting the text is not enough.

### What an agent may do with data

| Class | What is in it | An agent |
|---|---|---|
| **Public** | Texts of the home page, `seo.json`, pictures and icons of the app | Reads it. Changes it after approval |
| **Internal** | Code, documents, tests, migrations | Reads it. Changes it after approval |
| **Sensitive** | Name, email, phone, birthday, profile photo, contacts, IP address, device, songs and their audio, activity history, server logs | Works with made-up data. Real data only with approval |
| **Highly sensitive** | `.env` values, password hashes, codes, session tokens, device keys, finance, journal, chats, private photos and videos, data exports, trash, database backups | Never shows, copies or sends it. Reads or changes real data only with direct approval, each time |

- The class of a group is the class of its most private part. When you are not sure, use the higher class.
- A script that compares or counts secret values without showing them needs approval too.
- Something private that was published by mistake keeps its class. Report it, and do not copy it.

Tests use invented values, so they never reach a real service. Do not change that: `docs/development/TESTING-STANDARD.md`, section 4.

---

## 10. Packages

- A new package needs a reason and approval. Check who maintains it and whether something here already does the job.
- `bun audit` lists known problems. Run it when you add or update a package, and report new ones.
- Do not run an automatic fix for all packages. Update one, then run all checks.

---

## 11. Tests a security change needs

Section 7 of `AGENTS.md` applies to every API. In addition:

| Change | Test |
|---|---|
| Any API | A caller who is not signed in, and data of another user, are refused |
| Permission | A user without it is refused |
| Private file | Wrong user, changed link, expired link and no cookie are refused |
| Limit | The first call over the limit is refused |
| Sign-in or code | Wrong, expired and already used codes are refused, and an unknown email looks the same |

Examples: `app.security.test.ts`, `util.deviceAuth.test.ts`, `util.deviceCrypto.replay.test.ts`,
`auth.lifecycle.test.ts`, `middleware.http.rateLimit.test.ts` and `media.router.test.ts` in the server.

---

## 12. Known issues (do not copy, do not fix without approval)

Checked on 2026-12-29.

- **Packages with known problems:** `bun audit` reports 3, all high (2026-12-30). Each needs a new main version.
  - `zod` 3.25.76: a very large list can use up the memory. `zodLimitedList` prevents it for every list of the API
    (`app.longLists.test.ts`). The real fix is Zod 4.
  - `effect` and `mysql2` come with the `prisma` command. No code of the app imports them, and the database is
    PostgreSQL. Prisma 7 has no version without them. Prisma 8 is a large change (there is no
    `@prisma/client` 8), and its packages have 33 other known problems today. So stay on 7 for now.
- **CI does not check security:** no package audit and no search for secrets.
- **What a video in a chat can still tell:** the date of the recording; the place, when an action camera wrote it between
  the pictures; and the notes of a WebM video, which is sent as it is.
- **Old contact photos:** photos from before they became private stay public until `bun run media:private-contacts --apply`
  has run (`docs/operations/DOCKER.md`). Whether it has run is **Unverified**.
- **Song audio is public:** anyone who has the Cloudinary link of a song can open it. The link has a random id.
- **More than one server:** ending a session closes the WebSockets of the same server only. Sockets on another one
  stay open.
- **Variables without use:** the server does not start without some keys that no code uses (`docs/operations/DOCKER.md`,
  section 1). Keys that nobody needs are a risk.
- **Two files that look like the rules but are not:** `RateLimitConfig` and `buildAuthorizationHeader` in
  `modules/auth/core/` have no users. The real limits are in section 5, and there is no `Authorization` header.
- **Unverified:** branch protection on GitHub, the settings of the host, backups, and whether an error of the mail
  service writes an email address to the log.

---

## 13. Checklist

- [ ] The procedure is `protectedProcedure`, or I can say why not.
- [ ] The user comes from the session, and every query and every id in the input is limited to that user.
- [ ] Every text and list has a maximum.
- [ ] A new sign-in or code procedure is in `AUTH_LIMITED_PROCEDURES`.
- [ ] A new kind of file is private.
- [ ] No answer, log or page shows a secret, a token, a code or an internal error.
- [ ] No new `dangerouslySetInnerHTML`, `NEXT_PUBLIC_` secret, CSP source or CORS origin without approval.
- [ ] The tests of section 11 exist and pass.
