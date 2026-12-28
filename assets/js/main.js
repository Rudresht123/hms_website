/* ==========================================================================
   CareNexa HMS website — behaviour
   Plain JavaScript, no dependencies. Reads window.SITE_CONFIG (config.js).
   ========================================================================== */
(function () {
  "use strict";

  var C = window.SITE_CONFIG || {};
  var doc = document.documentElement;
  var ROOT = doc.getAttribute("data-root") || "";
  var PAGE = doc.getAttribute("data-page") || "";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------- helpers */
  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }
  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }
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

  /* Header, mobile menu and footer markup (assets/js/layout.js) */
  var LAYOUT = window.SITE_LAYOUT ? window.SITE_LAYOUT.create(C, ROOT, PAGE) : null;
  function contactEntries() {
    return LAYOUT ? LAYOUT.contactEntries() : [];
  }

  function renderAnnouncement(header) {
    var a = C.announcement;
    // Pages ship with the bar in the HTML; an inline script removes it before
    // first paint if the visitor dismissed it earlier in this session.
    var bar = $(".announce");
    if (!bar) {
      if (!a || !a.text || !LAYOUT) return;
      try {
        if (window.sessionStorage.getItem("announce-dismissed") === a.text) return;
      } catch (e) {}
      header.insertAdjacentHTML("beforebegin", LAYOUT.announcement());
      bar = $(".announce");
    }
    var key = bar.getAttribute("data-announce") || "";
    $(".announce-close", bar).addEventListener("click", function () {
      bar.remove();
      try { window.sessionStorage.setItem("announce-dismissed", key); } catch (e) {}
    });
  }


  function renderHeader() {
    var header = $("#site-header");
    if (!header) return;
    // Pages ship with the header already in the HTML (written by _tools/seo.mjs);
    // it is built here only if a page does not contain it.
    if (!$(".primary-nav", header) && LAYOUT) header.innerHTML = LAYOUT.header();
    if (!$(".primary-nav", header)) return;

    renderAnnouncement(header);

    initMegaMenus(header);
    initNavIndicator(header);
    initHeaderScroll(header);
    if (!LAYOUT) return;

    var backdrop = document.createElement("div");
    backdrop.className = "drawer-backdrop";
    var drawer = document.createElement("div");
    drawer.className = "drawer";
    drawer.id = "mobile-drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-label", "Menu");
    drawer.innerHTML = LAYOUT.drawer();
    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
    initDrawer(header, drawer, backdrop);
  }

  function initNavIndicator(header) {
    var nav = $(".primary-nav", header);
    var ind = $(".nav-indicator", header);
    if (!nav || !ind) return;
    // The nav is not positioned (so mega menus span the header), so the indicator
    // is placed relative to the header using measured rectangles.
    var current = null;
    function moveTo(el) {
      current = el;
      if (!el) {
        nav.classList.remove("has-indicator");
        return;
      }
      var h = header.getBoundingClientRect();
      var r = el.getBoundingClientRect();
      ind.style.setProperty("--x", r.left - h.left + "px");
      ind.style.setProperty("--y", r.top - h.top + "px");
      ind.style.setProperty("--w", r.width + "px");
      ind.style.setProperty("--h", r.height + "px");
      nav.classList.add("has-indicator");
    }
    function refresh() { if (current) moveTo(current); }
    header.addEventListener("transitionend", function (e) { if (e.target === header) refresh(); });
    window.addEventListener("resize", refresh);
    function openLink() {
      return $('.nav-link[aria-expanded="true"]', nav);
    }
    $$(".nav-link", nav).forEach(function (link) {
      link.addEventListener("mouseenter", function () { moveTo(link); });
      link.addEventListener("focus", function () { moveTo(link); });
    });
    nav.addEventListener("mouseleave", function () {
      setTimeout(function () { moveTo(openLink()); }, 30);
    });
    header.addEventListener("megachange", function () { moveTo(openLink()); });
  }

  function initMegaMenus(header) {
    var triggers = $$("[data-mega]", header);
    var hoverTimer;
    var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    function changed() {
      header.classList.toggle("has-open", triggers.some(function (t) { return t.getAttribute("aria-expanded") === "true"; }));
      header.dispatchEvent(new CustomEvent("megachange"));
    }
    function close(trigger, restoreFocus) {
      var panel = document.getElementById(trigger.getAttribute("aria-controls"));
      trigger.setAttribute("aria-expanded", "false");
      panel.classList.remove("is-open");
      if (restoreFocus) trigger.focus();
    }
    function closeAll(except) {
      triggers.forEach(function (t) {
        if (t !== except && t.getAttribute("aria-expanded") === "true") close(t);
      });
    }
    function open(trigger) {
      closeAll(trigger);
      trigger.setAttribute("aria-expanded", "true");
      document.getElementById(trigger.getAttribute("aria-controls")).classList.add("is-open");
      changed();
    }
    triggers.forEach(function (trigger) {
      var panel = document.getElementById(trigger.getAttribute("aria-controls"));
      trigger.addEventListener("click", function () {
        if (trigger.getAttribute("aria-expanded") === "true") close(trigger);
        else open(trigger);
        changed();
      });
      if (canHover) {
        [trigger, panel].forEach(function (el) {
          el.addEventListener("mouseenter", function () {
            clearTimeout(hoverTimer);
            hoverTimer = setTimeout(function () { open(trigger); }, 90);
          });
          el.addEventListener("mouseleave", function () {
            clearTimeout(hoverTimer);
            hoverTimer = setTimeout(function () {
              close(trigger);
              changed();
            }, 180);
          });
        });
      }
      panel.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          close(trigger, true);
          changed();
        }
      });
      panel.addEventListener("focusout", function (e) {
        if (e.relatedTarget && !panel.contains(e.relatedTarget) && e.relatedTarget !== trigger) {
          close(trigger);
          changed();
        }
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      triggers.forEach(function (t) {
        if (t.getAttribute("aria-expanded") === "true") close(t, true);
      });
      changed();
    });
    document.addEventListener("click", function (e) {
      if (!header.contains(e.target)) {
        closeAll(null);
        changed();
      }
    });
  }

  function initDrawer(header, drawer, backdrop) {
    var toggle = $(".menu-toggle", header);
    var closeBtn = $(".drawer-close", drawer);
    function set(open) {
      toggle.setAttribute("aria-expanded", String(open));
      drawer.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      doc.classList.toggle("nav-locked", open);
      if (open) setTimeout(function () { closeBtn.focus(); }, 60);
      else toggle.focus();
    }
    toggle.addEventListener("click", function () { set(true); });
    closeBtn.addEventListener("click", function () { set(false); });
    backdrop.addEventListener("click", function () { set(false); });
    drawer.addEventListener("click", function (e) {
      if (e.target.closest("a")) set(false);
    });
    drawer.addEventListener("keydown", function (e) {
      if (e.key === "Escape") set(false);
      if (e.key !== "Tab") return;
      var f = $$("a, button, summary", drawer).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1100 && drawer.classList.contains("is-open")) set(false);
    });
  }

  function initHeaderScroll(header) {
    var bar = $(".scroll-progress", header);
    var ticking = false;
    function update() {
      var y = window.scrollY;
      header.classList.toggle("is-scrolled", y > 12);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.setProperty("--progress", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      ticking = false;
    }
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  /* ----------------------------------------------------------- footer */
  function renderFooter() {
    var footer = $("#site-footer");
    // Pages ship with the footer already in the HTML (written by _tools/seo.mjs).
    if (!footer || $(".footer-cols", footer) || !LAYOUT) return;
    footer.innerHTML = LAYOUT.footer();
  }

  /* ----------------------------------------------------------- reveal */
  function initReveal() {
    $$("[data-reveal-stagger]").forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (child, i) {
        child.setAttribute("data-reveal", "");
        child.style.setProperty("--delay", Math.min(i * 70, 420) + "ms");
      });
    });
    var items = $$("[data-reveal]");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    items.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------- tabs */
  function initTabs() {
    $$("[data-tabs]").forEach(function (wrap) {
      var tabs = $$('[role="tab"]', wrap).filter(function (t) { return t.closest("[data-tabs]") === wrap; });
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute("aria-selected", String(on));
          t.tabIndex = on ? 0 : -1;
          var panel = document.getElementById(t.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
        wrap.dispatchEvent(new CustomEvent("tabchange", { detail: { tab: tab, index: tabs.indexOf(tab) } }));
      }
      tabs.forEach(function (tab, i) {
        tab.tabIndex = tab.getAttribute("aria-selected") === "true" ? 0 : -1;
        tab.addEventListener("click", function () { select(tab); });
        tab.addEventListener("keydown", function (e) {
          var next;
          if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(i + 1) % tabs.length];
          else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(i - 1 + tabs.length) % tabs.length];
          else if (e.key === "Home") next = tabs[0];
          else if (e.key === "End") next = tabs[tabs.length - 1];
          if (next) {
            e.preventDefault();
            select(next, true);
            next.scrollIntoView({ block: "nearest", inline: "nearest" });
          }
        });
      });
      wrap.selectTab = select;
      wrap.tabs = tabs;
    });
  }

  /* ----------------------------------------------------------- screenshot viewer */
  function initViewer() {
    var triggers = $$("[data-viewer]");
    if (!triggers.length || typeof HTMLDialogElement !== "function") return;
    var dialog = document.createElement("dialog");
    dialog.className = "viewer";
    dialog.setAttribute("aria-label", "Screenshot preview");
    dialog.innerHTML =
      '<div class="viewer-bar"><strong data-viewer-title></strong>' +
      '<button class="icon-btn" type="button" data-zoom="out" aria-label="Zoom out">' + icon("zoom-out") + "</button>" +
      '<button class="icon-btn" type="button" data-zoom="in" aria-label="Zoom in">' + icon("zoom-in") + "</button>" +
      '<button class="icon-btn" type="button" data-close aria-label="Close preview">' + icon("x") + "</button></div>" +
      '<div class="viewer-body" tabindex="0"></div>';
    document.body.appendChild(dialog);
    var body = $(".viewer-body", dialog);
    var zoomIn = $('[data-zoom="in"]', dialog);
    var zoomOut = $('[data-zoom="out"]', dialog);

    function setZoom(on) {
      body.classList.toggle("is-zoomed", on);
      zoomIn.disabled = on;
      zoomOut.disabled = !on;
    }
    triggers.forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var srcs = trigger.getAttribute("data-viewer").split(",");
        var phones = trigger.getAttribute("data-viewer-kind") === "phones";
        $("[data-viewer-title]", dialog).textContent = trigger.getAttribute("data-viewer-title") || "Screenshot";
        body.className = "viewer-body" + (phones ? " viewer-body--phones" : "");
        var alts = (trigger.getAttribute("data-viewer-alt") || "").split("|");
        body.innerHTML = srcs
          .map(function (s, i) {
            return '<img src="' + url(s.trim()) + '" alt="' + esc(alts[i] || alts[0] || "") + '">';
          })
          .join("");
        setZoom(false);
        dialog.showModal();
        body.scrollTo(0, 0);
      });
    });
    zoomIn.addEventListener("click", function () { setZoom(true); });
    zoomOut.addEventListener("click", function () { setZoom(false); });
    body.addEventListener("click", function (e) {
      if (e.target.tagName !== "IMG") return;
      var rect = e.target.getBoundingClientRect();
      var fx = (e.clientX - rect.left) / rect.width;
      var fy = (e.clientY - rect.top) / rect.height;
      var zoomed = !body.classList.contains("is-zoomed");
      setZoom(zoomed);
      if (zoomed) {
        window.requestAnimationFrame(function () {
          body.scrollTo({ left: fx * body.scrollWidth - body.clientWidth / 2, top: fy * body.scrollHeight - body.clientHeight / 2 });
        });
      }
    });
    $("[data-close]", dialog).addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  /* ----------------------------------------------------------- ecosystem */
  function initEcosystem() {
    var eco = $("[data-eco]");
    if (!eco) return;
    var diagram = $(".eco-diagram", eco);
    var svg = $(".eco-flows", eco);
    var nodes = $$(".eco-node", eco);
    var flows = JSON.parse($("[data-eco-flows]", eco).textContent);
    var pos = {};
    nodes.forEach(function (n) {
      pos[n.getAttribute("data-dept")] = [parseFloat(n.getAttribute("data-x")), parseFloat(n.getAttribute("data-y"))];
    });
    var interacted = false;
    var timer;

    function select(id) {
      diagram.classList.add("has-active");
      var targets = (flows[id] || []).map(function (f) { return f.to; });
      nodes.forEach(function (n) {
        var d = n.getAttribute("data-dept");
        n.setAttribute("aria-pressed", String(d === id));
        n.classList.toggle("is-linked", targets.indexOf(d) > -1);
      });
      $$("[data-eco-panel]", eco).forEach(function (p) {
        p.hidden = p.getAttribute("data-eco-panel") !== id;
      });
      var from = pos[id];
      svg.innerHTML = targets
        .map(function (t) {
          var to = pos[t];
          var mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2;
          var cx = mx + (50 - mx) * 0.6, cy = my + (50 - my) * 0.6;
          return '<path class="eco-flow" d="M' + from[0] + " " + from[1] + " Q" + cx.toFixed(2) + " " + cy.toFixed(2) + " " + to[0] + " " + to[1] + '"/>';
        })
        .join("");
    }
    nodes.forEach(function (n) {
      n.addEventListener("click", function () {
        interacted = true;
        clearInterval(timer);
        select(n.getAttribute("data-dept"));
      });
    });
    select(nodes[1] ? nodes[1].getAttribute("data-dept") : nodes[0].getAttribute("data-dept"));

    if (!reduceMotion && "IntersectionObserver" in window) {
      var order = nodes.map(function (n) { return n.getAttribute("data-dept"); });
      var i = 1;
      var io = new IntersectionObserver(function (entries) {
        clearInterval(timer);
        if (entries[0].isIntersecting && !interacted) {
          timer = setInterval(function () {
            if (interacted || eco.contains(document.activeElement) || eco.matches(":hover")) return;
            i = (i + 1) % order.length;
            select(order[i]);
          }, 4200);
        }
      });
      io.observe(eco);
    }
  }

  /* ----------------------------------------------------------- journey */
  function initJourney() {
    var wrap = $("[data-journey]");
    if (!wrap || !wrap.tabs) return;
    var steps = $(".journey-steps", wrap);
    function update(index) {
      wrap.tabs.forEach(function (t, i) { t.classList.toggle("is-done", i < index); });
      steps.style.setProperty("--progress", index / (wrap.tabs.length - 1));
    }
    wrap.tabs.forEach(function (t, i) { t.style.setProperty("--si", i); });
    // A light that travels along the progress line between steps.
    var runner = document.createElement("span");
    runner.className = "journey-runner";
    runner.setAttribute("aria-hidden", "true");
    steps.appendChild(runner);

    // Guided tour: advances on its own while the section is on screen.
    // Pauses on hover or keyboard focus, stops for good once the visitor picks a step,
    // and has a visible Pause/Play control. Off when reduced motion is requested.
    var DUR = 5200;
    var timer = null;
    var stopped = reduceMotion;
    var inView = false;
    var hovering = false;
    var focused = false;
    var toggle = null;
    function currentIndex() {
      return wrap.tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; });
    }
    function setTiming(on) {
      wrap.tabs.forEach(function (t) { t.classList.remove("is-timing"); });
      if (!on) return;
      var tab = wrap.tabs[currentIndex()];
      void tab.offsetWidth; // restart the ring animation
      tab.classList.add("is-timing");
    }
    function schedule() {
      clearTimeout(timer);
      var run = !stopped && inView && !hovering && !focused;
      setTiming(run);
      if (toggle) {
        toggle.setAttribute("aria-pressed", stopped ? "false" : "true");
        toggle.lastChild.textContent = stopped ? "Play the tour" : "Pause the tour";
        toggle.classList.toggle("is-playing", !stopped);
      }
      if (!run) return;
      timer = setTimeout(function () {
        var next = (currentIndex() + 1) % wrap.tabs.length;
        auto = true;
        wrap.selectTab(wrap.tabs[next]);
        auto = false;
      }, DUR);
    }
    var auto = false;
    function stop() {
      stopped = true;
      schedule();
    }
    wrap.addEventListener("tabchange", function (e) {
      update(e.detail.index);
      if (!auto) stop(); // the visitor chose a step
      else schedule();
    });
    $$("[data-journey-go]", wrap).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var current = currentIndex();
        var next = Math.max(0, Math.min(wrap.tabs.length - 1, current + Number(btn.getAttribute("data-journey-go"))));
        wrap.selectTab(wrap.tabs[next]);
      });
    });
    update(0);
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    var box = document.createElement("div");
    box.className = "journey-auto";
    box.innerHTML = '<button class="journey-auto__btn" type="button" aria-pressed="true"><span class="journey-auto__ico" aria-hidden="true"></span><span>Pause the tour</span></button>';
    steps.insertAdjacentElement("afterend", box);
    toggle = box.firstChild;
    toggle.addEventListener("click", function () {
      stopped = !stopped;
      hovering = false;
      schedule();
    });
    var area = $(".journey-detail", wrap);
    [steps, area].forEach(function (el) {
      el.addEventListener("mouseenter", function () { hovering = true; schedule(); });
      el.addEventListener("mouseleave", function () { hovering = false; schedule(); });
      el.addEventListener("focusin", function () { focused = true; schedule(); });
      el.addEventListener("focusout", function (e) { if (!el.contains(e.relatedTarget)) { focused = false; schedule(); } });
    });
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      schedule();
    }, { threshold: 0.45 }).observe(area);
  }

  /* ----------------------------------------------------------- stores */
  function renderStores() {
    $$("[data-stores]").forEach(function (el) {
      var app = (C.apps || {})[el.getAttribute("data-stores")];
      if (!app) return;
      var out = [];
      [
        ["playStore", "Google Play", "play"],
        ["appStore", "App Store", "smartphone"],
      ].forEach(function (s) {
        if (app[s[0]]) {
          out.push('<a class="store-btn" href="' + esc(app[s[0]]) + '" rel="noopener" target="_blank">' + icon(s[2]) + "<span><small>Download on</small>" + s[1] + "</span></a>");
        } else {
          out.push('<span class="store-soon">' + icon(s[2]) + "<span>" + s[1] + "<small>Coming soon</small></span></span>");
        }
      });
      el.innerHTML = out.join("");
    });
  }

  /* ----------------------------------------------------------- pricing */
  function renderPricing() {
    var host = $("[data-pricing]");
    if (!host) return;
    var P = C.pricing || {};
    var plans = P.plans || [];
    var cur = P.currency || { code: "INR", locale: "en-IN" };
    var priced = plans.length && plans.every(function (p) { return p.price && p.price.monthly != null && p.price.yearly != null; });
    var cycle = "monthly";
    var names = {};
    (C.modules || []).forEach(function (m) { names[m.slug] = m.name; });
    function money(n) {
      try {
        return new Intl.NumberFormat(cur.locale, { style: "currency", currency: cur.code, maximumFractionDigits: 0 }).format(n);
      } catch (e) {
        return cur.code + " " + n;
      }
    }
    function draw() {
      var html = "";
      if (priced) {
        html +=
          '<div class="pricing-toggle"><div class="tabs" role="group" aria-label="Billing period">' +
          ["monthly", "yearly"].map(function (c) {
            return '<button class="tab" type="button" data-cycle="' + c + '" aria-pressed="' + (c === cycle) + '">' + (c === "monthly" ? "Monthly" : "Yearly") + "</button>";
          }).join("") + "</div></div>";
      }
      html +=
        '<div class="plans">' +
        plans.map(function (p) {
          var price = priced
            ? "<strong>" + money(p.price[cycle]) + "</strong><span>per " + (cycle === "monthly" ? "month" : "year") + ", plus applicable taxes</span>"
            : "<strong>Custom pricing</strong><span>Quoted for your branches, team size and modules</span>";
          return (
            '<article class="plan' + (p.recommended ? " plan--recommended" : "") + '">' +
            (p.recommended ? '<div class="plan__badge"><span class="badge">Recommended</span></div>' : "") +
            "<h3>" + esc(p.name) + '</h3><p class="plan__audience">' + esc(p.audience) + '</p><p class="plan__desc">' + esc(p.description) + "</p>" +
            '<div class="plan__price">' + price + "</div>" +
            '<ul class="checklist">' + (p.modules || []).map(function (m) { return "<li>" + icon("check") + esc(names[m] || m) + "</li>"; }).join("") + "</ul>" +
            '<ul class="checklist plan__extras">' + (p.extras || []).map(function (x) { return "<li>" + icon("check") + esc(x) + "</li>"; }).join("") + "</ul>" +
            '<a class="btn ' + (p.recommended ? "btn--primary" : "btn--secondary") + ' btn--block" href="' + url(p.cta.href) + '">' + esc(p.cta.label) + " " + icon("arrow-right", "icon-arrow") + "</a></article>"
          );
        }).join("") + "</div>";
      if (priced && host.getAttribute("data-pricing") === "full") {
        html +=
          '<div class="compare" style="margin-top:3rem"><table><caption class="visually-hidden">Modules included in each plan</caption><thead><tr><th scope="col">Module</th>' +
          plans.map(function (p) { return '<th scope="col">' + esc(p.name) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          (C.modules || []).map(function (m) {
            return '<tr><th scope="row">' + esc(m.name) + "</th>" + plans.map(function (p) {
              var on = (p.modules || []).indexOf(m.slug) > -1;
              return "<td>" + (on ? icon("check") + '<span class="visually-hidden">Included</span>' : '<span class="visually-hidden">Not included</span>–') + "</td>";
            }).join("") + "</tr>";
          }).join("") + "</tbody></table></div>";
      }
      host.innerHTML = html;
      $$("[data-cycle]", host).forEach(function (b) {
        b.addEventListener("click", function () {
          cycle = b.getAttribute("data-cycle");
          draw();
          var again = $('[data-cycle="' + cycle + '"]', host);
          if (again) again.focus();
        });
      });
    }
    draw();
  }

  /* ----------------------------------------------------------- testimonials */
  function renderTestimonials() {
    var section = $("[data-testimonials]");
    if (!section) return;
    var T = C.testimonials || {};
    var items = (T.items || []).filter(function (t) { return t && t.quote && t.name; });
    if (!T.enabled || !items.length) return;
    $(".testimonials", section).innerHTML = items
      .map(function (t) {
        return (
          '<figure class="card testimonial">' + icon("quote") + '<blockquote style="margin-top:1rem">' + esc(t.quote) + "</blockquote>" +
          "<figcaption><strong>" + esc(t.name) + "</strong><br>" + esc([t.role, t.organization].filter(Boolean).join(", ")) + "</figcaption></figure>"
        );
      })
      .join("");
    section.hidden = false;
  }

  /* ----------------------------------------------------------- contact details */
  function contactCard(c) {
    var ext = /^https?:/.test(c.href);
    return '<a class="contact-card" href="' + esc(c.href) + '"' + (ext ? ' rel="noopener" target="_blank"' : "") + ">" +
      '<span class="contact-card__ico">' + icon(c.icon) + "</span>" +
      '<span class="contact-card__label">' + esc(c.action || c.label) + "</span>" +
      '<strong class="contact-card__value">' + esc(c.text).replace("@", "<wbr>@") + "</strong>" +
      '<span class="contact-card__go">' + icon("arrow-up-right") + "</span></a>";
  }
  function renderContactDetails() {
    $$("[data-contact-details]").forEach(function (el) {
      var list = contactEntries();
      if (!list.length) return; // keep the static fallback text
      if (el.getAttribute("data-contact-details") === "cards") {
        el.innerHTML = list.filter(function (c) { return c.href; }).map(contactCard).join("");
        return;
      }
      el.innerHTML =
        '<ul class="contact-list">' +
        list.map(function (c) {
          var value = c.href
            ? '<a href="' + esc(c.href) + '"' + (/^https?:/.test(c.href) ? ' rel="noopener" target="_blank"' : "") + ">" + esc(c.text) + "</a>"
            : "<span>" + esc(c.text) + "</span>";
          return '<li><span class="icon-tile icon-tile--sm">' + icon(c.icon) + "</span><div><strong>" + c.label + "</strong>" + value + "</div></li>";
        }).join("") + "</ul>";
    });
  }

  /* ----------------------------------------------------------- forms */
  var MESSAGES = {
    required: "This field is required.",
    email: "Enter a valid email address, like name@hospital.com.",
    phone: "Enter a valid mobile number, including the country code if outside India.",
    min: "Please enter at least {n} characters.",
    max: "Please keep this under {n} characters.",
    consent: "Please confirm so we can contact you about your request.",
    modules: "Select at least one module you’re interested in.",
  };

  function validateField(field) {
    var form = field.form;
    var value = field.type === "checkbox" ? field.checked : String(field.value || "").trim();
    var msg = "";
    if (field.name === "modules") {
      var any = $$('input[name="modules"]', form).some(function (c) { return c.checked; });
      if (field.hasAttribute("data-required-group") && !any) msg = MESSAGES.modules;
    } else if (field.required && (field.type === "checkbox" ? !value : value === "")) {
      msg = field.type === "checkbox" ? MESSAGES.consent : MESSAGES.required;
    } else if (value !== "" && field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      msg = MESSAGES.email;
    } else if (value !== "" && field.type === "tel") {
      var digits = value.replace(/\D/g, "");
      if (!/^[+\d][\d\s().-]*$/.test(value) || digits.length < 7 || digits.length > 15) msg = MESSAGES.phone;
    } else if (value !== "" && field.minLength > 0 && value.length < field.minLength) {
      msg = MESSAGES.min.replace("{n}", field.minLength);
    } else if (field.maxLength > 0 && value.length > field.maxLength) {
      msg = MESSAGES.max.replace("{n}", field.maxLength);
    }
    setFieldError(field, msg);
    return !msg;
  }

  function setFieldError(field, msg) {
    var target = field.name === "modules" ? $('[data-error-for="modules"]', field.form) : $('[data-error-for="' + field.name + '"]', field.form);
    var group = field.name === "modules" ? $$('input[name="modules"]', field.form) : [field];
    group.forEach(function (f) {
      if (msg) f.setAttribute("aria-invalid", "true");
      else f.removeAttribute("aria-invalid");
    });
    if (target) target.innerHTML = msg ? icon("triangle-alert") + esc(msg) : "";
  }

  function truncate(s, n) {
    s = String(s || "");
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }

  function buildPayload(form) {
    var type = form.getAttribute("data-enquiry");
    var data = new FormData(form);
    var get = function (k) { return String(data.get(k) || "").trim(); };
    var payload = {
      type: type === "demo" ? "demo" : "contact",
      name: get("name"),
      organization_name: get("organization") || null,
      email: get("email"),
      phone: get("phone") || null,
      website: get("website"),
    };
    if (type === "demo") {
      var modules = data.getAll("modules").map(String);
      var lines = [
        "City: " + (get("city") || "—"),
        "Organization type: " + (get("organization_type") || "—"),
        "Number of branches: " + (get("branches") || "—"),
        "Number of beds: " + (get("beds") || "—"),
        "Interested modules: " + (modules.join(", ") || "—"),
      ];
      if (get("plan")) lines.push("Plan of interest: " + get("plan"));
      if (get("requirements")) lines.push("", "Additional requirements:", get("requirements"));
      payload.interest = truncate([get("organization_type"), modules.join(", ")].filter(Boolean).join(" · ") || "Demo request", 191);
      payload.message = truncate(lines.join("\n"), 2000);
    } else {
      payload.interest = truncate(get("topic") || "General enquiry", 191);
      payload.message = truncate(get("message"), 2000);
    }
    return payload;
  }

  var SERVER_FIELDS = { name: "name", organization_name: "organization", email: "email", phone: "phone", message: "requirements" };

  function initForms() {
    $$("form[data-enquiry]").forEach(function (form) {
      var startedAt = Date.now();
      var alertBox = $("[data-form-alert]", form);
      var button = $('button[type="submit"]', form);
      var buttonLabel = $("[data-label]", button);
      var originalLabel = buttonLabel ? buttonLabel.textContent : "";
      var fields = $$("input, select, textarea", form).filter(function (f) { return f.name && f.name !== "website" && f.type !== "hidden"; });
      var endpoint = C.enquiries && C.enquiries.endpoint;

      // Prefill from the address bar (plan, module, topic)
      var params = new URLSearchParams(window.location.search);
      if (params.get("plan") && form.elements.plan) form.elements.plan.value = params.get("plan").replace(/[^a-z-]/gi, "");
      if (params.get("module")) {
        var box = $('input[name="modules"][data-slug="' + params.get("module").replace(/[^a-z-]/gi, "") + '"]', form);
        if (box) box.checked = true;
      }
      if (params.get("topic") && form.elements.topic) {
        var opt = $('option[data-topic="' + params.get("topic").replace(/[^a-z-]/gi, "") + '"]', form.elements.topic);
        if (opt) form.elements.topic.value = opt.value;
      }
      if (!endpoint && window.console) console.warn("[" + brandName() + "] Enquiry endpoint is not configured. Set SITE_CONFIG.enquiries.endpoint in assets/js/config.js.");

      fields.forEach(function (f) {
        var ev = f.type === "checkbox" || f.tagName === "SELECT" ? "change" : "blur";
        f.addEventListener(ev, function () {
          f.setAttribute("data-touched", "");
          validateField(f);
        });
        f.addEventListener("input", function () {
          if (f.hasAttribute("data-touched") && f.getAttribute("aria-invalid") === "true") validateField(f);
        });
      });

      function showAlert(html) {
        alertBox.innerHTML = icon("triangle-alert") + "<div>" + html + "</div>";
        alertBox.hidden = false;
      }
      function busy(on) {
        button.setAttribute("aria-busy", String(on));
        button.disabled = on;
        if (buttonLabel) buttonLabel.textContent = on ? "Sending…" : originalLabel;
      }
      function contactFallback() {
        var c = C.contact || {};
        var email = c.email || c.salesEmail || c.supportEmail;
        if (email) return ' You can also email us at <a class="text-link" href="mailto:' + esc(email) + '">' + esc(email) + "</a>.";
        if (c.phone) return " You can also call us on " + esc(c.phone) + ".";
        return "";
      }

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        alertBox.hidden = true;
        var invalid = fields.filter(function (f) { return !validateField(f); });
        if (invalid.length) {
          showAlert("Please correct the highlighted " + (invalid.length === 1 ? "field" : "fields") + " and try again.");
          invalid[0].focus();
          return;
        }
        var minSeconds = (C.enquiries && C.enquiries.minimumFillSeconds) || 0;
        if ((Date.now() - startedAt) / 1000 < minSeconds) {
          showAlert("That was quick! Please review your details, then submit again.");
          return;
        }
        if (!endpoint) {
          showAlert("Online requests aren’t available on this site yet, so your request could not be sent." + contactFallback());
          return;
        }

        busy(true);
        var controller = "AbortController" in window ? new AbortController() : null;
        var timeout = setTimeout(function () { if (controller) controller.abort(); }, 15000);
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(buildPayload(form)),
          signal: controller ? controller.signal : undefined,
          credentials: "omit",
        })
          .then(function (res) {
            clearTimeout(timeout);
            if (res.status === 200 || res.status === 201) return success();
            return res
              .json()
              .catch(function () { return {}; })
              .then(function (body) {
                busy(false);
                if (res.status === 422 && body && body.errors) {
                  var first;
                  Object.keys(body.errors).forEach(function (key) {
                    var name = SERVER_FIELDS[key] || key;
                    if (key === "message" && !form.elements.requirements) name = "message";
                    var field = form.elements[name] && form.elements[name].nodeType ? form.elements[name] : null;
                    if (field) {
                      setFieldError(field, [].concat(body.errors[key])[0]);
                      first = first || field;
                    }
                  });
                  showAlert(first ? "Please correct the highlighted fields and try again." : "We couldn’t accept this request. Please check your details and try again." + contactFallback());
                  if (first) first.focus();
                } else if (res.status === 429) {
                  showAlert("Too many requests from your network. Please wait a minute and try again.");
                } else {
                  showAlert("Something went wrong on our side and your request was not sent. Please try again in a few minutes." + contactFallback());
                }
              });
          })
          .catch(function () {
            clearTimeout(timeout);
            busy(false);
            showAlert("We couldn’t reach our server, so your request was not sent. Check your connection and try again." + contactFallback());
          });
      });

      function success() {
        var first = String(form.elements.name.value || "").trim().split(/\s+/)[0];
        var demo = form.getAttribute("data-enquiry") === "demo";
        var when = (C.enquiries && C.enquiries.responseTime) || "one business day";
        var panel = document.createElement("div");
        panel.className = "form-success";
        panel.tabIndex = -1;
        panel.setAttribute("role", "status");
        panel.innerHTML =
          '<div class="icon-tile">' + icon("circle-check") + "</div>" +
          "<h2>" + (demo ? "Thank you" + (first ? ", " + esc(first) : "") + ". Your demo request is in." : "Thank you" + (first ? ", " + esc(first) : "") + ". Message received.") + "</h2>" +
          "<p>Our team will contact you at <strong>" + esc(form.elements.email.value) + "</strong> within " + esc(when) + (demo ? " to schedule your walkthrough." : ".") + "</p>" +
          '<div class="actions actions--center"><a class="btn btn--secondary" href="' + url("product.html") + '">Explore the platform</a></div>';
        form.replaceWith(panel);
        panel.focus();
      }
    });
  }

  /* ----------------------------------------------------------- sign in */
  function initSignIn() {
    var form = $("form[data-signin]");
    if (!form) return;
    var S = C.signIn || {};
    var input = form.elements.workspace;
    var suffix = $("[data-workspace-suffix]", form);
    var hint = $("[data-workspace-hint]", form);
    if (S.workspaceDomain) {
      suffix.textContent = "." + S.workspaceDomain;
      suffix.hidden = false;
      input.placeholder = "your-hospital";
      hint.textContent = "The name your organization uses for its workspace, as in your welcome email.";
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = String(input.value || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      var host;
      if (S.workspaceDomain && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(v)) host = v + "." + S.workspaceDomain;
      else if (/^[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?$/.test(v)) host = v;
      if (!host) {
        setFieldError(input, S.workspaceDomain ? "Enter your workspace name, using letters, numbers and hyphens." : "Enter your workspace address, for example hospital.example.com.");
        input.focus();
        return;
      }
      setFieldError(input, "");
      window.location.href = "https://" + host + (S.loginPath || "/login");
    });
  }

  /* ----------------------------------------------------------- premium motion */
  function onceVisible(els, cls, margin) {
    if (!els.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add(cls); });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add(cls);
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: margin || "0px 0px -12% 0px", threshold: 0.15 }
    );
    els.forEach(function (el) { io.observe(el); });
  }

  function initDevices() {
    onceVisible($$(".macbook[data-open]"), "is-open");
    onceVisible($$(".phone-fan[data-fan]"), "is-visible");
  }

  function initTabIndicators() {
    $$(".tabs[role='tablist']").forEach(function (list) {
      var ind = document.createElement("span");
      ind.className = "tab-indicator";
      ind.setAttribute("aria-hidden", "true");
      list.insertBefore(ind, list.firstChild);
      list.classList.add("has-indicator");
      function place() {
        var on = $('[aria-selected="true"]', list);
        if (!on) return;
        ind.style.setProperty("--x", on.offsetLeft + "px");
        ind.style.setProperty("--w", on.offsetWidth + "px");
      }
      var wrap = list.closest("[data-tabs]");
      if (wrap) wrap.addEventListener("tabchange", place);
      window.addEventListener("resize", place);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
      place();
    });
  }

  function initSpotlight() {
    if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.addEventListener(
      "pointermove",
      function (e) {
        var card = e.target.closest && e.target.closest(".card--hover, a.card, .mcard");
        if (!card) return;
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", e.clientX - r.left + "px");
        card.style.setProperty("--my", e.clientY - r.top + "px");
      },
      { passive: true }
    );
  }

  function initHeroTilt() {
    var stage = $(".hero-visual");
    if (!stage || reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var mac = $(".macbook", stage);
    var cards = $$(".float-card", stage);
    var raf;
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        if (mac) {
          mac.style.setProperty("--ry", (x * 6).toFixed(2) + "deg");
          mac.style.setProperty("--rx", (-y * 4).toFixed(2) + "deg");
        }
        cards.forEach(function (c, i) {
          var depth = 10 + (i % 3) * 6;
          c.style.setProperty("--px", (x * depth).toFixed(1) + "px");
          c.style.setProperty("--py", (y * depth).toFixed(1) + "px");
        });
      });
    });
    stage.addEventListener("pointerleave", function () {
      if (mac) {
        mac.style.setProperty("--ry", "0deg");
        mac.style.setProperty("--rx", "0deg");
      }
      cards.forEach(function (c) {
        c.style.setProperty("--px", "0px");
        c.style.setProperty("--py", "0px");
      });
    });
  }

  function initCounters() {
    var els = $$("[data-count]");
    if (!els.length) return;
    function run(el) {
      var target = parseFloat(el.getAttribute("data-count"));
      var prefix = el.getAttribute("data-prefix") || "";
      var suffix = el.getAttribute("data-suffix") || "";
      var fmt = function (n) { return prefix + Math.round(n).toLocaleString("en-IN") + suffix; };
      if (reduceMotion) {
        el.textContent = fmt(target);
        return;
      }
      var start = null;
      var dur = 1400;
      function step(t) {
        if (start === null) start = t;
        var p = Math.min(1, (t - start) / dur);
        el.textContent = fmt(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if (!("IntersectionObserver" in window)) {
      els.forEach(run);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          io.unobserve(entry.target);
          setTimeout(function () { run(entry.target); }, parseInt(entry.target.getAttribute("data-count-delay") || "0", 10));
        }
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  function initModuleNav() {
    var nav = $(".module-nav");
    if (!nav || !("IntersectionObserver" in window)) return;
    var links = $$("a[href^='#']", nav);
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var visible = {};
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting ? e.intersectionRatio : 0; });
        var best = null, bestRatio = 0;
        Object.keys(visible).forEach(function (id) {
          if (visible[id] > bestRatio) {
            best = id;
            bestRatio = visible[id];
          }
        });
        links.forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
        if (best && map[best]) {
          map[best].classList.add("is-active");
          map[best].setAttribute("aria-current", "true");
          var box = nav.querySelector(".container");
          var l = map[best];
          if (box && (l.offsetLeft < box.scrollLeft || l.offsetLeft + l.offsetWidth > box.scrollLeft + box.clientWidth)) {
            box.scrollTo({ left: l.offsetLeft - 16, behavior: reduceMotion ? "auto" : "smooth" });
          }
        }
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.01, 0.2, 0.5, 1] }
    );
    Object.keys(map).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) io.observe(sec);
    });
  }

  /* ----------------------------------------------------------- bindings */
  function bindings() {
    $$("[data-brand-name]").forEach(function (el) { el.textContent = brandName(); });
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
    $$("[data-response-time]").forEach(function (el) {
      el.textContent = (C.enquiries && C.enquiries.responseTime) || "one business day";
    });
  }

  /* ----------------------------------------------------------- init */
  renderHeader();
  renderFooter();
  bindings();
  initTabs();
  initViewer();
  initEcosystem();
  initJourney();
  renderStores();
  renderPricing();
  renderTestimonials();
  renderContactDetails();
  initForms();
  initSignIn();
  initReveal();
  initDevices();
  initTabIndicators();
  initSpotlight();
  initHeroTilt();
  initCounters();
  initModuleNav();
  doc.classList.add("js-ready");
})();
