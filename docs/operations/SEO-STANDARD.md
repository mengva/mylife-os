# SEO standard

**Status:** Mandatory, except where a line says Planned or Known Issue. Compared with the code on 2026-12-29.
**Applies to:** every page of `apps/mylife-os-web` that people can open without signing in, and the texts and files that
search engines, AI assistants and shared links read.

It replaces `docs/archive/SEO_AUDIT_SUMMARY.md` and `docs/archive/PAGE_METADATA_TABLE.md`, which are Deprecated.

---

## 1. The idea

- The app is private. Only what a guest may see is offered to search engines: the home page and the sign-in page.
- Every fact about a page is written once, and the other files read it from there.
- Tell the truth. No text, rating or question that is not on the page.

---

## 2. Where it is

Paths are inside `apps/mylife-os-web`.

| What | File |
|---|---|
| Titles, descriptions and keywords in four languages | `locales/<locale>/seo.json` |
| List of the pages to find, address of the site | `lib/seo/site.ts` |
| Metadata of a page | `lib/seo/metadata.ts` |
| Structured data (schema.org) | `lib/seo/json-ld.tsx` |
| Rules for crawlers | `app/robots.ts` |
| Sitemap | `app/sitemap.ts` |
| Summary for AI assistants | `app/llms.txt/route.ts` |
| Image for shared links, icons, install data | `app/opengraph-image.tsx`, `app/icon.tsx`, `app/apple-icon.tsx`, `app/manifest.ts` |
| Private folders | `PROTECTED_ROUTE_PREFIXES` in `config/constants.ts` |
| Tests | `lib/seo/search-engines.test.ts`, `lib/seo/page-titles.test.ts` |

---

## 3. Which page is found

| Page | Search engines | How |
|---|---|---|
| `/`, `/login` | Yes | `createPageMetadata`, and in `PUBLIC_PAGES` |
| `/register`, `/reset-password`, `/login-otp`, `/login-email-code` | No | `createPageMetadata` with `index: false` |
| Everything in `app/(protected)/` | No | The layout of the group sets `noindex`, and `robots.ts` closes the folders |

Hiding a page from search engines does **not** protect it. The server does: `docs/security/SECURITY-STANDARD.md`.

---

## 4. Adding a page

### A page for guests

1. Add its texts to `pages` in `seo.json`, in **all four** languages.
2. In `page.tsx`:

   ```tsx
   export function generateMetadata(): Promise<Metadata> {
     return createPageMetadata("login", { path: "/login" })
   }
   ```

3. To be found: add it to `PUBLIC_PAGES`. The sitemap and `llms.txt` then list it by themselves.
4. Not to be found: `index: false`, and do not add it to `PUBLIC_PAGES`.

A page outside `(protected)` without `createPageMetadata` **can be found**, with the title of the home page. Do not forget it:
`search-engines.test.ts` fails without it.

Whether a page is offered to search engines is a decision of the owner. Ask. The answer is the list `FOUND` in that test.

### A page for members

1. Add it to the menu in `config/navigation.tsx`. Its name there is also its title in the tab of the browser.
2. In `page.tsx`: `export const generateMetadata = memberPageMetadata("/finance/accounts")`, with its own address.
   `lib/seo/page-titles.test.ts` finds a page without it. A screen reader says this title when the page opens.

It is hidden from search engines by itself, when it is in a folder that exists. A new folder in `(protected)` must be added to `PROTECTED_ROUTE_PREFIXES`:
the redirect to sign-in, `robots.ts` and `llms.txt` use that list. `search-engines.test.ts` fails without it.

---

## 5. Texts

- **Title:** says what the page is, different for each page, about 60 characters or less. The name of the site is added by
  itself. Use `absoluteTitle` only when the title already has it.
- **Description:** one or two sentences a person would click on, about 160 characters or less.
- Search engines may cut or change both. The numbers are a guide, not a rule.
- Write each language for its readers, not word for word. No list of repeated keywords.
- One `<h1>` for each page: `docs/ui/ACCESSIBILITY-STANDARD.md`.
- Never put a person's name, an amount or any private data in a title, a description or an address.

---

## 6. Languages

A page has **one address for all languages**. The language is in the cookie `NEXT_LOCALE`.

- `/lo/...`, `/th/...`, `/zh/...` and `/en/...` only save the language, for one year, and lead to the address without it.
- The language menu saves it for one year too. A page never writes the cookie: a late answer would bring an earlier language back.
- Someone without the cookie gets English. The language of the browser is not used.
- So do not add `hreflang`, or addresses with a language in the sitemap: these pages do not exist.

What this means for Lao, Thai and Chinese is in section 9.

---

## 7. Structured data and crawlers

- `buildSiteJsonLd` describes the site, its owner, the app and the questions on the home page. The questions are the same
  as the ones people see, from the same file. Keep it so.
- Use `JsonLd` to write it. It makes the text safe inside a script.
- Add a type only when the page really shows it. No `Review` or `AggregateRating` without real reviews.
- All known AI crawlers are allowed on the public pages. That was decided; changing `AI_CRAWLERS` needs approval.
- A crawler in its own group ignores the general group. So the private folders are repeated there: keep that.
- No analytics or tracking is used. Adding it needs approval, and a change of the Content-Security-Policy.

---

## 8. Address of the site

`NEXT_PUBLIC_SITE_URL` is the public address, with `https://`. It is used for the sitemap, `robots.txt`, canonical links and
shared images, and is fixed when the web app is **built**. How to set it: `docs/operations/DOCKER.md`, section 2.

When it is missing, not a full address, the address of this computer or without `https://`, the build shows a warning and
goes on (`siteUrlProblem` in `lib/api-url/api-url.js`, called by `next.config.js`). On your own computer that is fine.

### Check after a deployment

- [ ] `/robots.txt` and `/sitemap.xml` show the real address, not `localhost`.
- [ ] `/llms.txt` opens.
- [ ] The source of `/` has a title, a description, a canonical link and `application/ld+json`.
- [ ] The source of `/register` has `noindex`.
- [ ] A shared link shows the image.

---

## 9. Known issues (do not copy, do not fix without approval)

Checked on 2026-12-29, by reading the code. The app is not online yet, so nothing was tested with a real search engine.

- **Only English can be found.** A crawler sends no cookie, so it sees English. The Lao, Thai and Chinese texts exist,
  but no search engine can reach them. Changing this needs an address for each language, which is a large change.
- **The shared image is in English only.** Its font has no Lao letters.
- **No test** looks at the structured data, the shared image or the icons.

---

## 10. Checklist

- [ ] Every new page for guests uses `createPageMetadata`, with texts in four languages.
- [ ] The owner decided whether it can be found, and `PUBLIC_PAGES` fits that.
- [ ] A new private folder is in `PROTECTED_ROUTE_PREFIXES`.
- [ ] Nothing private is in a title, a description or an address.
- [ ] Structured data says only what the page shows.
