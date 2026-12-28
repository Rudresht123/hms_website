# CareNexa HMS website

The marketing website for CareNexa HMS. It is plain HTML, CSS and JavaScript: no framework, no build step to view it, and no connection to the HMS application, its database or its API.

Live address (GitHub Pages): https://rudresht123.github.io/hms_website/

## Folder layout

| Path | What it is |
| --- | --- |
| `*.html` | The pages. Edit the text inside `<main>` directly. |
| `assets/css/style.css` | All styles. Brand colours are at the top (`:root`). |
| `assets/js/config.js` | **The file to edit**: brand, website address, contact details, announcement bar, app store links, enquiry endpoint, prices, modules and roadmap. |
| `assets/js/layout.js` | Header, mobile menu and footer markup (shared by the browser and the SEO tool). |
| `assets/js/main.js` | Behaviour: menus, tabs, animations, forms. |
| `assets/js/icons.js` | Icon sprite (Lucide, ISC licence). |
| `assets/img/` | Screens (sample data), phone screens, brand images, social image. |
| `sitemap.xml`, `robots.txt`, `site.webmanifest`, `favicon.ico` | SEO files. These are generated, so don't edit them by hand. |
| `_tools/seo.mjs` | SEO build and checker (see below). Not published. |
| `_legacy/` | The previous version of the site. Not published. It can be deleted. |

Folders starting with `_` are not published by GitHub Pages (Jekyll skips them).

## Preview locally

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

`404.html` uses absolute `/hms_website/…` links so it works at any missing URL on GitHub Pages. To preview it with styles locally, serve the parent folder and open `http://localhost:8000/hms_website/404.html`.

## SEO: run after every change

```bash
node _tools/seo.mjs           # update pages and SEO files, then check everything
node _tools/seo.mjs --check   # check only (exit code 1 if anything is wrong)
```

It needs Node.js 18 or newer and nothing else. It writes:

- **Head tags on every page**, between `<!-- seo:start -->` and `<!-- seo:end -->`: robots, canonical URL, Open Graph, Twitter Card, Search Console and Bing verification, favicons, web manifest, and JSON-LD structured data:
  - `Organization` on the home and about pages;
  - `WebSite` on the home page;
  - `SoftwareApplication` on the home and product pages;
  - `BreadcrumbList` and `FAQPage` wherever a page shows breadcrumbs or an FAQ.
- **Header, announcement bar and footer** as plain HTML on every page, so all navigation links can be crawled without JavaScript.
- **Cache-busting `?v=` hashes** on CSS, JS and image links, so visitors get changed files straight away.
- **`sitemap.xml`** with indexable pages only. Each page's `lastmod` changes only when its title, description or main content changes; the dates are kept in `_tools/lastmod.json`, so commit that file.
- **`robots.txt`** and **`site.webmanifest`**.

Each page's `<title>` and `<meta name="description">` are written by hand in the page itself; the tool keeps them as they are and warns if one is too long, too short or duplicated. It also checks:

- one `<h1>` per page and no skipped heading levels;
- alt text on every image;
- structured data;
- the sitemap;
- every internal link, anchor and asset.

`404.html` and `sign-in.html` get `noindex` and are left out of the sitemap. To exclude another page, add it to `NOINDEX` at the top of `_tools/seo.mjs`. The sitemap only ever contains this website's own pages, never HMS application, workspace, patient or admin URLs.

### Changing the website address

The address is set in one place, `site.url` in `assets/js/config.js`:

```js
site: {
  url: "https://rudresht123.github.io/hms_website/",   // must end with "/"
```

For a custom domain, set it to e.g. `"https://www.yourdomain.com/"`, then run `node _tools/seo.mjs`. Canonical URLs, social tags, structured data, the sitemap, robots.txt and the 404 page links all follow.

## Deploy on GitHub Pages

1. Commit and push to `main`, including the files `_tools/seo.mjs` changed.
2. In the repository on GitHub: **Settings › Pages › Build and deployment › Source: Deploy from a branch**, branch **`main`**, folder **`/ (root)`**, then **Save**.
3. After a minute or two the site is at `https://rudresht123.github.io/hms_website/`.

Keep the default Jekyll build. **Do not add a `.nojekyll` file** and don't switch to a "Static HTML" Actions workflow: both would also publish `_legacy/` and `_tools/`. If you need either one, delete `_legacy/` first.

**Custom domain (optional).** Add it under Settings › Pages › Custom domain and point the DNS as GitHub describes. Then set `site.url` to the new address, run `node _tools/seo.mjs`, commit and push. Add a new Search Console property for the new address.

**robots.txt on a project site.** Search engines read `robots.txt` only at the root of a domain. While the site lives under `/hms_website/`, the file in this repository is not read. That is fine because nothing is blocked; submit the sitemap in Search Console instead. With a custom domain it takes effect as it is.

## Google Search Console

1. Open https://search.google.com/search-console and sign in with the Google account that should own the site.
2. **Add property › URL prefix** and enter exactly `https://rudresht123.github.io/hms_website/`. The "Domain" option needs DNS access, which `github.io` doesn't give you; with a custom domain you can use it.
3. Verify with **one** of these methods:
   - **HTML tag (recommended).**
     1. Copy only the `content` value from the tag Google shows, for example `abc123…` from `<meta name="google-site-verification" content="abc123…">`.
     2. In `assets/js/config.js`, set `site.googleSiteVerification: "abc123…"`.
     3. Run `node _tools/seo.mjs`, then commit and push.
     4. Wait for GitHub Pages to finish deploying, then click **Verify**.
   - **HTML file.**
     1. Download Google's `google….html` file.
     2. Put it in the project root, next to `index.html`. The SEO tool leaves it alone and keeps it out of the sitemap.
     3. Commit and push, then open `https://rudresht123.github.io/hms_website/google….html` to check it loads.
     4. Click **Verify**.

   Keep the tag or file in place after verifying: Google checks again from time to time.
4. **Sitemaps.** In the left menu, open **Sitemaps**, enter `sitemap.xml` (the full address is `https://rudresht123.github.io/hms_website/sitemap.xml`) and click **Submit**. The status should become "Success" with 13 discovered pages.
5. **URL inspection.** Paste `https://rudresht123.github.io/hms_website/` into the search bar at the top, click **Request indexing**, and repeat for the key pages (product, modules, pricing, demo).
6. Over the next days, check:
   - **Indexing › Pages**: 404 and sign-in appear as "Excluded by 'noindex' tag", which is intended;
   - **Experience › Core Web Vitals**;
   - **Enhancements**: breadcrumbs.

Bing Webmaster Tools works the same way: set `site.bingSiteVerification`, or use "Import from Google Search Console".

## Before launch

- `enquiries.endpoint` is `null`: the demo form explains that online requests aren't available yet and never pretends to send. Set it to the HMS enquiry API to take requests.
- Prices, app store links and social profiles are `null` and stay hidden until filled in.
- The privacy policy and terms are drafts; have them reviewed.
- Product screens are recreated with sample data. Roadmap modules are labelled as not yet available.
- Social sharing previews use `assets/img/og-image.jpg` (1200 × 630). To check one, paste a page URL into https://www.opengraph.xyz or LinkedIn's Post Inspector.
