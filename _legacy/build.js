import { departments } from "./departments.js";
import fs from "node:fs";
import { brand, pricing, pages } from "./config.js";
const paths = JSON.parse(fs.readFileSync("icons.json"));
const icon = (k) =>
  `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[k]}</svg>`;
const phone = (file, alt, cls = "") =>
  `<div class="phone ${cls}"><img ${cls ? "" : 'loading="lazy"'} width="1080" height="1920" src="assets/${file}.png" alt="${alt}"></div>`;
const section = (name, extended = false) =>
  fs
    .readFileSync("sections/" + name + ".html", "utf8")
    .replaceAll("{{name}}", brand.name)
    .replaceAll("{{logo}}", brand.logo)
    .replace(
      "{{extraViews}}",
      extended
        ? [
            ["opd", "OPD", "stethoscope"],
            ["billing", "Billing", "receipt-text"],
            ["pharmacy", "Pharmacy", "pill"],
            ["laboratory", "Laboratory", "flask-conical"],
          ]
            .map(
              ([key, label, symbol]) =>
                `<button aria-pressed="false" data-view="${key}">${icon(symbol)} ${label}</button>`,
            )
            .join("")
        : "",
    )
    .replace("{{tour}}", () => section("tour"))
    .replace(/{{icon:([\w-]+)}}/g, (_, k) => icon(k));
const modules = [
  [
    "calendar-days",
    "Appointments",
    "Plan the day’s appointments",
    "When a patient asks for another time, check the doctor’s availability and review the reschedule request. At reception, use the day’s list to check arrivals against bookings.",
    "Doctor availability|Reschedule requests|Patient check-in",
    "10_booking",
  ],
  [
    "users",
    "Patients",
    "Find a patient record",
    "When a returning patient has forgotten their ID, search by mobile number or name. Check the previous visits before opening a new consultation.",
    "Patient registration|Visit history|Follow-up records",
    "03_patients",
  ],
  [
    "stethoscope",
    "Doctors",
    "Prepare for the next visit",
    "Check who is waiting before calling the next patient. Open the consultation to review earlier notes, record findings and prepare the prescription.",
    "Daily schedule|Clinical notes|Prescriptions",
    "04_doctor",
  ],
  [
    "receipt-text",
    "Billing",
    "Track charges and payments",
    "Build the invoice from your service list. Record the payment, then check the outstanding amount so reception can answer questions about the balance.",
    "Invoices|Collections|Outstanding balances",
    "05_billing",
  ],
  [
    "pill",
    "Pharmacy",
    "Manage medicines and sales",
    "Choose a store and check what is available before a sale. Record incoming stock and review expiry alerts when planning the next purchase.",
    "Inventory|Stock receipts|Point of sale",
    "06_pharmacy",
  ],
  [
    "flask-conical",
    "Laboratory",
    "From test orders to reports",
    "Lab staff review requests and follow test progress from the order list. Patients can open the app to see which reports are ready and which tests are still pending.",
    "Test settings|Order list|Patient lab reports",
    "labs",
  ],
  [
    "network",
    "Finance",
    "Review income and expenses",
    "Review revenue and expenses side by side. Open recent expense entries when spending rises and compare monthly profit and loss across the year.",
    "Revenue overview|Expense records|Financial trends",
    "07_finance",
  ],
];
const showcase = `<section class="wrap section center" id="modules"><span class="kicker">Product modules</span><h2>One platform for every department</h2><p class="lede">Choose a department to see its daily tasks and the mobile screen your team or patients would use.</p>
<div class="choices">${modules.map(([k, label], i) => `<button aria-pressed="${!i}" aria-controls="module-${i}">${icon(k)}${label}</button>`).join("")}</div>
<div aria-live="polite">${modules
  .map(
    ([, label, title, desc, list, file], i) =>
      `<div class="panel split" id="module-${i}" ${i ? "hidden" : ""}><div><h3>${title}</h3><p>${desc}</p><ul>${list
        .split("|")
        .map((t) => "<li>" + icon("check") + t + "</li>")
        .join(
          "",
        )}</ul><a class="btn" href="demo.html">Book a Demo ${icon("arrow-right")}</a></div><div class="preview">${phone(file, label + " mobile screen")}</div></div>`,
  )
  .join("")}</div></section>`;
const prices = `<section class="wrap section center"><span class="kicker">Pricing</span><h2>Plan for your facility</h2><div class="cards">${pricing.map((p) => `<article><strong>${p.title}</strong><h3>${p.price}</h3><p>${p.description}</p><a class="btn" href="pricing.html#quote">Prepare a quote request ${icon("arrow-right")}</a></article>`).join("")}</div></section>`;
const blocks = {
  web: `<section class="wrap split web section"><div><span class="kicker">Web application</span><h2>Your clinic at a glance</h2><p>Check appointments, revenue and services on the dashboard. Switch between departments and select the screen to see each view in detail.</p></div>${section("tour", true)}</section>`,
  showcase,
  prices,

  departments: `<div id="departments">${departments
    .map(
      ([file, tag, title, body, ...points], i) =>
        `<section class="${i % 2 ? "" : "tint"}"><div class="wrap section story ${i % 2 ? "reverse" : ""}"><div><span class="kicker">${tag}</span><h2>${title}</h2><p>${body}</p><ul>${points.map((point) => `<li>${icon("check")}${point}</li>`).join("")}</ul></div>${
          i === 3
            ? '<div class="staffList">' +
              [
                ["users", "Staff directory", "Profiles and branch assignments"],
                [
                  "calendar-days",
                  "Shift planning",
                  "Rosters, leave and attendance",
                ],
                ["receipt-text", "Payroll", "Salaries, payments and reports"],
              ]
                .map(
                  ([k, t, b]) =>
                    `<div>${icon(k)}<div><strong>${t}</strong><p>${b}</p></div></div>`,
                )
                .join("") +
              "</div>"
            : `<figure><img loading="lazy" src="assets/${file}.png" width="1800" height="1200" alt="${tag} dashboard in Demo Clinic"></figure>`
        }</div></section>`,
    )
    .join("")}</div>`,
};
const routes = {
  home: "hero showcase workflow apps roles access prices faq demo",
  product: "web workflow apps access cta",
  features: "showcase departments faq cta",
  solutions: "facilities roles access workflow cta",
  about: "about apps cta",
  pricing: "prices planner faq",
  contact: "contact",
  demo: "demo",
};
for (const [key, sections] of Object.entries(routes)) {
  const [title, description] = pages[key],
    full = title + " | " + brand.name;
  const intro =
    key === "home"
      ? ""
      : `<div class="intro tint center"><h1>${title}${key === "about" ? " " + brand.name : ""}</h1><p>${description}</p></div>`;
  const content = sections
    .split(" ")
    .map((k) => blocks[k] ?? section(k))
    .join("\n");
  fs.writeFileSync(
    (key === "home" ? "index" : key) + ".html",
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${full}</title><meta name="description" content="${description}"><meta property="og:title" content="${full}"><meta property="og:description" content="${description}">
<link rel="icon" href="assets/icon.png"><link rel="preload" href="assets/manrope.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css"><script defer src="site.js"></script></head>
<body style="--blue:${brand.blue}">${section("header").replace('href="' + key + '.html"', 'aria-current="page" href="' + key + '.html"')}
<main id="main">${intro}${content}</main>
${section("footer")}</body></html>`,
  );
}
