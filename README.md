# ලංකා සිතියම · இலங்கை வரைபடம் · Lanka Atlas

A standalone trilingual (Sinhala / Tamil / English), citation-first historical geography, epigraphy, hydraulic, maritime, and living-heritage atlas of Sri Lanka—installable offline as a PWA, printable as A4 archival field sheets, and backed by both stdio and HTTP read-only MCP endpoints.

- **Live Site (Firebase Hosting):** https://lanka-atlas.web.app/
- **Live Public HTTPS MCP Endpoint (Cloudflare Workers):** `https://lanka-atlas-mcp.chamara-iresh.workers.dev/api/mcp` ([health](https://lanka-atlas-mcp.chamara-iresh.workers.dev/health))
- **Repository:** https://github.com/chamarairesh1982/lanka-atlas
- **MCP Docs (Stdio & Cloudflare Worker):** [mcp/README.md](mcp/README.md) · [worker/mcp-worker.mjs](worker/mcp-worker.mjs)

## Verified v6.0 Inventory

- **100 verified sites** across all 9 provinces & multi-heritage traditions — paired with **62 live-verified, CC/FAL/Public Domain Wikimedia Commons monument plates** (`author`, `license`, and Commons attribution).
- **100% Trilingual (`සිංහල · தமிழ் · English`)**: Native Tamil titles (`name_ta`), summaries (`summary_ta`), and **all 116 detailed evidence claims (`text_ta`)** across all **100 sites** and **9 routes (62 stops)**, plus `?lang=ta` and `Noto Sans Tamil`.
- **Field-Trip Itinerary Planner (`My Trip`):** Bookmark any combination of sites (persisted locally & shareable via `?trip=...`), compute leg & total distances, print an A4 field packet, and export **`.gpx`** or **`.kml`** files for OsmAnd / Google My Maps.
- **Rulers & Primary-Text Cross-Index (14 entries):** Click historical kings (*Devānampiya Tissa*, *Duṭṭhagāmaṇī*, *Vasabha*, *Mahāsena*, *Dhātusena*, *Vijayabāhu I*, *Parākramabāhu I*, *Parākramabāhu VI*) or primary corpora (*Early Brāhmī*, *Epigraphia Zeylanica*, *Tēvāram*, *Brohier*, *Faxian*) to highlight all linked monuments on the map.
- **Connected Exploration, Audio Guide & Embed Mode:** Side-by-side **Compare Two Sites**, **Nearby Verified Sites (≤ 30 km)**, **Web Speech Audio Guide**, chrome-free **`?embed=1` widget**, and **in-app Map Coordinate Pin-Picker**.
- **Interactive Epigraphy Archive (18 Specimens) + Ancient Hydraulic Canals (3 Cascades) + Open-Data Downloads (GeoJSON / CSV / BibTeX / Manifest).**
- **Weekly Citation Link-Health Audit (`link-check.yml`) + Code-Split Offline PWA + 7-Tool Read-Only MCP (Stdio & Cloudflare Worker) + GitHub Actions CI/CD.**

## Local Development, Verification & Deploy

```sh
npm ci
npm run verify-atlas
npm test
npm run dev
npm run build
npx -y firebase-tools@latest deploy --only hosting --project lanka-atlas
```
