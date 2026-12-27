import { server } from "./server.js";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { pages } from "./config.js";
process.env.ENQUIRIES_FILE = (await mkdtemp("/tmp/carenexa-")) + "/test.ndjson";
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port + "/";
try {
  for (const page of Object.keys(pages)) {
    const res = await fetch(base + (page === "home" ? "" : page + ".html"));
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.equal(html.match(/<h1>/g)?.length, 1);
    assert(!/undefined|{{|react-dom/.test(html));
    for (const [, path] of html.matchAll(/(?:href|src)="([^"#]+)"/g))
      assert.equal(
        (await fetch(base + path, { method: "HEAD" })).status,
        200,
        path,
      );
  }
  const post = async (body) =>
    (
      await fetch(base + "api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    ).status;
  const info = {
    name: "Example",
    email: "contact@example.org",
    organization: "Example",
    message: "Question",
    demo: false,
  };
  assert.equal(await post(info), 201);
  assert.equal(await post({ ...info, demo: true, date: "2099-11-05" }), 201);
  assert.equal(await post({ ...info, email: "invalid" }), 400);
  assert.equal(await post({ ...info, demo: true, date: "2001-01-01" }), 400);
  assert.equal(
    (await readFile(process.env.ENQUIRIES_FILE, "utf8")).trim().split("\n")
      .length,
    2,
  );
  assert.equal((await fetch(base + "enquiries.ndjson")).status, 404);
  console.log("Pages, linked assets, forms and storage checks passed");
} finally {
  server.close();
}
