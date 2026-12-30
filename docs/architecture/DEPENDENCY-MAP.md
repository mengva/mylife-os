# Dependency map

**Status:** Compared with the code on 2026-12-29.
**Use it** in step 2 of the workflow in `AGENTS.md`: find what else a change can break.

| Word | Meaning |
|---|---|
| **Verified** | Seen in the code, in the file that is named |
| **Inferred** | Follows from the code, but nobody has seen it happen |
| **Unknown** | Cannot be seen in this repository |

Everything is **Verified** unless a line says something else. The map shows the borders between modules, not every
import. Before you change something, search for its name: `git grep -n "<name>"`.

---

## 1. Which change touches a lot

| You change | Also check |
|---|---|
| A table or column | The trash handler and the backup that copy it (section 3), dashboard, reports |
| `FinanceAccountsServices`, `finance.utils.ts`, the budgets repository | Dashboard and reports use them directly |
| `TrashServices` or a trash handler | Every delete in the app, and items that are already in the trash |
| `MediaServices`, `MediaRepository`, `MEDIA_PURPOSE_RULES` | Chat, finance, gallery, music, profile, trash |
| A new link to `media_assets` | `UNLINKED_ASSET` and `usedElsewhere` in the media module. If it is forgotten, **files in use are deleted**. A test in `media.repository.test.ts` watches the first one |
| `requireAuth`, the signed text, a header of the request | The server **and** `apps/mylife-os-web/lib/device/device-crypto.ts`. If they differ, nobody can sign in |
| A shared schema or constant | Both apps, and texts in four languages |
| The name or answer of a procedure | Every use in the web app: `git grep "trpc.app.<module>"` |
| A chat event | The senders and listeners in section 5 |
| Preferences | Default currency in finance accounts, habits, and signing in on a new device (language and theme) |

---

## 2. Code: server modules

Folder: `apps/mylife-os-server/src/modules/`. Read "A uses B" as: a change in B can break A.

| Module | Uses | Through |
|---|---|---|
| admin | settings | `activity-history.repository.ts` |
| auth | settings | `activity-history.repository.ts` |
| chat | media | `media.services.ts`, `media.utils.ts`, `media.avatar.ts` |
| daily-life | settings | `trash.services.ts` |
| dashboard | finance, reports | `accounts.services.ts`, `budgets.repository.ts`, `finance.utils.ts`, `reports.repository.ts`, `reports.utils.ts` |
| finance | media, settings | `media.services.ts` and the links of receipts and contact photos; `trash.services.ts`, `preferences.services.ts` |
| gallery | media, settings | `media.services.ts`, `media.repository.ts`; `trash.services.ts` |
| media | auth | `auth.error.ts`, only in `media.router.ts` |
| music | media, settings | `media.services.ts`, `media.storage.ts`, `media.songLink.ts`; `trash.services.ts` |
| personal-growth | settings | `trash.services.ts`, `preferences.services.ts` |
| reports | finance | `accounts.services.ts`, `budgets.repository.ts`, `finance.utils.ts` |
| settings | finance, media | Trash handlers and the profile photo |

Two circles exist: **finance ↔ settings** (accounts use the trash, the trash uses finance), and
**auth → settings → media → auth**. They work today. Do not add a new one.

No file breaks the layers of `docs/architecture/BACKEND-ARCHITECTURE.md` today: no controller uses the database, and no service uses Hono.

---

## 3. Database

`apps/mylife-os-server/prisma/schema.prisma`: 52 tables. At least 35 are used by more than one module.

| Module | Reads or writes tables of |
|---|---|
| settings (trash, backup) | Nearly every module: at least 39 tables |
| dashboard | daily life, finance, personal growth, users |
| reports | daily life, finance, music, personal growth |
| admin | users, sessions |
| gallery, chat, finance, music, settings | `media_assets`, through the media module |

What the database does when a row is deleted:

