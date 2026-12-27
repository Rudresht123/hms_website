const { chromium } = require("playwright");
(async () => {
  const { server } = await import("./server.js");
  process.env.ENQUIRIES_FILE =
    require("fs").mkdtempSync("/tmp/hms-browser-") + "/sample";
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(4000);
    p.on("pageerror", console.error);
    const base = "http://127.0.0.1:" + server.address().port + "/";
    for (const width of [1440, 390, 320, 768, 1024]) {
      await p.setViewportSize({ width, height: 940 });
      for (const name of [
        "index",
        "features",
        "product",
        "pricing",
        "solutions",
        "about",
        "demo",
        "contact",
      ]) {
        await p.goto(base + name + ".html");
        await p.evaluate(() => document.fonts.ready);
        if (await p.evaluate(() => document.body.scrollWidth > innerWidth))
          throw Error("Overflow on " + name + " at " + width);
        if (name === "index" && [1440, 390].includes(width)) {
          await p.waitForTimeout(800);
          await p.screenshot({ path: "/tmp/page" + width + ".png" });
        }
        if (["index", "product"].includes(name)) {
          if (name === "product")
            for (const key of ["opd", "billing", "pharmacy", "laboratory"]) {
              await p.click("[data-view=" + key + "]");
              await p.locator(".laptop img").evaluate((img) => img.decode());
            }
          await p.click("[data-view=branches]");
          await p.click(".laptop");
          await p.click(".zoom");
          await p.waitForSelector(".large img[src*=branches]");
          await p.keyboard.press("Escape");
          await p.click("[data-view=dashboard]");
        }
        if (width === 390 && name === "index") {
          await p.click(".menu");
          await p.keyboard.press("Escape");
          for (const btn of await p.locator(".choices button").all()) {
            await btn.click();
            await p.waitForSelector(".panel:not([hidden]) img");
          }
          for (const item of await p.locator(".steps summary").all())
            await item.click();
          await p.waitForSelector('.stage img[src*="billing"]');
          await p.locator(".faq summary").first().click();
        }
        if (name === "pricing" && width === 390) {
          await p.fill('[name="staff"]', "24");
          await p.check('[value="Pharmacy"]');
          await p.click("#plan button");
          await p.waitForSelector("#contact textarea");
          const message = await p.inputValue("#contact textarea");
          if (!message.includes("Pharmacy") || !message.includes("24"))
            throw Error("Quote not carried over");
        }
        if (width === 1440 && name === "index") {
          for (const k of ["workflow", "apps", "branches"]) {
            await p.locator("#" + k).scrollIntoViewIfNeeded();
            await p.waitForTimeout(800);
            await p
              .locator("#" + k)
              .screenshot({ path: "/tmp/site-" + k + ".png" });
          }
        }
        if (width === 390 && ["demo", "contact"].includes(name)) {
          for (const [k, v] of Object.entries({
            name: "Test",
            organization: "Example",
            email: "test@example.org",
            message: "Hello",
          }))
            await p.fill("[name=" + k + "]", v);
          if (name === "demo") await p.fill("input[type=date]", "2099-01-01");
          await p.click("form button");
          await p.waitForSelector("form button", { state: "detached" });
        }
      }
    }
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto(base);
    if (await p.evaluate(() => document.getAnimations().length))
      throw Error("Unexpected motion");
    console.log("Browser checks completed");
  } finally {
    await b.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
