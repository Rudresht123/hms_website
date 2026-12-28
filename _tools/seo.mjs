#!/usr/bin/env node
/* ==========================================================================
   CareNexa HMS website: SEO build and check
   --------------------------------------------------------------------------
   Needs Node.js 18 or newer. No packages to install. Run from the project folder:

     node _tools/seo.mjs           update the pages and SEO files, then check them
     node _tools/seo.mjs --check   check only, change nothing (exit code 1 on errors)

   Everything comes from assets/js/config.js (site.url, brand, contact, social),
   so changing the website address is a one-line edit there, then a re-run.

   What it writes:
   - In each page's <head>, the block between <!-- seo:start --> and <!-- seo:end -->:
     robots, canonical URL, Open Graph, Twitter Card, verification tags, icons and
     JSON-LD structured data. Edits made inside that block are overwritten.
   - Each page's announcement bar, header and footer, from assets/js/layout.js, so the
     navigation is plain HTML links that search engines can follow without JavaScript.
   - ?v= cache-busting hashes on CSS, JavaScript and image links.
   - 404.html links as absolute paths (GitHub Pages shows it at any missing URL).
   - sitemap.xml (indexable pages only), robots.txt and site.webmanifest.

   Written by hand and left alone: each page's <title> and <meta name="description">,
   and everything inside <main>.

   This folder starts with "_" so GitHub Pages does not publish it.
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK_ONLY = process.argv.includes("--check");

/* Pages kept out of search results. They stay crawlable so the noindex tag is seen. */
const NOINDEX = new Set(["404.html", "sign-in.html"]);
/* Sitemap order. Pages not listed here follow in alphabetical order. */
const ORDER = [
  "index.html", "product.html", "modules.html", "solutions.html", "mobile-apps.html", "security.html",
  "pricing.html", "resources.html", "about.html", "contact.html", "demo.html", "privacy.html", "terms.html",
];
/* Structured data by page. BreadcrumbList and FAQPage are added to any page that
   shows a breadcrumb trail or an FAQ, built from that visible content. */
const SCHEMA = {
  "index.html": ["Organization", "WebSite", "SoftwareApplication"],
  "product.html": ["SoftwareApplication"],
  "about.html": ["Organization"],
};
/* Soft limits that keep titles and descriptions from being cut off in search results. */
const TITLE_MAX = 60;
const DESC_MIN = 70;
const DESC_MAX = 160;

