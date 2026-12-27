# ලංකා සිතියම · இலங்கை வரைபடம் · Lanka Atlas

A standalone trilingual (Sinhala / Tamil / English), citation-first historical geography, epigraphy, hydraulic, maritime, and living-heritage atlas of Sri Lanka—installable offline as a PWA, printable as A4 archival field sheets, and backed by both stdio and HTTP read-only MCP endpoints.

- **Live Site (Firebase Hosting):** https://lanka-atlas.web.app/
- **Repository:** https://github.com/chamarairesh1982/lanka-atlas
- **Read-Only MCP (Stdio & Cloudflare Worker):** [mcp/README.md](mcp/README.md) · [worker/mcp-worker.mjs](worker/mcp-worker.mjs)

## Verified v4.0 Inventory

- **100 verified sites** across all 9 provinces & multi-heritage traditions — spanning **Prehistory & Protohistory (7)**, **Ancient Hydraulic Wewa & Canals**, **Maritime Ports & Star Forts** (*Godavaya*, *Mantai*, *Galle Fort*, *Jaffna Fort*, *Matara Star Fort*), **Multi-Heritage Sanctuaries** (*Nallūr*, *Thirukōṇēśvaram*, *Thirukētheeśvaram*, *Munneswaram*, *Ketchimalai*, *Madhu*, *Saman Dēvālaya*), **Anurādhapura Sacred Precinct (11-site cluster)**, and **Later Kingdoms** (*Polonnaruwa* → *Kandy*).
- **100% Trilingual (`සිංහල · தமிழ் · English`)**: Native Tamil titles (`name_ta`) and native Tamil summaries (`summary_ta`) on all **100 sites** and all **7 routes**, plus `?lang=ta` and `Noto Sans Tamil`.
- **Interactive Epigraphy & Manuscript Archive (18 Primary Specimens):** Dedicated script-filterable reader covering Early Brāhmī, Later Brāhmī, Sanskrit Pallava-Grantha (*Kuchchaveli*, *Tiriyāya*), Chola & Kotte Tamil (*Velgam Vehera*, *Kōṇēśvaram*, *Munneswaram*), Gampola Bilingual (*Laṅkātilaka*), Royal Copper-Plate (*Panākaduwa*), and Palm-Leaf (*Mulkirigala*).
- **Ancient Hydraulic Feeder Canals Overlay (3 Cascades):** Toggleable map & 2D SVG flow lines for *Jaya Gaṅga / Yōda Äla*, *Älahära–Minnēriya–Kantalai*, and *Minipe–Mahaweli–Sorabora*.
- **Open-Data Research Downloads:** Auto-generated, SHA-256 verified **GeoJSON**, **UTF-8 CSV**, **BibTeX (`.bib`)**, and **Manifest JSON** exports in `public/downloads/` (one-click download inside Methodology modal).
- **7 primary-source journeys (45 stops)** + **Printable A4 Field Monographs & Journey Sheets** (`@media print`).
- **Historical Century/Reign Timeline (8 snapshots)** & **Tri-Siṃhala Regional Overlay** (*Rajarata · Māyāraṭa · Ruhuṇa*).
- **25-district choropleth polygons** (ODbL 1.0 geoBoundaries LKA ADM2) + **Offline PWA** + **Nearby Sites** + **617 Arañña Senāsana** + **61 Regional Profiles** + **Evidence Lab (6 audits)** + **7-tool Read-Only MCP (Stdio & Cloudflare HTTP Worker)** + **GitHub Actions CI**.

## Local Development, Verification & Deploy

```sh
npm ci
npm run verify-atlas
npm test
npm run dev
npm run build
npx -y firebase-tools@latest deploy --only hosting --project lanka-atlas
```
