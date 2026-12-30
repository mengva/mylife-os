# Trash and files

**Status:** Compared with the code and tests on 2026-12-29. Words are explained in [README.md](README.md).
**Risk:** High. A mistake can delete data or files **for good**.

Deleting moves data to the trash. It can come back for 30 days. Files (photos, videos, audio, receipts) lie in
Cloudinary and follow the data they belong to. Who may see which file is in `docs/security/SECURITY-STANDARD.md`.

---

## 1. Where the code is

| Part | Place |
|---|---|
| Trash | `apps/mylife-os-server/src/modules/settings/trash/trash.services.ts` |
| One handler for each kind of data | `trash.handlers.ts` and the other `trash.handlers.*.ts` beside it |
| Files: upload, check, clean-up | `apps/mylife-os-server/src/modules/media/media.services.ts`, `media.repository.ts` |
| Videos without the place where they were recorded | `media.videoPrivacy.ts` beside it |
| Kinds, sizes and folders of files | `MEDIA_PURPOSE_RULES` in `media.utils.ts` |
| Cloudinary | `media.storage.ts` |
| Page `/settings/trash` and "Undo" | `apps/mylife-os-web/features/settings/trash/` |

---

## 2. Who may do what

A signed-in user, with their own items only: `app.settings.trash.list`, `restore`, `deleteForever`, `empty`.
There is no procedure to put something in the trash: the delete of each feature does it.

**21 kinds** (`TRASH_ENTITIES` in `packages/shared/schema/settings/trash/trash.constants.ts`): journal day, activity;
transaction, transfer, account, category, category budget, debt, debt payment, savings goal, savings contribution,
recurring item, contact, receipt; goal, habit, learning record; song, playlist, audio file; gallery item.

Everything else is deleted without a way back, for example a song folder (its songs stay).

---

## 3. States

### An item in the trash

```text
data → delete → in the trash (30 days) → restore → data
                          ├→ delete forever, or empty → gone, files too
                          └→ 30 days over → gone, files a week later
```

### A file (`MediaAsset.status`)

| State | Meaning | Next |
|---|---|---|
| `PENDING` | The upload was allowed, nothing is checked yet | `READY` when a feature uses it. Removed after 1 day |
| `READY` | Checked, and in use | `DELETED` when its data is deleted. Also when nothing has used it for 2 days |
| `DELETED` | No longer used, still in Cloudinary | `READY` when its data is restored. Removed after 37 days, or at once after "delete forever" |

37 days are the 30 of the trash and 7 more, so a file is always still there for a restore.

---

## 4. Rules

### Trash (`apps/mylife-os-server/src/modules/settings/trash/`)

| # | Rule | Test |
|---|---|---|
| 1 | Copy and delete happen together, or not at all | Every kind: `trash.tables.test.ts`: "stays as it was when the copy to the trash fails"; browser: `transactions.spec.ts`: "a transaction that cannot be copied to the trash is not deleted" |
| 2 | Nobody can restore or delete an item of someone else | `trash.test.ts`: "never lets another user restore or delete an item" |
| 3 | An item is restored once | "restores an item only once" |
| 4 | After 30 days it cannot come back | "cannot restore an expired item, and the list removes expired items" |
| 5 | A restore never overwrites newer data. It stops with a message, and the item stays in the trash | "stops with a message when the day has a new entry, and keeps the item in the trash", and tests like it for other kinds |
| 6 | A link to something deleted since is left out, except where money would be wrong | "comes back without a category when the category was deleted meanwhile", "stops with a message when the account no longer exists" |
| 7 | Money comes back only into accounts with the same currency | "stops with a message when the account now uses another currency" |
| 8 | Every row, column and link comes back exactly, also amounts, dates and file sizes | Every kind: `trash.tables.test.ts`: "comes back with every row, column and link"; `trash.snapshot.test.ts` |
| 9 | Items made by an older version of the app can still be restored | "reads version 1: every finance amount becomes a decimal, file sizes stay BigInt" |
| 10 | Every kind has a handler | `trash.music.test.ts`: "has a handler that knows its own name" |
| 11 | Restoring a debt, a payment or a contribution brings its transactions back too | `trash.finance.test.ts` |

### Files

