import { createServer } from "node:http";
import { readFile, appendFile } from "node:fs/promises";
import { extname } from "node:path";
import { pages } from "./config.js";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
const files = new Set([
  "index.html",
  "site.js",
  "style.css",
  ...Object.keys(pages)
    .filter((k) => k !== "home")
    .map((k) => k + ".html"),
]);
const limits = new Map();
setInterval(() => limits.clear(), 60000).unref();
function validate(body) {
  const { name, email, organization, message, demo, date } = body;
  for (const [v, max] of [
    [name, 100],
    [email, 254],
    [organization, 160],
    [message, 2000],
  ])
    if (typeof v !== "string" || v.length > max) return;
  if (
    !name.trim() ||
    !organization.trim() ||
    typeof demo !== "boolean" ||
    !/^\S+@[^@\s]+\.[^@\s]+$/.test(email) ||
    (!demo && !message.trim())
  )
    return;
  if (demo) {
    if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) return;
    const day = Date.parse(date);
    if (
      !Number.isFinite(day) ||
      new Date(day).toISOString().slice(0, 10) !== date ||
      day < Date.now() - 36 * 3600000
    )
      return;
  }
  return {
    received: new Date(),
    name,
    email,
    organization,
    message,
    demo,
    date: demo ? date : null,
  };
}
export const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  );
  function finish(code, data = "") {
    res.writeHead(code);
    res.end(data);
  }
  try {
    const path = req.url.split("?")[0].slice(1) || "index.html";
    if (path === "api/enquiries" && req.method === "POST") {
      res.setHeader("Cache-Control", "no-store");
      if (req.headers["content-type"]?.split(";")[0] !== "application/json")
        return finish(415);
      const ip = req.socket.remoteAddress;
      limits.set(ip, (limits.get(ip) || 0) + 1);
      if (limits.get(ip) > 20) return finish(429);
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 16000) return finish(413);
      }
      let lead;
      try {
        lead = validate(JSON.parse(raw));
      } catch {
        return finish(400);
      }
      if (!lead) return finish(400);
      await appendFile(
        process.env.ENQUIRIES_FILE || "enquiries.ndjson",
        JSON.stringify(lead) + "\n",
        { mode: 0o600, flush: true },
      );
      return finish(201);
    }
    if (!["HEAD", "GET"].includes(req.method)) return finish(405);
    if (!files.has(path) && !/^assets\/[\w-]+\.(png|woff2|txt)$/.test(path))
      return finish(404, "Page not found");
    const data = await readFile(path);
    res.setHeader("Content-Type", types[extname(path)]);
    res.setHeader(
      "Cache-Control",
      path.startsWith("assets/") ? "public, max-age=86400" : "no-cache",
    );
    finish(200, data);
  } catch (e) {
    finish(e.code === "ENOENT" && req.method === "GET" ? 404 : 500);
  }
});
if (process.argv[1]?.endsWith("/server.js"))
  server.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
    () => console.log("Serving on port " + server.address().port),
  );
