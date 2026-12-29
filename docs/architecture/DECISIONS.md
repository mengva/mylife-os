# Decisions

**Status:** Record of what was decided and why. Compared with the code and the Git history on 2026-12-29.
**Read it before** you replace a technology, or change how sessions, money, files or deleting work.

Each decision shows how sure its **reason** is. The decision itself is always visible in the code.

| Reason | Meaning |
|---|---|
| **Verified** | Written down by the people who decided it: in the commit, in a comment in the code, or by the owner |
| **Reconstructed** | Not written down. Worked out from the code and the documents, and may be wrong |
| **Unknown** | No source found. Do not invent one. Ask the owner when it matters |

"Commit" numbers can be opened with `git show <number>`.

---

## 1. Foundation

| # | Decision | Reason | Source |
|---|---|---|---|
| 1 | Next.js for the web app | **Unknown** | `40ccc01` (2026-11-30), no explanation |
| 2 | Hono, tRPC, Prisma, PostgreSQL, Upstash Redis, Cloudinary and nodemailer for the server | **Unknown** | `158c116` (2026-12-08), "first commit" |
| 3 | Bun is the only package manager, with one lockfile | **Verified.** The old `package-lock.json` was out of date: about 284 entries were missing | `d93124c` (2026-12-23) |
| 4 | Shared code is a workspace package, `@workspace/shared` | **Reconstructed.** Both apps use the same validation, and shared code no longer belongs to one of them | `419f1e2` (2026-12-24) |
| 5 | Sign-in answers over tRPC and also over REST. All other features use tRPC only | **Unknown.** The web app uses only tRPC | `45b4398` (2026-12-16), no explanation |
| 6 | The API lives under `/api/v1` | **Unknown** | `3290519` (2026-12-28) |
| 7 | The server does not start without `API_PREFIX` | **Reconstructed.** The path comes from one place, so the server and its settings cannot disagree | `7a85e3d` (2026-12-28) |

---

## 2. Sign-in and security

| # | Decision | Reason | Source |
|---|---|---|---|
| 8 | A session is a random token. The database keeps only its hash. It is not a JWT | **Reconstructed.** A session can be ended at once, and the database alone is not enough to sign in | `apps/mylife-os-server/src/utils/util.session.ts` |
| 9 | Every signed-in request is also signed with a key of the device | **Verified.** "A cookie alone is never enough" | `apps/mylife-os-server/src/utils/util.authMiiddleware.ts` |
| 10 | A session moves forward while it is used, but ends after 90 days | **Verified.** The limit caps how long a stolen cookie stays useful | `5332f7d` (2026-12-23), `util.session.ts` |
| 11 | A WebSocket opens with a ticket that works once, for 30 seconds | **Verified.** A browser cannot send the device signature when it opens a WebSocket | `apps/mylife-os-server/src/utils/util.wsTicket.ts` |
| 12 | The web server tells the API the visitor's address, protected by `WEB_PROXY_SECRET` | **Verified.** The API saw every visitor with the address of the web server, so all of them shared one limit | `0cc4dca` (2026-12-26) |
| 13 | `TRUST_PROXY` says how many proxies are trusted | **Verified.** A visitor could choose their own address and so avoid the limit | `be22be1` (2026-12-23) |
| 14 | No multi-factor sign-in for now | **Verified.** Not a priority: password, code by email for a new device, and the device key are enough for now | The owner, 2026-12-23 |

---

## 3. Data and money

| # | Decision | Reason | Source |
|---|---|---|---|
| 15 | Amounts are `Decimal(18, 2)` and have a currency | **Verified.** Baht and dollar need two decimals, kip has none. Base for several currencies | `807ea7a` (2026-12-26) |
| 16 | Amounts in different currencies are never added, and the server has no exchange rates. The user enters both amounts of a transfer | **Unknown.** The rule is written in the code, its reason is not | `requireOtherAmount` in `apps/mylife-os-server/src/modules/finance/finance.utils.ts` |
| 17 | Rules on values are also in the database (`CHECK`) | **Reconstructed.** A second barrier: "the database now refuses values the API already refuses" | `33f9845` (2026-12-26) |
| 18 | Deleting moves data to a trash for 30 days, with Undo | **Verified** for songs, playlists, audio and contacts: "deleting them was final". **Unknown** why 30 days | `a034e1b` (2026-12-23), `b63ada2` (2026-12-26) |
| 19 | The trash keeps a copy of the deleted rows, not a `deletedAt` in every table | **Reconstructed.** Lists and totals need no extra filter, and deleting still follows the rules of the database | `a034e1b` (2026-12-23) |

---

## 4. Files

| # | Decision | Reason | Source |
|---|---|---|---|
| 20 | One table, `media_assets`, holds every stored file | **Verified** in part: the copies of file columns in other tables were dropped as duplicates | `ec1ada6`, `31df4cf`, `469be50`, `bc77528` (2026-12-24) |
| 21 | The browser sends a file straight to storage, and the server checks it afterwards | **Reconstructed.** Large files do not pass through the API | `createUpload` in `apps/mylife-os-server/src/modules/media/media.services.ts` |
| 22 | Contact photos are private and open only with a link that ends | **Verified.** Before, anyone with the link could open them, and it never ended | `72e4b7c` (2026-12-26) |
| 23 | Song covers, song audio and profile photos are public, with an address nobody can guess | **Verified** for profile photos (friends see them in the chat) and audio (the player uses the plain address). **Unknown** for covers | `MEDIA_PURPOSE_RULES` in `apps/mylife-os-server/src/modules/media/media.utils.ts` |
| 24 | Only the owner can download the original of a photo | **Verified.** The original can say where it was taken | `e04418f` (2026-12-29) |
| 25 | A photo deleted from the gallery stays in chats that show it | **Unknown.** The rule is written, its reason is not | `fe76e91` (2026-12-28) |
| 26 | An unused file is kept for 37 days: the 30 of the trash and 7 more | **Verified.** A file must still be there when something is restored | `DELETED_MEDIA_RETENTION_MS` in `media.utils.ts` |
| 27 | Clean-ups run once a day inside the server | **Verified.** There is no job scheduler. Safe with several servers | `startDailyPurge` in `apps/mylife-os-server/src/modules/settings/trash/trash.services.ts` |

---

## 5. Web app and tests

| # | Decision | Reason | Source |
|---|---|---|---|
| 28 | Zustand for shared state, not Recoil | **Verified.** See section 8 of `docs/architecture/FRONTEND-STRUCTURE.md` | `af62352` (2026-12-28) |
| 29 | A feature may import only the `index.ts` of another feature, checked by ESLint | **Reconstructed.** A feature can change inside without breaking others | `ad47db7` (2026-12-28) |
| 30 | A page has one address for all languages | **Unknown.** The effect on search engines is in `docs/operations/SEO-STANDARD.md` | Section 6 of that document |
| 31 | Tests never reach a real database, Redis, mail or storage | **Verified.** "So no real data is touched" | `f3b83b7` (2026-12-24), `3e93285` (2026-12-27) |

---

## 6. Adding or changing a decision

1. Add a row when a choice is hard to undo, or when somebody would ask "why?" in a year. Not for normal features.
2. Write the reason that was really given, and where. Without one, write **Unknown**.
3. When a decision is replaced, keep its row. Add "Replaced by #…" and a new row.
4. Do not change a decision because another way seems better. That needs approval (`AGENTS.md`, section 4).
