// Checks every page at phone, foldable, tablet and laptop widths for sideways scrolling,
// and saves screenshots to ./screens. Usage: npm run build && npm run test:screens
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFile, mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(process.argv[2] || "_site");
const SHOTS = process.argv[3] ? process.argv[3].split(",") : ["/", "/shop/", "/puzzles/farm/", "/tukubox/", "/checkout/"];
const DEVICES = [
  ["iphone-se-1", 320, 568], ["iphone-se", 375, 667], ["fold-cover", 344, 882], ["iphone-15", 393, 852],
  ["flip-open", 412, 919], ["ipad-mini", 768, 1024], ["fold-open", 884, 1104], ["ipad-land", 1180, 820], ["laptop", 1440, 900],
];
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  try { const b = await readFile(path.join(ROOT, p)); res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404); res.end("nf"); }
}).listen(4173);

async function pages(dir, base = "") {
  const out = [];
  for (const f of await readdir(dir)) {
    const full = path.join(dir, f);
    if ((await stat(full)).isDirectory()) { if (!["assets", "admin"].includes(f)) out.push(...(await pages(full, base + "/" + f))); }
    else if (f === "index.html") out.push(base + "/");
  }
  return out;
}
const list = await pages(ROOT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
await mkdir("screens", { recursive: true });
let problems = 0;
for (const [name, w, h] of DEVICES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 900, hasTouch: w < 900 });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  for (const u of list) {
    await page.goto("http://localhost:4173" + u, { waitUntil: "networkidle" });
    const over = await page.evaluate(() => {
      const W = document.documentElement.clientWidth, bad = [];
      document.querySelectorAll("body *").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.right > W + 1 && getComputedStyle(el).position !== "fixed" && !el.closest(".chips,.slides,dialog")) bad.push(el.tagName + "." + el.className + " " + Math.round(r.right));
      });
      return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 4) };
    });
    if (over.sw > over.W || over.bad.length) { problems++; console.log(`OVERFLOW ${name} ${u}`, over); }
    if (SHOTS.includes(u)) await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 300)); });
    if (SHOTS.includes(u)) await page.screenshot({ path: `screens/${name}${u.replace(/\//g, "_")}.png`, fullPage: true });
  }
  if (errs.length) { problems++; console.log("JS errors", name, errs); }
  await ctx.close();
}
await browser.close(); server.close();
console.log(problems ? `${problems} problems` : `All ${list.length} pages fit at ${DEVICES.length} screen sizes, no script errors.`);
