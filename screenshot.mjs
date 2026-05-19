#!/usr/bin/env node
// Screenshot a URL via headless Chrome (Puppeteer).
// Usage:
//   node screenshot.mjs <url> [label]
// Saves to ./temporary screenshots/screenshot-N[-label].png (auto-incremented).
// Full-page capture at 1440x900 viewport.

import puppeteer from "puppeteer";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const OUT_DIR = join(ROOT, "temporary screenshots");

const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 2 };
const TIMEOUT = 45_000;

async function nextIndex() {
  await mkdir(OUT_DIR, { recursive: true });
  const files = await readdir(OUT_DIR);
  let max = 0;
  for (const f of files) {
    const m = f.match(/^screenshot-(\d+)(?:-[^.]+)?\.png$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return max + 1;
}

async function main() {
  const url = process.argv[2];
  const label = process.argv[3];
  if (!url) {
    console.error("Usage: node screenshot.mjs <url> [label]");
    process.exit(2);
  }

  const idx = await nextIndex();
  const name = label ? `screenshot-${idx}-${label}.png` : `screenshot-${idx}.png`;
  const outPath = join(OUT_DIR, name);

  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport(VIEWPORT);
    await page.goto(url, { waitUntil: "networkidle2", timeout: TIMEOUT });
    // give fonts / late JS a moment
    await new Promise((r) => setTimeout(r, 600));
    const buf = await page.screenshot({ fullPage: true, type: "png" });
    await writeFile(outPath, buf);
    console.log(`OK: wrote ${outPath}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