| # | Rule | Test |
|---|---|---|
| 12 | "Delete forever" and "empty" remove the files from Cloudinary too | `trash.test.ts`: "the files of an item deleted forever"; browser: `gallery.spec.ts`: "a photo is in the cloud until it is deleted forever, except while a chat shows it" |
| 13 | A file that something else uses stays, for example in a chat | "stay when something else still uses them, like a chat" |
| 14 | When Cloudinary cannot delete, the item is gone and the daily clean-up tries the file again | `media.services.test.ts`: "keeps the row of a file storage could not delete, for the daily clean-up, and never throws" |
| 15 | The clean-up never takes a file that is in use | `media.repository.test.ts`: "purges only DELETED files that no row uses any more" |
| 16 | **Every** table that uses a file is known to the clean-up | "covers every link to media_assets in the Prisma schema" |
| 17 | Files are kept longer than the trash keeps items | "keeps released files longer than the trash keeps items" |
| 18 | The server looks at the stored file itself. A wrong type or size is deleted at once | `media.services.test.ts`: "deletes a stored file of the wrong format or over the size limit at once" |
| 19 | A file is used in one place. Only gallery files can be in many messages | "refuses a file already attached to a transaction, a message or a song audio, used as a contact or group photo, or kept in the gallery or a backup" |
| 20 | At most 30 uploads waiting for one user in an hour | "refuses when the caller started too many uploads in the last hour" |
| 21 | The original can be downloaded only by its owner, and not from the trash | `media.repository.test.ts`: "the original can be downloaded only by the one who has it in their library, not by a chat or from the trash" |
| 22 | Both clean-ups start with the server: after 60 and 90 seconds, then once a day | `trash.test.ts`: "starts 60 seconds after the server, then once a day, also after one that failed", and the same with 90 in `media.services.test.ts` |
| 23 | Viewing a video never shows where it was recorded, in any part of it. The stored file does not change | `media.videoPrivacy.test.ts`; `rest/media.router.test.ts`: "never says where a video was recorded, also to its owner and in any part" |
| 24 | A video whose structure cannot be read is not sent (503) | `rest/media.router.test.ts`: "does not send a video whose structure it cannot read" |

---

## 5. Validation and errors

| File | Largest | Types |
|---|---|---|
| Song cover, profile photo, contact photo | 5 MB | JPG, PNG, WebP |
| Receipt, chat photo, gallery photo | 10 MB | JPG, PNG, WebP |
| Chat video, gallery video | 50 MB | MP4, WebM, MOV |
| Song audio | 50 MB | MP3, WAV, M4A, FLAC, OGG |

| Answer | When |
|---|---|
| `NOT_FOUND` | Not there, too old, or of someone else |
| `CONFLICT` | It cannot come back now, with the reason in the user's language |
| 404 and 503 for a private file | The file is gone; Cloudinary does not answer, or the video cannot be read (rule 24) |

---

## 6. Data and other modules

Tables: `TrashItem`, `MediaAsset`, and the tables of all 21 kinds. Every feature that deletes uses the trash.

**When you add a kind of data:** its name in `TRASH_ENTITIES`, a handler, the type of its summary in `trash.type.ts`, the
texts and the row on the trash page in four languages, and tests for delete, restore and someone else's data. In
`trash.tables.test.ts` it needs a row in `seed` and its delete in `REMOVE`.

**When you change a table that a handler copies:** items in the trash keep the old shape for 30 days. Raise
`SNAPSHOT_VERSION` in `trash.snapshot.ts` and teach `readSnapshot` the older shape. A new column, or a new table that
is deleted or unlinked with it, makes `trash.tables.test.ts` fail until `seed` fills it: the test then checks that the
trash brings it back.

**When a table gets a file:** add the link to `UNLINKED_ASSET` and to `usedElsewhere`, and give its handler `files`.

---

## 7. Not tested, problems and open questions

| What | Kind |
|---|---|
| Nothing here was tested with the real Cloudinary. The tests use a copy of its behavior | Not tested |
| Rules 23 and 24 with a video of a real phone | Not tested. Checked once by hand with playable MOV and MP4 files made on a Mac |
| Two servers would both run the clean-ups. The code says that this is safe | **Not tested** |
