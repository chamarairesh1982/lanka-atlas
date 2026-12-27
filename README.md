# ලංකා සිතියම · Lanka Atlas

A standalone bilingual (Sinhala / English), citation-first historical geography and heritage atlas of Sri Lanka featuring real 25-district boundaries, Anurādhapura Sacred Precinct clustering, Later Kingdoms & Epigraphy layers, an optional Comparative Evidence Lab, and a 617-entry Arañña Senāsana directory.

- **Live Site (Firebase Hosting):** https://lanka-atlas.web.app/
- **Repository:** https://github.com/chamarairesh1982/lanka-atlas

## Highlights (v0.2)

- **48 verified Sri Lankan sites** (62 cited claims, 67 primary receipts) spanning Chronicle Visits, Early Anurādhapura, Classic Kingdoms, Later Kingdoms (*Polonnaruwa*, *Beligala*, *Dambadeniya*, *Yapahuwa*, *Kurunegala*, *Gampola*, *Kotte*, *Delgamuwa*, *Kandy*), and Early Brāhmī / Epigraphy landmarks (*Rajagala*, *Situlpahuwa*, *Dimbulagala*, *Tonigala*, *Kudumbigala*, *Tiriyāya*, *Vallipuram*, *Ambagamuwa*, *Bambaragala*).
- **5 directed primary-source routes (29 stops)** including the 9-stop **Sacred Tooth Relic Migration** (5th–16th c. CE).
- **Real 25-district choropleth polygons** (ODbL 1.0 geoBoundaries LKA ADM2) in both MapLibre GL and the 2D archival SVG plate, reconciling 12,377 directory rows, 10,499 Parliament-registered vihāras, 19,384 DBA dashboard entries, and 617 Arañña Senāsana.
- **Anurādhapura Sacred Precinct clustering** at island zoom that expands cleanly into all 9 monuments on click.
- **Optional Evidence & Claims Lab** (6 comparative audits separating epigraphy, chronicles, and modern geographical proposals).
- **617 Arañña Senāsana Directory** filterable by District and Divisional Secretariat (honestly labelled district/DS-level without unverified GPS coordinates).

## Local Development, Verification & Deploy

```sh
npm ci
npm run verify-atlas
npm test
npm run dev
npm run build
npx -y firebase-tools@latest deploy --only hosting --project lanka-atlas
```
