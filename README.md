# ලංකා සිතියම · இலங்கை வரைபடம் · Lanka Atlas

A standalone trilingual (Sinhala / Tamil / English), citation-first historical geography, epigraphy, hydraulic, maritime, and living-heritage atlas of Sri Lanka—installable offline as a PWA, printable as A4 archival field sheets, and backed by both stdio and HTTP read-only MCP endpoints.

- **Live Site (Firebase Hosting):** https://lanka-atlas.web.app/
- **Repository:** https://github.com/chamarairesh1982/lanka-atlas
- **Read-Only MCP (Stdio & Cloudflare Worker):** [mcp/README.md](mcp/README.md) · [worker/mcp-worker.mjs](worker/mcp-worker.mjs)

## Verified v3.0 Inventory

- **80 verified sites** (95 cited claims, 102 primary receipts) across all 9 provinces—spanning **Prehistory & Protohistory (7)**, **Ancient Hydraulic Wewa & Canals**, **Maritime Ports & Forts**, **Early Brāhmī, Tamil Chola & Medieval Epigraphy (12 primary inscription & manuscript specimens)**, **Anurādhapura Sacred Precinct (11-site cluster)**, and **Later Kingdoms** (*Polonnaruwa* → *Kandy*).
- **Trilingual UI & Toponyms:** Full **සිංහල · தமிழ் · English** switcher (`?lang=ta`, `Noto Sans Tamil`, Tamil place names across 62 sites including *Velgam Vehera / வெல்கம் விகாரை*, *Kantarōdai / கந்தரோடை*, *Kōṇēśvaram / திருக்கோணேஸ்வரம்*, and *Nallūr / நல்லூர்*).
- **7 primary-source journeys (45 stops)** including the 9-stop *Sacred Tooth Relic Migration*, 8-stop *Ancient Hydraulic Civilization Axis*, and 8-stop *Ancient Maritime Ports & Coastal Heritage Circuit*.
- **Printable A4 Field Monographs & Journey Sheets:** Clean `@media print` layout stripping map chrome and printing full primary footnote URLs for offline field trips and classrooms.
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
