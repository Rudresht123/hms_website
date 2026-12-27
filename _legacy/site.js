const menu = document.querySelector(".menu");
const nav = document.querySelector("#navigation");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", open);
  nav.classList.toggle("open", open);
}
menu.onclick = () => toggleMenu(!nav.classList.contains("open"));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("header")) toggleMenu(false);
});
const choices = document.querySelectorAll(".choices button");
for (const button of choices)
  button.onclick = () => {
    for (const choice of choices) {
      choice.setAttribute("aria-pressed", choice === button);
      document.getElementById(choice.getAttribute("aria-controls")).hidden =
        choice !== button;
    }
  };
const form = document.querySelector("form:not(#plan)");
if (form) {
  const date = form.elements.date;
  if (date)
    date.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const status = form.querySelector("[role=status]"),
      button = form.querySelector("button");
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(new FormData(form)),
          demo: Boolean(date),
        }),
      });
      if (response.status !== 201) throw Error();
      form.replaceChildren(status);
      status.textContent = date
        ? "Demo request received. Your date is pending confirmation."
        : "Thank you. Your message has been received.";
    } catch {
      button.disabled = false;
      status.textContent =
        "Unable to save your request. Check your details and try again later.";
    }
  };
}

const tour = document.querySelector(".art");
if (tour) {
  const screen = tour.querySelector(".laptop img"),
    mobile = tour.querySelector(".companion img");
  const modal = tour.querySelector("dialog"),
    viewer = modal.querySelector(".enlarged"),
    zoom = modal.querySelector(".zoom");
  const views = {
    opd: ["Outpatient queue and appointment status", "02_queue", "Staff queue"],
    billing: [
      "Collections, invoices and payment breakdown",
      "05_billing",
      "Staff billing overview",
    ],
    pharmacy: [
      "Pharmacy sales and stock overview",
      "06_pharmacy",
      "Staff pharmacy overview",
    ],
    laboratory: [
      "Laboratory test volumes and turnaround times",
      "labs",
      "Patient lab reports",
    ],
    dashboard: [
      "Clinic dashboard with revenue by department and top services",
      "01_home",
      "Staff app daily schedule",
    ],
    branches: [
      "Patient visit trends and branch performance table",
      "07_finance",
      "Staff app financial overview",
    ],
  };
  for (const option of tour.querySelectorAll("[data-view]")) {
    option.onclick = () => {
      const key = option.dataset.view;
      if (option.getAttribute("aria-pressed") === "true") return;
      for (const item of tour.querySelectorAll("[data-view]"))
        item.setAttribute("aria-pressed", item === option);
      const [label, file, alt] = views[key];
      screen.alt = label;
      screen.src = "assets/" + key + ".png";
      mobile.alt = alt;
      mobile.src = "assets/" + file + ".png";
      for (const image of [screen, mobile]) {
        image.classList.add("changed");
        image.onanimationend = () => image.classList.remove("changed");
      }
    };
  }
  tour.querySelector(".laptop").onclick = () => {
    const large = viewer.querySelector("img");
    large.src = screen.src;
    large.alt = screen.alt;
    viewer.classList.remove("large");
    zoom.textContent = "Zoom in";
    modal.showModal();
    viewer.scrollTo(0, 0);
  };
  zoom.onclick = () => {
    zoom.textContent = viewer.classList.toggle("large")
      ? "Zoom out"
      : "Zoom in";
  };
  modal.querySelector(".close").onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
}
if (
  "IntersectionObserver" in window &&
  !matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        entry.target.classList.add("reveal");
        observer.unobserve(entry.target);
      }
  });
  document
    .querySelectorAll(".section h2,.cards, .preview, .section form")
    .forEach((el) => observer.observe(el));
}

const stage = document.querySelector(".stage");
if (stage) {
  const scenes = [
    ["opd", "Reception · Live queue", "Doctor queues and upcoming visits"],
    [
      "04_doctor",
      "Doctor · Daily schedule",
      "Doctor mobile workspace with consultation queue",
    ],
    [
      "laboratory",
      "Laboratory · Test overview",
      "Test progress and turnaround time",
    ],
    [
      "pharmacy",
      "Pharmacy · Store dashboard",
      "Stock levels, alerts and daily takings",
    ],
    [
      "billing",
      "Billing · Collections",
      "Invoices, collections and outstanding balances",
    ],
  ];
  document.querySelectorAll(".steps details").forEach((step, i) => {
    step.ontoggle = () => {
      if (!step.open) return;
      const [file, title, alt] = scenes[i];
      const image = stage.querySelector("img");
      image.alt = alt;
      image.src = "assets/" + file + ".png";
      stage.classList.toggle("portrait", i === 1);
      stage.querySelector("figcaption").textContent = title;
    };
  });
}
if (document.querySelector("#contact")) {
  const query = new URLSearchParams(location.search);
  const count = query.get("locations"),
    staff = query.get("staff");
  const items = query
    .getAll("module")
    .filter((t) => /^[a-zA-Z ]{1,35}$/.test(t))
    .slice(0, 6);
  if (/^[1-9]\d{0,3}$/.test(count) && /^[1-9]\d{0,4}$/.test(staff)) {
    form.elements.message.value =
      "Please send a quote for our facility.\nLocations: " +
      count +
      "\nStaff accounts: " +
      staff +
      "\nAreas of interest: " +
      (items.join(", ") || "To be discussed");
  }
}
