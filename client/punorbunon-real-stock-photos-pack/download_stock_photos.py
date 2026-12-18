#!/usr/bin/env python3
"""
Punorbunon Real Stock Photo Downloader (Python 3 stdlib, zero pip installs)
Usage:
    python download_stock_photos.py
    python download_stock_photos.py ./client/public/demo
"""
import json
import os
import re
import sys
import urllib.request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCES_PATH = os.path.join(BASE_DIR, "stock-photo-sources.json")
OUT_ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.getcwd(), "client", "public", "demo"))

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
}

def fetch(url):
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.read(), resp.headers.get("Content-Type", "")
    except Exception:
        return None, ""

def resolve_from_page(page_url, w, h):
    data, _ = fetch(page_url)
    if not data:
        return None
    html = data.decode("utf-8", errors="ignore")
    m = re.search(r'https://images\.pexels\.com/photos/\d+/[^"\'\s?]+\.jpeg', html)
    if not m:
        return None
    url = f"{m.group(0)}?auto=compress&cs=tinysrgb&w={w}&h={h}&fit=crop"
    img, ct = fetch(url)
    return img if img and ct.startswith("image/") else None

def main():
    with open(SOURCES_PATH, "r", encoding="utf-8") as f:
        assets = json.load(f)["assets"]

    print(f"Downloading {len(assets)} real stock photos to:\n  {OUT_ROOT}\n")
    manifest = {"products": [], "makers": [], "pieces": [], "donations": [], "orders": []}
    ok = 0

    for idx, item in enumerate(assets, 1):
        dest = os.path.join(OUT_ROOT, item["file"])
        os.makedirs(os.path.dirname(dest), exist_ok=True)

        img, ct = fetch(item["cdnUrl"])
        if not (img and ct.startswith("image/")):
            img = resolve_from_page(item["pageUrl"], item["w"], item["h"])

        if img and len(img) > 1024:
            with open(dest, "wb") as out:
                out.write(img)
            ok += 1
            print(f"[{idx:02d}/{len(assets)}] OK   {item['file']} ({len(img)//1024} KB)")
        else:
            print(f"[{idx:02d}/{len(assets)}] FAIL {item['file']} -> {item['pageUrl']}")

        g = item["group"]
        if g == "products":
            manifest["products"].append({"slug": item["slug"], "name": item["label"], "category": item["category"], "url": item["localUrl"]})
        elif g == "makers":
            manifest["makers"].append({"id": item["id"], "name": item["label"], "url": item["localUrl"]})
        elif g == "pieces":
            manifest["pieces"].append({"pieceIndex": item["pieceIndex"], "url": item["localUrl"]})
        elif g == "donations":
            manifest["donations"].append(item["localUrl"])
        elif g == "orders":
            manifest["orders"].append(item["localUrl"])

    os.makedirs(OUT_ROOT, exist_ok=True)
    with open(os.path.join(OUT_ROOT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"\nDone: {ok}/{len(assets)} photos saved + manifest.json written.")

if __name__ == "__main__":
    main()
