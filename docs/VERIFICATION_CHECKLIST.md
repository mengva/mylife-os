# SEO Verification Checklist

## 1. View-Source Verification
- Open page in browser, view source (Ctrl+U)
- Check for: `<title>`, `<meta name="description">`, `og:title`, `og:description`, `og:image`, `twitter:card`, `canonical`, `viewport`, `schema` scripts

## 2. Google Rich Results Test
- Go to: https://search.google.com/test/rich-results-test
- Enter page URL, click "Test URL"
- Verify: No errors, rich results detected for appropriate types (Organization, Article, WebApplication)

## 3. Lighthouse SEO Audit
- Chrome DevTools → Lighthouse → Select "SEO" → Analyze
- Pass: Unique title, meta description, og tags, viewport, canonical, no noindex on public pages
- Fix: Duplicate titles, missing og:image, description length issues

## 4. Facebook Sharing Debugger
- Go to: https://developers.facebook.com/tools/debug/
- Enter URL, click "Debug", then "Scrape Again"
- Verify: Correct preview image (1200x630), title, description, no warnings

## 5. Submit Sitemap to Google Search Console
- Go to: https://search.google.com/search-console/
- Sitemaps → Enter: `https://example.com/sitemap.xml` → Submit
- Verify: Sitemap status "Success", check indexed pages

## 6. Key Items to Check
- ✅ View-source shows proper `<title>` format: "%s | mylifeOS"
- ✅ Meta description length: 140-160 characters
- ✅ Open Graph image: 1200x630 URL, accessible
- ✅ Twitter card: summary_large_image with image
- ✅ Canonical URL: correct, no duplicate content
- ✅ Hreflang: en ↔ lo alternate links
- ✅ Noindex: only on private/auth pages, not public pages
- ✅ Robots: allows /, disallows /api, /admin
- ✅ Sitemap: all 38+ routes submitted