| Relation | Rule | Effect |
|---|---|---|
| Transaction, transfer or debt payment → account | Restrict | An account with entries cannot be deleted |
| Debt payment → transaction | Restrict | The payment goes first, then its transaction |
| Savings contribution, recurring log → transaction | SetNull | They stay, without the link |
| Transaction → category | SetNull | The transaction stays, without a category |
| Receipt, message file, song audio, gallery item, backup → file | Restrict | The row of a file in use cannot be deleted |
| Song cover, profile, contact and group photo → file | SetNull | The row stays, without the photo |
| Almost everything → user | Cascade | No code deletes a user today. If it did, the rows of the files would go too, and nothing would remove the files from storage (**Inferred**) |

---

## 4. API: what the web app calls

A page of one module mostly calls its own procedures. These pages call others too:

| Feature of the web app | Also calls |
|---|---|
| `dashboard/greetings` | auth, dailyLife, reports, settings |
| `daily-life/activities` | dashboard |
| `chat/conversations` | media |
| `finance/accounts` | settings |
| `music/songs`, `music/upload` | reports |
| `settings/preferences` | dashboard, finance, personalGrowth, reports |
| `settings/profile` | auth, chat |
| Every way to sign in (`lib/auth/use-start-session.ts`) | settings |

**After a save**, `apps/mylife-os-web/lib/trpc/use-refresh.ts` loads finance, daily life or personal growth again, and
always the dashboard and the reports. A restore from the trash loads everything again.

**Features used by other features:**

| Feature | Used by |
|---|---|
| `settings/trash` (Undo) | 17 features: every one that deletes |
| `finance/accounts` | budgets, debts, recurring, savings, transactions |
| `finance/categories` | budgets, recurring, transactions |
| `music/player` | history, library, playlists |
| `dashboard/greetings` | dashboard, sign-in page, landing page |

---

## 5. Live events (WebSocket)

Names: `packages/shared/schema/chat/conversations/conversations.constants.ts`.

| Event | Sent by the server in | Heard in the web app by |
|---|---|---|
| `chat.message.new`, `.deleted`, `.read`, `.reaction` | `conversations.services.ts` | `use-chat-realtime.ts`; `use-typing.ts` also hears `.new` |
| `chat.typing` (both directions) | `conversations.realtime.ts` | `use-typing.ts` |
| `chat.presence` | `conversations.realtime.ts`, when `app.ts` opens or closes a connection | `use-chat-realtime.ts` |
| `chat.friends.changed` | `friends.services.ts` | `use-chat-realtime.ts` |

Sign-out, removing a device, a password reset or change, and an admin who ends sessions also close these connections.

Open connections are kept in the memory of one server. With two servers, an event reaches only the people connected
to the server that sends it (**Inferred** from `util.wsRegistry.ts`, never tested).

---

## 6. Services outside the app

| Service | Used for | When it does not answer |
|---|---|---|
| PostgreSQL | All data | Nothing works |
| Upstash Redis | Codes, limits, used request ids, WebSocket tickets | The server does not start. Later: signed requests and sign-in are refused. The limits per address continue in memory |
| Email | Codes for sign-in, registration and password reset; notice of a changed password | Sign-in on a new device fails with an error, after 10 to 15 seconds when nothing answers. The codes of the other ways seem sent: the failure is only in the log |
| Cloudinary | Photos, videos, audio, receipts | Uploads fail. Private files answer 503. Deleting is tried again the next day |
| Hosting | **Unknown:** not decided yet | |

---

## 7. Before you change something shared

1. Search the name in both apps, `packages/` and the tests.
2. Go through section 1.
3. For a table or column: read the trash handler (`trash.handlers*.ts`) and the backup. Old items in the trash keep the
   **old** shape. See `SNAPSHOT_VERSION` in `trash.snapshot.ts`.
4. For an API: change the server, the web app and the tests in the same task.
5. Write in the plan what else uses it, and what you did not check.
6. When this map is wrong after your change, correct it.