/* ------------------------------------------------------------ helpers */
const read = (rel) => fs.readFileSync(path.join(DIR, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(DIR, rel));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", nbsp: " " };
const decode = (s) => String(s ?? "").replace(/&(amp|lt|gt|quot|#39|#x27|nbsp);/g, (m, e) => ENTITIES[e]);
const plain = (html) => decode(String(html).replace(/<wbr>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
const hash = (data) => crypto.createHash("sha1").update(data).digest("hex");
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time
const jsonLd = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c");

const errors = [];
const warnings = [];
const error = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

/* ------------------------------------------------------------ config */
const ctx = vm.createContext({ window: {} });
for (const f of ["assets/js/config.js", "assets/js/layout.js"]) vm.runInContext(read(f), ctx, { filename: f });
const C = ctx.window.SITE_CONFIG || {};
const LAYOUT = ctx.window.SITE_LAYOUT;
const SITE = C.site || {};
const BRAND = (C.brand && C.brand.name) || "CareNexa HMS";

let siteUrl;
try {
  siteUrl = new URL(SITE.url);
} catch {
  fail('site.url in assets/js/config.js must be the full website address, for example "https://user.github.io/repository/".');
}
if (!/^https?:$/.test(siteUrl.protocol)) fail("site.url must start with https:// (or http://).");
if (!siteUrl.pathname.endsWith("/")) siteUrl.pathname += "/";
siteUrl.search = "";
siteUrl.hash = "";
const BASE = siteUrl.href; //            https://user.github.io/repository/
const BASE_PATH = siteUrl.pathname; //   /repository/
const abs = (rel) => new URL(rel, BASE).href;
const pageUrl = (file) => (file === "index.html" ? BASE : abs(file));
const ORG_ID = BASE + "#organization";

/* ------------------------------------------------------------ pages */
const pageFiles = fs
  .readdirSync(DIR)
  .filter((f) => f.endsWith(".html") && /<html[^>]*\sdata-page=/.test(read(f))) // site pages only; skips e.g. google…html verification files
  .sort((a, b) => {
    const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b);
  });
if (!pageFiles.length) fail("No pages found.");

const attr = (html, re) => (html.match(re) || [])[1];
const titleOf = (html) => decode(attr(html, /<title>([\s\S]*?)<\/title>/) || "").trim();
const descOf = (html) => decode(attr(html, /<meta name="description" content="([^"]*)"/) || "").trim();
const mainOf = (html) => attr(html, /<main\b[^>]*>([\s\S]*)<\/main>/) || "";

/* Rewrites a page's local links from one root to another, e.g. "" or "/" to "/repository/". */
function rebase(html, from, to) {
  const fix = (u) => {
    if (!u || /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(u)) return u; // absolute URL, mailto:, tel:, data:, #anchor
    if (from.startsWith("/") && u.startsWith(from)) return to + u.slice(from.length);
    if (u.startsWith("/")) return to + u.slice(1);
    return to + u;
  };
  return html
    .replace(/(\s(?:href|src|data-viewer)=")([^"]*)"/g, (m, a, v) => a + v.split(",").map((p) => fix(p.trim())).join(",") + '"')
    .replace(/(\ssrcset=")([^"]*)"/g, (m, a, v) =>
      a + v.split(",").map((p) => p.trim().split(/\s+/)).map(([u, ...d]) => [fix(u), ...d].join(" ")).join(", ") + '"')
    .replace(/(<html[^>]*\sdata-root=")[^"]*"/, `$1${to}"`);
}

function breadcrumbItems(html, file) {
  const nav = attr(html, /<nav class="breadcrumb"[^>]*>([\s\S]*?)<\/nav>/);
  if (!nav) return null;
  const items = [];
  for (const m of nav.matchAll(/<a href="([^"]*)">([\s\S]*?)<\/a>|<span aria-current="page">([\s\S]*?)<\/span>/g)) {
    if (m[1] !== undefined) {
      const target = new URL(decode(m[1]), pageUrl(file));
      const url = target.href.endsWith("/index.html") ? target.href.slice(0, -"index.html".length) : target.href;
      items.push({ name: plain(m[2]), url });
    } else {
      items.push({ name: plain(m[3]), url: pageUrl(file) });
    }
  }
  return items.length > 1 ? items : null;
}

function faqItems(html) {
  const main = mainOf(html);
  if (!/class="faq\b/.test(main)) return null;
  const list = [...main.matchAll(/<details><summary>([\s\S]*?)<\/summary><div>([\s\S]*?)<\/div><\/details>/g)].map((m) => ({ q: plain(m[1]), a: plain(m[2]) }));
  return list.length ? list : null;
}

function schemaFor(file, html) {
  const graph = [];
  const types = SCHEMA[file] || [];
  const contact = C.contact || {};
  const sameAs = Object.values(C.social || {}).filter(Boolean);
  if (types.includes("Organization")) {
    const org = {
      "@type": "Organization",
      "@id": ORG_ID,
      name: BRAND,
      url: BASE,
      logo: { "@type": "ImageObject", url: abs("assets/img/brand/icon-512.png"), width: 512, height: 512 },
      description: C.brand && C.brand.tagline,
    };
    if (contact.phone || contact.email) {
      org.contactPoint = [
        Object.assign(
          { "@type": "ContactPoint", contactType: "customer service" },
          contact.phone ? { telephone: contact.phone.replace(/[^\d+]/g, "") } : {},
          contact.email ? { email: contact.email } : {}
        ),
      ];
    }
    if (contact.address) org.address = contact.address;
    if (sameAs.length) org.sameAs = sameAs;
    graph.push(org);
  }
  if (types.includes("WebSite")) {
    graph.push({ "@type": "WebSite", "@id": BASE + "#website", url: BASE, name: BRAND, inLanguage: "en-IN", publisher: { "@id": ORG_ID } });
  }
  if (types.includes("SoftwareApplication")) {
    // No offers or ratings: prices are quoted per organization and there are no published reviews.
    graph.push({
      "@type": "SoftwareApplication",
      "@id": BASE + "#software",
      name: BRAND,
      url: BASE,
      description: (C.brand && C.brand.tagline) || descOf(html),
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Hospital management software",
      operatingSystem: "Web browser, Android, iOS",
      featureList: (C.modules || []).map((m) => m.name),
      screenshot: abs("assets/img/web/dashboard-1800.webp"),
      publisher: types.includes("Organization") ? { "@id": ORG_ID } : { "@type": "Organization", "@id": ORG_ID, name: BRAND, url: BASE },
    });
  }
  const crumbs = breadcrumbItems(html, file);
  if (crumbs) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": pageUrl(file) + "#breadcrumb",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
    });
  }
  const faqs = faqItems(html);
  if (faqs) {
    graph.push({
      "@type": "FAQPage",
      "@id": pageUrl(file) + "#faq",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }
  return graph.length ? { "@context": "https://schema.org", "@graph": graph } : null;
}

function seoBlock(file, html, R) {
  const title = titleOf(html);
  const desc = descOf(html);
  const index = !NOINDEX.has(file);
  const url = pageUrl(file);
  const img = abs(SITE.socialImage || "assets/img/og-image.jpg");
  const imgAlt = SITE.socialImageAlt || BRAND;
  const x = C.social && C.social.x ? String(C.social.x).replace(/\/+$/, "").split("/").pop() : "";
  const ld = index ? schemaFor(file, html) : null;
  const lines = [
    "<!-- seo:start · written by _tools/seo.mjs from assets/js/config.js; edits inside this block are overwritten -->",
    `<meta name="robots" content="${index ? "index, follow, max-image-preview:large" : "noindex, follow"}">`,
    index ? `<link rel="canonical" href="${esc(url)}">` : "",
    SITE.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(SITE.googleSiteVerification)}">` : "",
    SITE.bingSiteVerification ? `<meta name="msvalidate.01" content="${esc(SITE.bingSiteVerification)}">` : "",
    `<meta name="theme-color" content="${esc(SITE.themeColor || "#ffffff")}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(BRAND)}">`,
    `<meta property="og:locale" content="${esc(SITE.locale || "en_IN")}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    index ? `<meta property="og:url" content="${esc(url)}">` : "",
    `<meta property="og:image" content="${esc(img)}">`,
    /\.jpe?g$/i.test(img) ? `<meta property="og:image:type" content="image/jpeg">` : /\.png$/i.test(img) ? `<meta property="og:image:type" content="image/png">` : "",
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(imgAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    x ? `<meta name="twitter:site" content="@${esc(x)}">` : "",
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    `<meta name="twitter:image" content="${esc(img)}">`,
    `<meta name="twitter:image:alt" content="${esc(imgAlt)}">`,
    `<link rel="icon" href="${R}favicon.ico" sizes="16x16 32x32 48x48">`,
    `<link rel="icon" type="image/png" sizes="192x192" href="${R}assets/img/brand/icon-192.png">`,
    `<link rel="apple-touch-icon" href="${R}assets/img/brand/apple-touch-icon.png">`,
    `<link rel="manifest" href="${R}site.webmanifest">`,
    ld ? `<script type="application/ld+json">${jsonLd(ld)}</script>` : "",
    "<!-- seo:end -->",
  ];
  return lines.filter(Boolean).join("\n");
}

/* Tags this tool manages. Removed wherever they are in <head>, then written once in the block. */
const MANAGED = [
  /\n?<!-- seo:start[\s\S]*?<!-- seo:end -->/g,
  /\n?<link rel="(?:canonical|icon|apple-touch-icon|manifest)"[^>]*>/g,
  /\n?<meta (?:property="og:|name="twitter:)[^>]*>/g,
  /\n?<meta name="(?:robots|theme-color|google-site-verification|msvalidate\.01)"[^>]*>/g,
  /\n?<script type="application\/ld\+json">[\s\S]*?<\/script>/g,
];

function versioned(html) {
  return html.replace(/(assets\/[\w\-./]+?\.(?:css|js|webp|png|jpe?g|svg|woff2))\?v=[0-9a-f]+/g, (m, rel) =>
    exists(rel) ? `${rel}?v=${hash(fs.readFileSync(path.join(DIR, rel))).slice(0, 8)}` : m
  );
}

function buildPage(file) {
  let html = read(file);
  const key = attr(html, /<html[^>]*\sdata-page="([^"]*)"/) || "";
  let R = attr(html, /<html[^>]*\sdata-root="([^"]*)"/) || "";
  if (file === "404.html" && R !== BASE_PATH) {
    html = rebase(html, R, BASE_PATH);
    R = BASE_PATH;
  }

  // <head>: replace the managed tags with a fresh block after the description.
  let [head, body] = [html.slice(0, html.indexOf("</head>")), html.slice(html.indexOf("</head>"))];
  for (const re of MANAGED) head = head.replace(re, "");
  const anchor = head.match(/<meta name="description" content="[^"]*">/);
  if (!anchor) error(file, "has no <meta name=\"description\"> tag");
  const at = anchor ? anchor.index + anchor[0].length : head.indexOf("</title>") + 8;
  head = head.slice(0, at) + "\n" + seoBlock(file, html, R) + head.slice(at);
  if (!/assets\/js\/layout\.js/.test(head)) {
    head = head.replace(/(<script defer src="([^"]*?)assets\/js\/main\.js[^"]*"><\/script>)/, '<script defer src="$2assets/js/layout.js?v=0"></script>\n$1');
  }

  // Header and footer: plain HTML from the same builder main.js uses.
  const L = LAYOUT.create(C, R, key);
  // The announcement bar sits before the header in the HTML, so it does not push the page down on load.
  const bar = L.announcement();
  body = body.replace(/<!-- announce -->[\s\S]*?<!-- \/announce -->\n?/, "");
  if (bar) {
    const hide = '<script>(function(s){try{var b=s.previousElementSibling;if(sessionStorage.getItem("announce-dismissed")===b.getAttribute("data-announce"))b.remove()}catch(e){}})(document.currentScript)</script>';
    body = body.replace(/<header class="site-header" id="site-header">/, (m) => `<!-- announce -->${bar}${hide}<!-- /announce -->\n${m}`);
  }
  body = body
    .replace(/<header class="site-header" id="site-header">[\s\S]*?<\/header>/, () => `<header class="site-header" id="site-header">${L.header()}</header>`)
    .replace(/<footer class="site-footer" id="site-footer">[\s\S]*?<\/footer>/, () => `<footer class="site-footer" id="site-footer">${L.footer()}</footer>`);

  html = versioned(head + body);
  if (html !== read(file)) fs.writeFileSync(path.join(DIR, file), html);
}

/* ------------------------------------------------------------ site files */
function writeSiteFiles() {
  // lastmod moves only when a page's title, description or main content changes.
  const stateFile = "_tools/lastmod.json";
  const state = exists(stateFile) ? JSON.parse(read(stateFile)) : {};
  const indexable = pageFiles.filter((f) => !NOINDEX.has(f));
  const urls = indexable.map((file) => {
    const html = read(file);
    const h = hash([titleOf(html), descOf(html), mainOf(html).replace(/\?v=[0-9a-f]+/g, "")].join("\n"));
    if (!state[file] || state[file].hash !== h) state[file] = { hash: h, lastmod: today() };
    return `  <url>\n    <loc>${esc(pageUrl(file))}</loc>\n    <lastmod>${state[file].lastmod}</lastmod>\n  </url>`;
  });
  for (const f of Object.keys(state)) if (!indexable.includes(f)) delete state[f];
  fs.writeFileSync(path.join(DIR, stateFile), JSON.stringify(state, null, 2) + "\n");

  fs.writeFileSync(
    path.join(DIR, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`
  );

  const projectSite = BASE_PATH !== "/";
  fs.writeFileSync(
    path.join(DIR, "robots.txt"),
    [
      "# Written by _tools/seo.mjs from site.url in assets/js/config.js.",
      ...(projectSite
        ? [
            `# Search engines read robots.txt only at the root of a domain (${siteUrl.origin}/robots.txt).`,
            `# While this site lives under ${BASE_PATH}, this copy is not read: submit the sitemap`,
            "# in Google Search Console instead. With a custom domain it takes effect as it is.",
          ]
        : []),
      "User-agent: *",
      "Allow: /",
      "",
      `Sitemap: ${BASE}sitemap.xml`,
      "",
    ].join("\n")
  );

  const manifest = {
    name: BRAND,
    short_name: (C.brand && C.brand.shortName) || BRAND,
    description: (C.brand && C.brand.tagline) || "",
    start_url: "./",
    scope: "./",
    display: "browser",
    background_color: "#ffffff",
    theme_color: SITE.themeColor || "#ffffff",
    icons: [
      { src: "assets/img/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "assets/img/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
  fs.writeFileSync(path.join(DIR, "site.webmanifest"), JSON.stringify(manifest, null, 2) + "\n");
}

/* ------------------------------------------------------------ checks */
const idCache = new Map();
function idsOf(rel) {
  if (!idCache.has(rel)) idCache.set(rel, new Set([...read(rel).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return idCache.get(rel);
}

/* Maps a link on a page to a file in this folder, or null for external links. */
function localTarget(raw, file) {
  if (!raw || /^(?:mailto:|tel:|data:|javascript:)/i.test(raw)) return null;
  let u;
  try {
    u = new URL(decode(raw), pageUrl(file));
  } catch {
    return { bad: "not a valid URL" };
  }
  if (u.origin !== siteUrl.origin) return null;
  if (!u.pathname.startsWith(BASE_PATH)) return { bad: `points outside the site (${u.pathname})` };
  let rel = decodeURIComponent(u.pathname.slice(BASE_PATH.length));
  if (rel === "" || rel.endsWith("/")) rel += "index.html";
  return { rel, frag: decodeURIComponent(u.hash.slice(1)) };
}

const SPRITE = new Set([...read("assets/js/icons.js").matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));

function checkLinks(file, html) {
  // Icons are <use href="#i-name"> references to the sprite in assets/js/icons.js.
  for (const name of new Set([...html.matchAll(/<use href="#([^"]+)"/g)].map((m) => m[1]))) {
    if (!SPRITE.has(name)) error(file, `icon #${name} is not in assets/js/icons.js`);
  }
  html = html.replace(/<use href="[^"]*"/g, "<use");
  const refs = [];
  for (const m of html.matchAll(/\s(href|src|data-viewer)="([^"]*)"/g)) {
    for (const p of m[1] === "data-viewer" ? m[2].split(",") : [m[2]]) refs.push(p.trim());
  }
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) for (const p of m[1].split(",")) refs.push(p.trim().split(/\s+/)[0]);
  for (const m of html.matchAll(/<meta (?:property="og:image"|name="twitter:image") content="([^"]*)"/g)) refs.push(m[1]);
  let count = 0;
  for (const raw of new Set(refs)) {
    if (raw === "#" || raw === "") continue;
    const t = localTarget(raw, file);
    if (!t) continue;
    count++;
    if (t.bad) error(file, `link "${raw}" ${t.bad}`);
    else if (!exists(t.rel)) error(file, `broken link "${raw}" (no file ${t.rel})`);
    else if (t.frag && t.rel.endsWith(".html") && !idsOf(t.rel).has(t.frag)) error(file, `link "${raw}" points to #${t.frag}, which is not on ${t.rel}`);
  }
  return count;
}

function checkPage(file, seen) {
  const html = read(file);
  const title = titleOf(html);
  const desc = descOf(html);
  const index = !NOINDEX.has(file);

  if (!/<html lang="[a-z]{2}/.test(html)) error(file, "<html> has no lang attribute");
  if (!title) error(file, "no <title>");
  else if (title.length > TITLE_MAX) warn(file, `title is ${title.length} characters (search results show about ${TITLE_MAX})`);
  if (!desc) error(file, "no meta description");
  else if (index && (desc.length < DESC_MIN || desc.length > DESC_MAX)) warn(file, `description is ${desc.length} characters (aim for ${DESC_MIN}–${DESC_MAX})`);
  for (const [kind, value] of [["title", title], ["description", desc]]) {
    if (!value) continue;
    const k = kind + ":" + value;
    if (seen.has(k)) error(file, `same ${kind} as ${seen.get(k)}`);
    else seen.set(k, file);
  }

  const robots = attr(html, /<meta name="robots" content="([^"]*)"/) || "";
  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/);
  if (index) {
    if (/noindex/.test(robots)) error(file, "is marked noindex but should be indexed");
    if (canonical !== pageUrl(file)) error(file, `canonical is ${canonical || "missing"}, expected ${pageUrl(file)}`);
    if (attr(html, /<meta property="og:url" content="([^"]*)"/) !== canonical) error(file, "og:url does not match the canonical URL");
  } else if (!/noindex/.test(robots)) error(file, "should carry a noindex robots tag");
  for (const tag of ["og:title", "og:description", "og:image", "og:image:alt"]) {
    if (!new RegExp(`<meta property="${tag}" content="[^"]+"`).test(html)) error(file, `missing ${tag}`);
  }
  for (const tag of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
    if (!new RegExp(`<meta name="${tag}" content="[^"]+"`).test(html)) error(file, `missing ${tag}`);
  }
  if (SITE.googleSiteVerification && !/<meta name="google-site-verification"/.test(html)) error(file, "missing the Google verification tag");

  // Headings: one h1, and no skipped levels on the way down (h2 → h4).
  const body = html.slice(html.indexOf("<body"));
  const levels = [...body.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  const h1s = levels.filter((l) => l === 1).length;
  if (h1s !== 1) error(file, `has ${h1s} <h1> headings (expected 1)`);
  if (levels[0] !== 1) error(file, `first heading is <h${levels[0]}>, not <h1>`);
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1] + 1) {
      error(file, `heading jumps from <h${levels[i - 1]}> to <h${levels[i]}>`);
      break;
    }
  }

  // Images: every <img> has an alt attribute; alt="" is allowed for decoration only.
  let decorative = 0;
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    const alt = attr(m[0], /\salt="([^"]*)"/);
    if (alt === undefined) error(file, `image without alt text: ${m[0].slice(0, 90)}`);
    else if (!alt.trim()) decorative++;
    if (!/\swidth="\d+"/.test(m[0]) || !/\sheight="\d+"/.test(m[0])) warn(file, `image without width and height (can shift the layout): ${m[0].slice(0, 90)}`);
  }

  // Structured data: valid JSON with schema.org types and absolute URLs.
  const types = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try {
      data = JSON.parse(m[1]);
    } catch (e) {
      error(file, `structured data is not valid JSON (${e.message})`);
      continue;
    }
    if (data["@context"] !== "https://schema.org") error(file, "structured data has no https://schema.org @context");
    for (const node of data["@graph"] || [data]) {
      if (!node["@type"]) error(file, "structured data node without @type");
      types.push(node["@type"]);
      if (node["@type"] === "BreadcrumbList") {
        node.itemListElement.forEach((it, i) => {
          if (it.position !== i + 1) error(file, "breadcrumb positions are not 1, 2, 3…");
          if (!String(it.item).startsWith(BASE)) error(file, `breadcrumb URL ${it.item} is not under ${BASE}`);
          if (!it.name) error(file, "breadcrumb item without a name");
        });
        if (node.itemListElement.at(-1).item !== pageUrl(file)) error(file, "last breadcrumb is not this page");
      }
      if (node["@type"] === "SoftwareApplication" && (node.aggregateRating || node.review)) error(file, "SoftwareApplication must not carry ratings or reviews without real ones");
    }
  }
  if (index && /<nav class="breadcrumb"/.test(html) && !types.includes("BreadcrumbList")) error(file, "shows breadcrumbs but has no BreadcrumbList");

  const links = checkLinks(file, html);
  return { file, title, desc, h1s, headings: levels.length, images: (html.match(/<img\b/g) || []).length, decorative, links, types };
}

function checkSiteFiles() {
  const xml = read("sitemap.xml");
  if (!/^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(xml)) error("sitemap.xml", "header or namespace is wrong");
  if (!/<\/urlset>\s*$/.test(xml)) error("sitemap.xml", "is not closed");
  const urls = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>\s*<\/url>/g)];
  if (urls.length !== (xml.match(/<url>/g) || []).length) error("sitemap.xml", "has a <url> entry without a valid <loc> and <lastmod>");
  const locs = urls.map((m) => decode(m[1]));
  if (new Set(locs).size !== locs.length) error("sitemap.xml", "lists a URL twice");
  for (const loc of locs) {
    if (!loc.startsWith(BASE)) error("sitemap.xml", `${loc} is not under ${BASE}`);
    const t = localTarget(loc, "index.html");
    if (!t || t.bad || !exists(t.rel)) error("sitemap.xml", `${loc} does not match a page`);
    else if (NOINDEX.has(t.rel)) error("sitemap.xml", `${loc} is a noindex page`);
    if (/sign-in|login|admin|dashboard|patient\/|records?\//i.test(loc.slice(BASE.length))) error("sitemap.xml", `${loc} looks like an application URL`);
  }
  for (const f of pageFiles.filter((f) => !NOINDEX.has(f))) if (!locs.includes(pageUrl(f))) error("sitemap.xml", `${f} is missing`);

  const robots = read("robots.txt");
  if (!robots.includes(`Sitemap: ${BASE}sitemap.xml`)) error("robots.txt", "has no Sitemap line for this site.url");
  if (/^Disallow:\s*\/\s*$/m.test(robots)) error("robots.txt", "blocks the whole site");

  try {
    const m = JSON.parse(read("site.webmanifest"));
    for (const i of m.icons) if (!exists(i.src)) error("site.webmanifest", `icon ${i.src} is missing`);
  } catch (e) {
    error("site.webmanifest", `is not valid JSON (${e.message})`);
  }
  for (const f of ["favicon.ico", "assets/img/brand/icon-192.png", "assets/img/brand/apple-touch-icon.png", SITE.socialImage || "assets/img/og-image.jpg"]) {
    if (!exists(f)) error(f, "is missing");
  }
  return locs.length;
}

/* ------------------------------------------------------------ run */
if (!CHECK_ONLY) {
  for (const f of pageFiles) buildPage(f);
  writeSiteFiles();
}
const seen = new Map();
const report = pageFiles.map((f) => checkPage(f, seen));
const inSitemap = checkSiteFiles();

console.log(`\nSite address: ${BASE}${CHECK_ONLY ? "  (check only)" : ""}\n`);
for (const r of report) {
  const flag = NOINDEX.has(r.file) ? "noindex" : "index  ";
  console.log(`${flag}  ${r.file.padEnd(17)} title ${String(r.title.length).padStart(2)} · desc ${String(r.desc.length).padStart(3)} · h1 ${r.h1s} · headings ${String(r.headings).padStart(2)} · images ${String(r.images).padStart(2)} (${r.decorative} decorative) · links ${String(r.links).padStart(3)} · ${r.types.join(", ") || "no structured data"}`);
}
console.log(`\nsitemap.xml: ${inSitemap} URLs · robots.txt · site.webmanifest`);
for (const w of warnings) console.log(`  ! ${w}`);
for (const e of errors) console.log(`  ✖ ${e}`);
console.log(errors.length ? `\n${errors.length} error(s).` : "\nNo errors.");
process.exit(errors.length ? 1 : 0);
