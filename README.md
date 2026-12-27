# ලංකා සිතියම · Lanka Atlas

A standalone bilingual (Sinhala / English), citation-first historical geography and civilization atlas of Sri Lanka featuring 60 verified sites (Prehistory, Early Brāhmī Epigraphy, Ancient Hydraulic Wewa, Classical & Later Kingdoms), 6 primary-source routes, real 25-district boundaries, Anurādhapura Sacred Precinct clustering, an optional Evidence & Claims Lab, a 617-entry Arañña + 61 Regional Profiles directory, shareable URL deep-links, and a zero-dependency read-only MCP server.

- **Live Site (Firebase Hosting):** https://lanka-atlas.web.app/
- **Repository:** https://github.com/chamarairesh1982/lanka-atlas
- **Read-Only MCP Server:** [mcp/README.md](mcp/README.md)

## Verified v1.0 Inventory

- **60 verified sites** (75 cited claims, 82 primary receipts):
  - **Prehistory & Megalithic (5):** *Fa-Hien Lena*, *Batadombalena*, *Kitulgala Belilena*, *Ibbankatuwa*, *Pomparippu*.
  - **Ancient Hydraulic Civilization (7+):** *Abhaya Wewa (Basawakkulama)*, *Tissa Wewa*, *Jaya Ganga (Yoda Ela)*, *Kalāwewa*, *Minneriya*, *Padaviya*, *Kantalai*, *Parākrama Samudra*, *Sorabora Wewa*.
  - **Classical & Later Kingdoms:** *Anurādhapura* (11-site Sacred Precinct cluster), *Polonnaruwa*, *Beligala*, *Dambadeniya*, *Yapahuwa*, *Kurunegala*, *Gampola*, *Kotte*, *Delgamuwa*, *Kandy*.
  - **Epigraphy Landmarks:** *Rajagala*, *Vallipuram*, *Tiriyāya*, *Ambagamuwa*, *Tonigala*, *Situlpahuwa*, *Dimbulagala*, *Kudumbigala*, *Bambaragala*.
- **6 primary-source journeys (37 stops):** Three Chronicle Visits, Arrival of Mahinda, Sanghamittā's Bodhi Voyage, Relics & Canon Writing, **Sacred Tooth Relic Migration (9 stops)**, and **Ancient Hydraulic Civilization Axis (8 stops)**.
- **25-district choropleth polygons** (ODbL 1.0 geoBoundaries LKA ADM2) lazy-loaded on demand for both MapLibre GL and the 2D archival SVG plate.
- **Optional Evidence & Claims Lab** (6 comparative primary-source audits, off by default).
- **Living Directory:** 617 Arañña Senāsana (13 open-geocoded with OSM/Wikidata jump pins; remainder honestly DS-level) + 61 Regional Temple Profiles filterable by topic.
- **Shareable URL deep-links** (`?site=`, `?route=&stop=`, `?district=`, `?era=`, `?tier=`, `?lab=1`, `?view=`, `?lang=`) and structured **Contribute Source / Village Story** GitHub Issue intake.

## Local Development, Verification & Deploy

```sh
npm ci
npm run verify-atlas
npm test
npm run dev
npm run build
npx -y firebase-tools@latest deploy --only hosting --project lanka-atlas
```
