# Performance standard

**Status:** Mandatory, except where a line says Planned or Known Issue. Compared with the code on 2026-12-29.
**Applies to:** `apps/mylife-os-web`, `apps/mylife-os-server` and database queries.

The rules for queries are in `docs/architecture/DATABASE-STANDARD.md`.

---

## 1. First of all

1. Correct and clear comes first. Make something faster only when it is slow, or when a rule below asks for it.
2. Measure before and after, in the same way, and report both numbers. Without numbers do not say "faster".
3. `next dev` is always slow. Measure a production build.
4. Never leave out a check of the user, the input or the database rules to save time.
5. A cache, a new package or a new index needs a reason and approval.

---

## 2. Server and database

- **Ask once.** Never run a query for each row of a list. Collect the ids and ask with `in`, or use a relation in `select`.
- Questions that do not need each other run together: `Promise.all`.
- `select` only the fields that the answer needs. A list shows a preview, not the full text: songs send the start of
  the lyrics.
- **A list has a limit:** `take` with a page or a cursor, and a maximum in the shared schema (20 is usual, 100 the most).
- Sum and count in the database (`groupBy`, `aggregate`), not in a loop over rows.
- A transaction is short. No mail, upload or call to another service inside it.
- A new filter or order on a large table needs a fitting index: `docs/architecture/DATABASE-STANDARD.md`.
- Work that nobody waits for does not hold up the answer. It must catch its own error, like the clean-up of the trash.
- An answer is at most what the page shows. Files are sent as a stream, never read into memory.

---

## 3. Loading data in the web app

| Rule | How it is done here |
|---|---|
| Calls at the same time travel together | `httpBatchLink`, up to 10 in one request |
| Data stays fresh for one minute | `staleTime` in `lib/trpc/query-client.ts`. Do not change it for one page without a reason |
| Changing a filter or page does not empty the list | `placeholderData: (previous) => previous` |
| Typing does not send a call for each letter | `useDebouncedValue` with `SEARCH_DEBOUNCE_MS` (300 to 350 ms) |
| Long lists that go on | `useInfiniteQuery` with a cursor, as in the gallery and chat |
| After a save | `useRefresh`: only what the change can alter, and only what is on the screen |

- Ask for data where it is used. The same question in two places is sent once.
- Do not put one call after another when both can start at once.
- Do not ask again and again on a timer. Live changes come by WebSocket (`lib/realtime`).
- Everybody shares 100 calls a minute for one address. A page that sends many calls stops working for its user.

---

## 4. JavaScript and languages

- A component runs on the server unless it needs state, an effect or the browser. Put `"use client"` as low as possible.
- **Load a large package only when it is needed:** `await import("mammoth")` in `use-song-import.ts`.
- Import single names: `import { Plus } from "lucide-react"`.
- Before a new package: can a few lines or the browser do it? How large is it?
- The page carries only the texts of the active language (`app/layout.tsx`). Keep it that way.
- No server code reaches the browser. Lint checks this.

### React

- Do not add `useMemo`, `useCallback` or `memo` just in case. Use them for a measured problem, or when a value must stay
  the same.
- Calculate a value while drawing. Do not keep it in state and update it in an effect.
- A list needs a stable `key`, the id. Not the position.

---

## 5. Images, sound and video

- The server gives an image in the size it is shown: `COVER_THUMBNAIL_SIZE` (160), `RECEIPT_THUMBNAIL_SIZE` (192),
  `CHAT_THUMBNAIL_SIZE` (320), `CHAT_IMAGE_SIZE` (1600). Use the small one in a list.
- The app uses a plain `<img>` and not `next/image`, on purpose: the sizes come from storage, and private images need the
  session. Keep the comment and the `eslint-disable` line that explain it.
- Images in a long list have `loading="lazy"`. The link of a private one can be too old when it is scrolled to: use
  `useExpiringLink`, or `useNewestLink` when the photo can be replaced (`lib/media/use-expiring-link.ts`).
- Give an image its size with a class, so that the page does not jump.
- A private image may stay in the browser for one hour, and its link stays the same within the hour. Do not make a new
  link for each call.
- A video is sent in parts (Range). Do not load it before the user wants to see it.
- Give back what you made: `URL.revokeObjectURL`, camera streams, timers, listeners and sockets.

---

## 6. Fonts, styles and movement

- Fonts come only from `next/font` in `app/layout.tsx`. A new font needs approval.
- Animate only `transform` and `opacity`. `globals.css` already gives every element a color transition: add no `transition-all`
  to long lists.
- Keep a place free for what is still loading, with the same height.

---

## 7. How to measure

Nothing measures speed by itself in this project. Choose what fits, and write it in the report:

| Question | Tool |
|---|---|
| Which calls does a page send, how many and how large? | Network tab of the browser |
| What is slow while drawing? | Profiler of React, Performance tab |
| How long does a call take? | The access log of the server |
| Does a query use an index? | `EXPLAIN ANALYZE` on a **test** database with many rows, never on the real one without approval |
| How does the page load? | Lighthouse, on a production build |

There are no fixed limits yet for time or size. **Planned.** Do not invent one.

---

## 8. Known issues (do not copy, do not fix without approval)

Checked on 2026-12-29, by reading the code. **No speed was measured**, so it is Unverified whether a user feels them.

- **Lists without a limit:** accounts, debts, savings goals, recurring expenses, goals, habits, song folders, playlists,
  conversations and friends send every row of the user. Fine for tens of rows, not for thousands. The history of a debt and
  of a savings goal are the same.
- **Every page waits for the session.** The app shows a full loading screen until the browser has asked for it, and the
  data of the page is asked for after that.
- **Receipts are loaded at once.** They are only in a window with a few small photos. Every other list of photos has
  `loading="lazy"`.
- **Some searches write the delay by hand** with `setTimeout` (songs, music library, history, learning) and not
  `useDebouncedValue`.
- **Unverified:** whether answers are compressed on the way (the server does not do it itself; the host may), how large
  the JavaScript of a page is, and how many connections to the database are open under load.

---

## 9. Checklist

- [ ] No query in a loop, and every list has a limit.
- [ ] Only the fields and the image size that are needed.
- [ ] Typing waits, and changing a filter keeps the old list.
- [ ] A large package is loaded only when needed.
- [ ] Everything opened is closed again.
- [ ] A claim about speed has numbers from before and after.
