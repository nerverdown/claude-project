#!/usr/bin/env node
// Static file server for the project root. Serves index.html at /.
// Usage: node serve.mjs   (listens on http://localhost:3000)

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PORT = 3000;
const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css":  "text/css; charset=utf-8",
  ".js":   "text/javascript; charset=utf-8",
  ".mjs":  "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg":  "image/svg+xml",
  ".png":  "image/png",
  ".jpg":  "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif":  "image/gif",
  ".webp": "image/webp",
  ".ico":  "image/x-icon",
  ".woff": "font/woff",
  ".woff2":"font/woff2",
};

async function safeResolve(urlPath) {
  let rel = decodeURIComponent(urlPath.split("?")[0]);
  if (rel === "/" || rel === "") rel = "/index.html";
  const abs = normalize(join(ROOT, rel));
  if (!abs.startsWith(ROOT)) return null;
  return abs;
}

const server = createServer(async (req, res) => {
  try {
    const filePath = await safeResolve(req.url || "/");
    if (!filePath) {
      res.writeHead(403); res.end("Forbidden"); return;
    }
    let target = filePath;
    let s;
    try { s = await stat(target); } catch { s = null; }
    if (s && s.isDirectory()) {
      target = join(target, "index.html");
      try { s = await stat(target); } catch { s = null; }
    }
    if (!s || !s.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found: " + req.url);
      return;
    }
    const data = await readFile(target);
    const ct = MIME[extname(target).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": ct,
      "Cache-Control": "no-store",
    });
    res.end(data);
  } catch (err) {
    res.writeHead(500); res.end("Server error: " + err.message);
  }
});

server.listen(PORT, () => {
  console.log(`serve.mjs → http://localhost:${PORT}  (root: ${ROOT})`);
});
