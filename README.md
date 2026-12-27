# ලංකා සිතියම · Lanka Atlas

A standalone bilingual (Sinhala / English), citation-first historical geography, epigraphy, hydraulic, and heritage atlas of Sri Lanka—installable offline as a PWA and backed by both stdio and HTTP read-only MCP endpoints.

- **Live Site (Firebase Hosting):** https://lanka-atlas.web.app/
- **Repository:** https://github.com/chamarairesh1982/lanka-atlas
- **Read-Only MCP (Stdio & Cloudflare Worker):** [mcp/README.md](mcp/README.md) · [worker/mcp-worker.mjs](worker/mcp-worker.mjs)

## Verified v2.0 Inventory

- **60 verified sites** (75 cited claims, 82 primary receipts) across **Prehistory (5)**, **Ancient Hydraulic Wewa (7+)**, **Early Brāhmī & Medieval Epigraphy (10 primary inscription gloss specimens)**, **Anurādhapura Sacred Precinct (11-site cluster)**, and **Later Kingdoms** (*Polonnaruwa* → *Kandy*).
- **6 primary-source journeys (37 stops)** including the 9-stop *Sacred Tooth Relic Migration* and 8-stop *Ancient Hydraulic Civilization Axis*.
- **Historical Century/Reign Timeline (8 snapshots)** & **Tri-Siṃhala Regional Overlay** (*Rajarata · Māyāraṭa · Ruhuṇa*).
- **25-district choropleth polygons** (ODbL 1.0 geoBoundaries LKA ADM2) lazy-loaded for MapLibre GL and the 2D archival SVG plate.
- **Offline Field Companion (PWA):** Installable Service Worker caching all verified shards + **Nearby Sites** (GPS + city-hub Haversine distances) + **OpenStreetMap / Google Maps Directions** for exact sites.
- **Living Directory:** 617 Arañña Senāsana (14 open-geocoded via OSM + reproducible [Wikidata CC0 SPARQL script](scripts/enrich-open-geo.mjs)) + 61 Regional Temple Profiles.
- **Optional Evidence & Claims Lab** (6 comparative audits) + **Shareable URL deep-links** + **GitHub Field-Story Intake**.

## Local Development, Verification & Deploy

```sh
npm ci
npm run verify-atlas
npm test
npm run dev
npm run build
npx -y firebase-tools@latest deploy --only hosting --project lanka-atlas
```
