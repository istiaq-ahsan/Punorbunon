#!/usr/bin/env node
/**
 * Punorbunon Real Stock Photo Downloader (Zero dependencies, Node 18+)
 * Downloads 52 real Pexels stock photos into client/public/demo/
 *
 * Usage (from your project root):
 *   node download-stock-photos.mjs
 * Or specify a custom output folder:
 *   node download-stock-photos.mjs ./client/public/demo
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourcesPath = path.join(__dirname, "stock-photo-sources.json");
const outRoot = path.resolve(process.argv[2] || path.join(process.cwd(), "client", "public", "demo"));

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "image/jpeg,image/webp,image/*,*/*;q=0.8",
};

function buildResizedUrl(rawUrl, w, h) {
  const base = rawUrl.split("?")[0];
  return `${base}?auto=compress&cs=tinysrgb&w=${w}&h=${h}&fit=crop`;
}

async function fetchImageBytes(url) {
  const res = await fetch(url, { headers: HEADERS, redirect: "follow" });
  if (!res.ok) return null;
  const ct = res.headers.get("content-type") || "";
  if (!ct.startsWith("image/")) return null;
  return Buffer.from(await res.arrayBuffer());
}

async function resolveFromPage(pageUrl, w, h) {
  const res = await fetch(pageUrl, {
    headers: { ...HEADERS, Accept: "text/html,application/xhtml+xml" },
    redirect: "follow",
  });
  if (!res.ok) return null;
  const html = await res.text();
  const match = html.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i)
    || html.match(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i)
    || html.match(/https:\/\/images\.pexels\.com\/photos\/\d+\/[^"'\s?]+\.jpeg/i);
  if (!match) return null;
  const imgUrl = buildResizedUrl(match[1] || match[0], w, h);
  return fetchImageBytes(imgUrl);
}

async function main() {
  const { assets } = JSON.parse(fs.readFileSync(sourcesPath, "utf8"));
  console.log(`Downloading ${assets.length} real stock photos to:\n  ${outRoot}\n`);

  const manifest = { products: [], makers: [], pieces: [], donations: [], orders: [] };
  let okCount = 0;
  const failed = [];

  for (let i = 0; i < assets.length; i++) {
    const item = assets[i];
    const dest = path.join(outRoot, item.file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });

    let bytes = await fetchImageBytes(item.cdnUrl);
    if (!bytes) {
      bytes = await resolveFromPage(item.pageUrl, item.w, item.h);
    }

    if (bytes && bytes.length > 1024) {
      fs.writeFileSync(dest, bytes);
      okCount++;
      console.log(`[${String(i + 1).padStart(2, "0")}/${assets.length}] OK   ${item.file} (${Math.round(bytes.length / 1024)} KB)`);
    } else {
      failed.push(item);
      console.log(`[${String(i + 1).padStart(2, "0")}/${assets.length}] FAIL ${item.file} -> ${item.pageUrl}`);
    }

    if (item.group === "products") {
      manifest.products.push({ slug: item.slug, name: item.label, category: item.category, url: item.localUrl });
    } else if (item.group === "makers") {
      manifest.makers.push({ id: item.id, name: item.label, url: item.localUrl });
    } else if (item.group === "pieces") {
      manifest.pieces.push({ pieceIndex: item.pieceIndex, url: item.localUrl });
    } else if (item.group === "donations") {
      manifest.donations.push(item.localUrl);
    } else if (item.group === "orders") {
      manifest.orders.push(item.localUrl);
    }
  }

  fs.mkdirSync(outRoot, { recursive: true });
  fs.writeFileSync(path.join(outRoot, "manifest.json"), JSON.stringify(manifest, null, 2));

  console.log(`\nDone: ${okCount}/${assets.length} photos saved + manifest.json written.`);
  if (failed.length) {
    console.log(`Failed (${failed.length}): open their pageUrl in a browser to download manually if needed.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
