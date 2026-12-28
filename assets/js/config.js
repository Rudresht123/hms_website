/* ==========================================================================
   CareNexa HMS website — central configuration
   --------------------------------------------------------------------------
   Edit this file to update the brand, contact details, links, mobile app
   availability, the enquiry endpoint, pricing and testimonials.

   Leave a value as null to hide it. The site never shows placeholder
   contact details, store buttons, prices or testimonials.

   Brand colours live at the top of assets/css/style.css (:root).
   ========================================================================== */
window.SITE_CONFIG = {
  brand: {
    name: "CareNexa HMS",
    shortName: "CareNexa",
    logo: "assets/img/brand/logo.webp",
    logoFallback: "assets/img/brand/logo.png",
    logoLight: "assets/img/brand/logo-light.webp", // white-text version for dark backgrounds (footer)
    logoLightFallback: "assets/img/brand/logo-light.png",
    logoWidth: 421,
    logoHeight: 90,
    tagline:
      "Hospital management software that connects OPD, records, pharmacy, billing, laboratory, HR and every branch.",
  },

  /* Website address and search engine settings. _tools/seo.mjs uses these for
     canonical links, sitemap.xml, robots.txt, social previews and structured data.
     After changing anything here, run:  node _tools/seo.mjs */
  site: {
    // Full public address of the website, ending with "/".
    // GitHub Pages project site: "https://<user>.github.io/<repository>/"
    // Custom domain:             "https://www.yourdomain.com/"
    url: "https://rudresht123.github.io/hms_website/",
    // Google Search Console, "HTML tag" method: paste only the content="…" value.
    googleSiteVerification: null,
    // Bing Webmaster Tools, "HTML Meta Tag" method: paste only the content="…" value.
    bingSiteVerification: null,
    locale: "en_IN",
    themeColor: "#ffffff",
    // Image shown when a page is shared on social media or in chat apps (1200 × 630).
    socialImage: "assets/img/og-image.jpg",
    socialImageAlt: "CareNexa HMS hospital dashboard, shown with sample data",
  },

  /* Slim bar above the header. Set to null to hide it. Visitors can dismiss it. */
  announcement: {
    badge: "Live demo",
    text: "See OPD, pharmacy, lab, billing and HR working together in a guided walkthrough.",
    linkText: "Book a free demo",
    href: "demo.html",
  },

  /* Contact details: shown in the footer and on the contact page when set. */
  contact: {
    email: "rudershtiwari8@gmail.com", // main contact email
    phone: "+91 96289 08321", // shown as written; the call link uses the digits
    salesEmail: null, // optional separate sales address, e.g. "sales@yourdomain.com"
    supportEmail: null, // optional separate support address, e.g. "support@yourdomain.com"
    whatsapp: null, // international format without "+", e.g. "919876543210"
    address: null, // e.g. "Office address, City, State PIN"
    supportHours: null, // e.g. "Monday to Saturday, 9:00 to 19:00 IST"
  },

  /* Social profiles: only configured profiles are shown. */
  social: {
    linkedin: null,
    x: null,
    facebook: null,
    instagram: null,
    youtube: null,
  },

  /* Sign in. Each organization has its own workspace address
     (for example sunrise.yourdomain.com). Set workspaceDomain so the sign-in
     page can build that address from the workspace name. */
  signIn: {
    workspaceDomain: null, // e.g. "yourdomain.com"
    loginPath: "/login",
  },

  /* Mobile apps: store buttons appear only for published listings. */
  apps: {
    staff: { name: "CareNexa Staff", playStore: null, appStore: null },
    patient: { name: "CareNexa Patient", playStore: null, appStore: null },
  },

  /* Demo and contact requests.
     The forms post to the HMS public enquiry endpoint, which stores each
     request in the platform database (Super Admin › Dashboard › Website
     enquiries), rate-limits by IP and rejects bots through a honeypot field.
     Example: "https://api.yourdomain.com/api/v1/website/enquiries"
     While this is null the forms explain that online requests are not yet
     available and never pretend a request was sent. */
  enquiries: {
    endpoint: null,
    /* Submissions faster than this (seconds after the form appears) are treated as bots. */
    minimumFillSeconds: 3,
    responseTime: "one business day",
  },

  /* Pricing. Keep prices null until they are final: plans then show a
     quote-based call to action. When every plan has both prices, the pricing
     page adds a monthly/yearly toggle and a module comparison table. */
  pricing: {
    currency: { code: "INR", locale: "en-IN" },
    plans: [
      {
        id: "essential",
        name: "Essential",
        audience: "Clinics and small OPDs",
        description: "For single-location clinics moving from paper and spreadsheets.",
        price: { monthly: null, yearly: null },
        cta: { label: "Request Pricing", href: "demo.html?plan=essential" },
        modules: ["opd-appointments", "electronic-medical-records", "billing-finance", "reports-analytics"],
        extras: ["Staff and patient apps", "Roles and permissions", "Guided onboarding"],
      },
      {
        id: "professional",
        name: "Professional",
        audience: "Small and medium hospitals",
        description: "For growing hospitals that want every department connected.",
        price: { monthly: null, yearly: null },
        cta: { label: "Get a Custom Quote", href: "demo.html?plan=professional" },
        recommended: true,
        modules: [
          "opd-appointments",
          "electronic-medical-records",
          "billing-finance",
          "reports-analytics",
          "pharmacy",
          "laboratory",
          "communication",
          "staff-hr",
        ],
        extras: ["Everything in Essential", "WhatsApp, email and app automation", "HR, rosters and payroll"],
      },
      {
        id: "enterprise",
        name: "Enterprise",
        audience: "Hospital groups and networks",
        description: "For multi-branch hospitals and healthcare networks.",
        price: { monthly: null, yearly: null },
        cta: { label: "Contact Sales", href: "contact.html?topic=sales" },
        modules: [
          "opd-appointments",
          "electronic-medical-records",
          "billing-finance",
          "reports-analytics",
          "pharmacy",
          "laboratory",
          "communication",
          "staff-hr",
          "administration-security",
        ],
        extras: ["Everything in Professional", "Multi-branch administration", "Tailored rollout plan"],
      },
    ],
  },

  /* Testimonials. Add only verified quotes, published with the customer's
     written permission. The section stays hidden while `enabled` is false or
     the list is empty. */
  testimonials: {
    enabled: false,
    items: [
      // { quote: "", name: "", role: "", organization: "" }
    ],
  },

  /* Navigation data for the header mega menus and footer. */
  modules: [
    { slug: "opd-appointments", name: "OPD & Appointments", icon: "calendar-clock", summary: "Bookings, walk-ins and live queues" },
    { slug: "electronic-medical-records", name: "Medical Records", icon: "file-heart", summary: "One shared record per patient" },
    { slug: "pharmacy", name: "Pharmacy", icon: "pill", summary: "Stock, batches, expiry and POS" },
    { slug: "billing-finance", name: "Billing & Finance", icon: "receipt", summary: "Invoices, payments, dues and refunds" },
    { slug: "laboratory", name: "Laboratory", icon: "flask-conical", summary: "Orders, results and sign-off" },
    { slug: "staff-hr", name: "Staff & HR", icon: "users-round", summary: "Rosters, leave, attendance, payroll" },
    { slug: "reports-analytics", name: "Reports & Analytics", icon: "chart-column", summary: "Dashboards and exports" },
    { slug: "communication", name: "Communication", icon: "message-square-text", summary: "WhatsApp, email and app notifications" },
    { slug: "administration-security", name: "Admin & Security", icon: "shield-check", summary: "Branches, roles and permissions" },
  ],
  roadmap: [
    { name: "IPD & bed management", status: "planned" },
    { name: "Ward management", status: "planned" },
    { name: "Advanced laboratory (LIS)", status: "in-development" },
    { name: "Radiology management", status: "planned" },
    { name: "Operation theatre", status: "planned" },
    { name: "ABDM & ABHA integration", status: "in-development" },
  ],
  solutions: [
    { slug: "multi-specialty-hospitals", name: "Multi-specialty hospitals", icon: "hospital", summary: "Many departments, one patient record" },
    { slug: "small-medium-hospitals", name: "Small & medium hospitals", icon: "building-2", summary: "One system for every desk" },
    { slug: "healthcare-networks", name: "Healthcare networks", icon: "network", summary: "Compare every facility" },
    { slug: "multi-branch-clinics", name: "Multi-branch clinics", icon: "store", summary: "One team across locations" },
    { slug: "specialty-clinics", name: "Specialty clinics", icon: "stethoscope", summary: "Follow-ups that stay on track" },
    { slug: "hospital-pharmacies", name: "Hospital pharmacies", icon: "pill", summary: "Prescription-linked dispensing" },
  ],
};
