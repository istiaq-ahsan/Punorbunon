# Punorbunon Real Stock Photo Pack (Pexels)

All 52 photos in `stock-photo-sources.json` are curated from **Pexels** (free for personal and commercial use, no attribution required) and mapped directly to your audit's `/demo/` folder structure.

## Quick Start (1 command)

Extract this ZIP into your **Punorbunon project root** (the folder containing `client/`) and run **either**:

### Option A: Node.js (Node 18+, zero dependencies)
```bash
node download-stock-photos.mjs
```

### Option B: Python 3 (zero pip installs)
```bash
python download_stock_photos.py
```

Both scripts automatically create and populate:
- `client/public/demo/products/` (15 real product photos, 640x640)
- `client/public/demo/pieces/` (15 real textile/piece photos, 640x480)
- `client/public/demo/makers/` (12 South Asian / Bangladeshi women maker portraits, 320x320)
- `client/public/demo/donations/` (5 folded clothes & denim donation bundles, 640x480)
- `client/public/demo/orders/` (5 eco kraft paper & twine parcel deliveries, 640x480)
- `client/public/demo/manifest.json` (ready to import in `seed.js`)

## Use Online CDN URLs Directly (Optional)
If you'd rather load photos straight from Pexels CDN without downloading local files, each entry in `stock-photo-sources.json` already includes a ready-to-use `cdnUrl` cropped to the exact aspect ratio.
