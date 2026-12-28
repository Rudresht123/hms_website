/* ==========================================================================
   CareNexa HMS website — header, mobile menu and footer markup
   --------------------------------------------------------------------------
   One source for this markup, used in two places so it is always identical:
   - _tools/seo.mjs writes the header and footer into every HTML page, so
     search engines and visitors without JavaScript get real links;
   - main.js builds them in the browser only if a page does not contain them,
     and always builds the mobile menu.
   Plain JavaScript, no dependencies. Reads window.SITE_CONFIG (config.js).
   ========================================================================== */
(function (root) {
  "use strict";

  /* C: SITE_CONFIG · ROOT: path prefix to the site root ("" on top-level pages)
     PAGE: the page key from <html data-page>, used to mark the current link */
  function create(C, ROOT, PAGE) {
    C = C || {};
    ROOT = ROOT || "";
    PAGE = PAGE || "";
    function url(path) {
      return /^(https?:|mailto:|tel:|#)/.test(path) ? path : ROOT + path;
    }
    function esc(value) {
      return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    function icon(name, cls) {
      return '<svg class="icon' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
    }
    function brandName() {
      return (C.brand && C.brand.name) || "CareNexa HMS";
    }
    function logoMarkup(height) {
      var b = C.brand || {};
      return (
        '<picture><source srcset="' + url(b.logo || "assets/img/brand/logo.webp") + '" type="image/webp">' +
        '<img src="' + url(b.logoFallback || "assets/img/brand/logo.png") + '" width="' + (b.logoWidth || 421) +
        '" height="' + (b.logoHeight || 90) + '" alt="' + esc(brandName()) + '"' + (height ? ' style="height:' + height + 'px"' : "") +
        "></picture>"
      );
    }
    var statusLabel = { "in-development": "In development", planned: "Planned" };
    var statusClass = { "in-development": "badge--dev", planned: "badge--planned" };

    /* ----------------------------------------------------------- header */
    var NAV = [
      { label: "Home", href: "index.html", key: "home" },
      { label: "Product", href: "product.html", key: "product" },
      { label: "Modules", href: "modules.html", key: "modules", mega: "modules" },
      { label: "Solutions", href: "solutions.html", key: "solutions", mega: "solutions" },
      { label: "Security", href: "security.html", key: "security" },
      { label: "Pricing", href: "pricing.html", key: "pricing" },
      { label: "Resources", href: "resources.html", key: "resources" },
    ];

    function megaItem(href, ico, name, summary, i) {
      return (
        '<a class="mega-item" style="--i:' + i + '" href="' + url(href) + '">' +
        '<span class="mega-ico">' + icon(ico) + "</span>" +
        "<span><strong>" + esc(name) + icon("arrow-right") + "</strong><span>" + esc(summary) + "</span></span></a>"
      );
    }

    function modulesMega() {
      var items = (C.modules || [])
        .map(function (m, i) { return megaItem("modules.html#" + m.slug, m.icon, m.name, m.summary, i); })
        .join("");
      var roadmap = (C.roadmap || [])
        .slice(0, 4)
        .map(function (r) {
          return "<li><span>" + esc(r.name) + '</span><span class="badge ' + statusClass[r.status] + '">' + statusLabel[r.status] + "</span></li>";
        })
        .join("");
      return (
        '<div class="container"><div class="mega-card"><div class="mega-main">' +
        '<div class="mega-head"><p class="mega-label">Available modules</p><a class="link" href="' + url("modules.html") + '">View all modules ' + icon("arrow-right") + "</a></div>" +
        '<div class="mega-grid">' + items + "</div></div>" +
        '<div class="mega-aside"><a class="mega-feature" href="' + url("product.html#showcase") + '">' +
        '<div class="mega-feature__img"><img src="' + url("assets/img/web/dashboard-960.webp") + '" width="960" height="600" alt="" loading="lazy"></div>' +
        "<strong>Take the product tour " + icon("arrow-right") + "</strong><span>Every department, shown with sample data.</span></a>" +
        '<div><p class="mega-label" style="margin-bottom:0.6rem">On the roadmap</p><ul class="mega-list">' + roadmap +
        '</ul></div><a class="link" style="margin:0" href="' + url("modules.html#roadmap") + '">Full roadmap ' + icon("arrow-right") + "</a></div></div></div>"
      );
    }

    function solutionsMega() {
      var items = (C.solutions || [])
        .map(function (s, i) { return megaItem("solutions.html#" + s.slug, s.icon, s.name, s.summary, i); })
        .join("");
      var extras = [
        ["Multi-branch management", "solutions.html#multi-branch"],
        ["Mobile applications", "mobile-apps.html"],
        ["Security & access control", "security.html"],
        ["Patient journey", "product.html#journey"],
      ]
        .map(function (e) { return '<li><a href="' + url(e[1]) + '">' + esc(e[0]) + icon("arrow-up-right") + "</a></li>"; })
        .join("");
      return (
        '<div class="container"><div class="mega-card"><div class="mega-main">' +
        '<div class="mega-head"><p class="mega-label">By organization type</p><a class="link" href="' + url("solutions.html") + '">All solutions ' + icon("arrow-right") + "</a></div>" +
        '<div class="mega-grid mega-grid--2">' + items + "</div></div>" +
        '<div class="mega-aside"><a class="mega-feature" href="' + url("solutions.html#multi-branch") + '">' +
        '<div class="mega-feature__img"><img src="' + url("assets/img/web/branches-960.webp") + '" width="960" height="600" alt="" loading="lazy"></div>' +
        "<strong>Run every branch as one " + icon("arrow-right") + "</strong><span>Compare branches from one dashboard.</span></a>" +
        '<div><p class="mega-label" style="margin-bottom:0.6rem">Explore</p><ul class="mega-list">' + extras + "</ul></div></div></div></div>"
      );
    }

    /* Slim bar above the header (C.announcement). data-announce holds the text,
       so a dismissed bar stays hidden until the text changes. */
    function announcement() {
      var a = C.announcement;
      if (!a || !a.text) return "";
      return (
        '<div class="announce" role="region" aria-label="Announcement" data-announce="' + esc(a.text) + '">' +
        '<div class="container announce-inner">' + (a.badge ? '<span class="announce-badge">' + esc(a.badge) + "</span>" : "") +
        '<span class="announce-text">' + esc(a.text) + "</span>" +
        (a.href ? '<a href="' + url(a.href) + '">' + esc(a.linkText || "Learn more") + icon("arrow-right") + "</a>" : "") +
        '<button class="announce-close" type="button" aria-label="Dismiss announcement">' + icon("x") + "</button></div></div>"
      );
    }

    function header() {
      var nav = NAV.map(function (item) {
        var current = item.key === PAGE ? ' aria-current="page"' : "";
        if (!item.mega) return '<a class="nav-link" href="' + url(item.href) + '"' + current + ">" + item.label + "</a>";
        return (
          '<div class="nav-item"><button class="nav-link" type="button" aria-expanded="false" aria-controls="mega-' + item.mega + '" data-mega="' + item.mega + '"' +
          (item.key === PAGE ? ' data-current="true"' : "") + ">" + item.label + icon("chevron-down") + "</button>" +
          '<div class="mega" id="mega-' + item.mega + '" data-mega-panel="' + item.mega + '">' +
          (item.mega === "modules" ? modulesMega() : solutionsMega()) + "</div></div>"
        );
      }).join("");

      return (
        '<div class="container header-inner">' +
        '<a class="brand" href="' + url("index.html") + '" aria-label="' + esc(brandName()) + ' home">' + logoMarkup() + "</a>" +
        '<nav class="primary-nav" aria-label="Main"><span class="nav-indicator" aria-hidden="true"></span>' + nav + "</nav>" +
        '<div class="header-actions">' +
        '<a class="btn btn--ghost btn--sm header-signin" href="' + url("sign-in.html") + '">' + icon("log-in") + "Sign In</a>" +
        '<a class="btn btn--primary btn--sm btn--shine" href="' + url("demo.html") + '">Book a Demo ' + icon("arrow-right", "icon-arrow") + "</a>" +
        '<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-drawer" aria-label="Open menu">' + icon("menu") + "</button>" +
        '</div></div><span class="scroll-progress" aria-hidden="true"></span>'
      );
    }

    function drawer() {
      var di = 0;
      return (
        '<div class="drawer-head"><a href="' + url("index.html") + '" aria-label="' + esc(brandName()) + ' home">' + logoMarkup() + "</a>" +
        '<button class="drawer-close" type="button" aria-label="Close menu">' + icon("x") + "</button></div>" +
        '<div class="drawer-body"><nav class="drawer-nav" aria-label="Mobile">' +
        NAV.map(function (item) {
          var i = di++;
          if (!item.mega) return '<a style="--i:' + i + '" href="' + url(item.href) + '"' + (item.key === PAGE ? ' aria-current="page"' : "") + ">" + item.label + icon("arrow-right") + "</a>";
          var list = (item.mega === "modules" ? C.modules : C.solutions) || [];
          var links = list
            .map(function (m) {
              var href = item.mega === "modules" ? "modules.html#" + m.slug : "solutions.html#" + m.slug;
              return '<a href="' + url(href) + '"><span class="mega-ico">' + icon(m.icon) + "</span>" + esc(m.name) + "</a>";
            })
            .join("");
          return (
            '<details style="--i:' + i + '"><summary>' + item.label + icon("chevron-down") + '</summary><div class="drawer-sub">' + links +
            '<a href="' + url(item.href) + '"><span class="mega-ico">' + icon("arrow-right") + "</span>View all " + item.label.toLowerCase() + "</a></div></details>"
          );
        }).join("") +
        '</nav></div><div class="drawer-foot"><a class="btn btn--primary btn--lg" href="' + url("demo.html") + '">Book a Free Demo ' + icon("arrow-right", "icon-arrow") +
        '</a><a class="btn btn--secondary btn--lg" href="' + url("sign-in.html") + '">' + icon("log-in") + "Sign In</a></div>"
      );
    }

    var SOCIAL_ICONS = {
      linkedin:
        '<path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/>',
      x: '<path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93zm-1.29 19.5h2.04L6.49 3.24H4.3l13.31 17.41z"/>',
      facebook:
        '<path d="M9.1 23.69v-7.98H6.63v-3.67H9.1v-1.58c0-4.08 1.85-5.98 5.86-5.98.4 0 .96.04 1.47.1.39.04.77.11 1.14.2v3.32c-.22-.02-.43-.03-.65-.04-.24 0-.49-.01-.73-.01-.71 0-1.26.1-1.68.31-.28.14-.52.36-.68.62-.26.42-.37 1-.37 1.75v1.3h3.92l-.39 2.1-.29 1.57h-3.24v8.24C19.4 23.24 24 18.18 24 12.04c0-6.63-5.37-12-12-12S0 5.42 0 12.04c0 5.63 3.87 10.35 9.1 11.65z"/>',
      instagram:
        '<path fill="none" stroke="currentColor" stroke-width="2" d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.6" cy="6.4" r="1.3"/>',
      youtube:
        '<path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z"/>',
    };
    var SOCIAL_LABELS = { linkedin: "LinkedIn", x: "X", facebook: "Facebook", instagram: "Instagram", youtube: "YouTube" };

    function contactEntries() {
      var c = C.contact || {};
      var list = [];
      if (c.phone) list.push({ icon: "phone", label: "Phone", action: "Call us", text: c.phone, href: "tel:" + c.phone.replace(/[^\d+]/g, "") });
      if (c.email) list.push({ icon: "mail", label: "Email", action: "Email us", text: c.email, href: "mailto:" + c.email });
      if (c.salesEmail) list.push({ icon: "mail", label: "Sales", text: c.salesEmail, href: "mailto:" + c.salesEmail });
      if (c.supportEmail) list.push({ icon: "life-buoy", label: "Support", text: c.supportEmail, href: "mailto:" + c.supportEmail });
      if (c.whatsapp) list.push({ icon: "message-circle", label: "WhatsApp", text: "Chat on WhatsApp", href: "https://wa.me/" + String(c.whatsapp).replace(/\D/g, "") });
      if (c.address) list.push({ icon: "map-pin", label: "Office", text: c.address });
      if (c.supportHours) list.push({ icon: "clock", label: "Hours", text: c.supportHours });
      return list;
    }


    function footer() {
      var b = C.brand || {};
      var mods = (C.modules || []).map(function (m) { return [m.name, "modules.html#" + m.slug]; });
      var contacts = contactEntries()
        .filter(function (c) { return c.label !== "Hours"; })
        .map(function (c) {
          return c.href
            ? '<li><a href="' + esc(c.href) + '"' + (/^https?:/.test(c.href) ? ' rel="noopener" target="_blank"' : "") + ">" + icon(c.icon) + "<span>" + esc(c.text).replace("@", "<wbr>@") + "</span></a></li>"
            : "<li><span>" + icon(c.icon) + esc(c.text) + "</span></li>";
        })
        .join("");
      var support = [["Contact support", "contact.html?topic=support"], ["Sign in to your workspace", "sign-in.html"], ["Request a quote", "demo.html"]];
      var cols = [
        ["Product", [["Product overview", "product.html"], ["Platform tour", "product.html#showcase"], ["Mobile apps", "mobile-apps.html"], ["Security", "security.html"], ["Pricing", "pricing.html"]]],
        ["Modules", mods],
        ["Solutions", (C.solutions || []).map(function (s) { return [s.name, "solutions.html#" + s.slug]; })],
        ["Company", [["About us", "about.html"], ["Contact us", "contact.html"], ["Book a demo", "demo.html"]]],
        ["Resources", [["Resource center", "resources.html"], ["FAQ", "resources.html#faq"], ["Product roadmap", "modules.html#roadmap"], ["Patient journey", "product.html#journey"]]],
        ["Support", support],
      ];
      var social = C.social || {};
      var socials = Object.keys(SOCIAL_ICONS)
        .filter(function (k) { return social[k]; })
        .map(function (k) {
          return '<a href="' + esc(social[k]) + '" rel="noopener" target="_blank" aria-label="' + SOCIAL_LABELS[k] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + SOCIAL_ICONS[k] + "</svg></a>";
        })
        .join("");
      var light =
        '<picture><source srcset="' + url(b.logoLight || "assets/img/brand/logo-light.webp") + '" type="image/webp"><img src="' +
        url(b.logoLightFallback || "assets/img/brand/logo-light.png") + '" width="' + (b.logoWidth || 421) + '" height="' + (b.logoHeight || 90) +
        '" alt="' + esc(brandName()) + '" loading="lazy"></picture>';
      var trust = [
        ["database", "Isolated database per organization"],
        ["shield-check", "Role-based access control"],
        ["archive-restore", "Encrypted, scheduled backups"],
        ["smartphone", "Staff & patient mobile apps"],
      ]
        .map(function (t) { return "<span>" + icon(t[0]) + esc(t[1]) + "</span>"; })
        .join("");


      return (
        '<div class="container"><div class="footer-top"><div class="footer-brand">' +
        '<a href="' + url("index.html") + '" aria-label="' + esc(brandName()) + ' home">' + light + "</a>" +
        "<p>" + esc(b.tagline || "") + "</p></div>" +
        '<div class="footer-trust">' + trust + "</div></div>" +
        '<div class="footer-cols">' +
        cols.map(function (col) {
          return (
            '<nav class="footer-col" aria-label="' + col[0] + '"><h2>' + col[0] + "</h2><ul>" +
            col[1].map(function (l) { return '<li><a href="' + url(l[1]) + '">' + esc(l[0]) + "</a></li>"; }).join("") +
            (col[0] === "Support" && contacts ? '</ul><ul class="footer-contact" style="margin-top:1.1rem">' + contacts : "") +
            "</ul></nav>"
          );
        }).join("") +
        '</div><div class="footer-bottom"><span>© <span data-year>' + new Date().getFullYear() + "</span> " + esc(brandName()) + ". All rights reserved.</span>" +
        '<div class="footer-legal"><a href="' + url("privacy.html") + '">Privacy Policy</a><a href="' + url("terms.html") + '">Terms and Conditions</a><a href="' + url("contact.html") + '">Contact</a></div>' +
        (socials ? '<div class="socials">' + socials + "</div>" : "") +
        '</div></div><p class="footer-wordmark" aria-hidden="true">' + esc((b.shortName || brandName().split(" ")[0])) + "</p>"
      );
    }

    return { announcement: announcement, header: header, drawer: drawer, footer: footer, contactEntries: contactEntries };
  }

  root.SITE_LAYOUT = { create: create };
})(typeof window !== "undefined" ? window : this);
