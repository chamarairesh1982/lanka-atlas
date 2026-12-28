# ලංකා සිතියම · இலங்கை வரைபடம் · Lanka Atlas

A standalone trilingual (Sinhala / Tamil / English), citation-first historical geography, epigraphy, hydraulic, maritime, and living-heritage atlas of Sri Lanka—installable offline as a PWA, printable as A4 archival field sheets, and backed by both stdio and HTTP read-only MCP endpoints.

- **Live Site (Firebase Hosting):** https://lanka-atlas.web.app/
- **Repository:** https://github.com/chamarairesh1982/lanka-atlas
- **Read-Only MCP (Stdio & Cloudflare Worker):** [mcp/README.md](mcp/README.md) · [worker/mcp-worker.mjs](worker/mcp-worker.mjs)

## Verified v5.0 Inventory

- **100 verified sites** across all 9 provinces & multi-heritage traditions — spanning **Prehistory & Protohistory (7)**, **Ancient Hydraulic Wewa & Canals**, **Maritime Ports & Star Forts** (*Godavaya*, *Mantai*, *Galle Fort*, *Jaffna Fort*, *Matara Star Fort*), **Multi-Heritage Sanctuaries** (*Nallūr*, *Thirukōṇēśvaram*, *Thirukētheeśvaram*, *Munneswaram*, *Ketchimalai*, *Madhu*, *Saman Dēvālaya*), **Anurādhapura Sacred Precinct (11-site cluster)**, and **Later Kingdoms** (*Polonnaruwa* → *Kandy*).
- **100% Trilingual (`සිංහල · தமிழ் · English`)**: Native Tamil titles (`name_ta`) and native Tamil summaries (`summary_ta`) on all **100 sites** and all **9 routes**, plus `?lang=ta` and `Noto Sans Tamil`.
- **9 primary-source journeys (62 stops)** — including *Evolution of Sri Lankan Scripts & Epigraphy* (9 stops) and *Island-Wide Multi-Heritage & Pañca Īśvaram Coastal Circuit* (8 stops).
- **Connected Exploration & Audio Guide:** Side-by-side **Compare Two Sites** modal, **Nearby Verified Sites (≤ 30 km)** inside every Monograph, zero-backend **Web Speech Audio Guide** in Monographs & Journeys, and **Printable A4 Field Sheets**.
- **Embeddable Widget (`?embed=1`) & Map Pin-Picker:** Chrome-free `<iframe>` embed mode with one-click copy, plus an in-app **Submit Source / Village Story** drawer with interactive map coordinate picking.
- **Interactive Epigraphy Archive (18 Specimens) + Ancient Hydraulic Canals (3 Cascades) + Open-Data Downloads (GeoJSON / CSV / BibTeX / Manifest).**
- **Code-Split Performance + Offline PWA + 7-Tool Read-Only MCP (Stdio & Cloudflare Worker) + GitHub Actions CI/CD.**

## Local Development, Verification & Deploy

```sh
npm ci
npm run verify-atlas
npm test
npm run dev
npm run build
npx -y firebase-tools@latest deploy --only hosting --project lanka-atlas
```
