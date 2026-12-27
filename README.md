# ලංකා සිතියම · Lanka Atlas

A standalone bilingual (Sinhala / English), citation-first historical geography and heritage atlas of Sri Lanka, connecting sacred sites, Mahāvaṃsa chronicle routes, stone inscriptions, and 25-district temple/Arañña counts.

- **Live Site (Firebase Hosting):** https://lanka-atlas.web.app/
- **Repository:** https://github.com/chamarairesh1982/lanka-atlas

## Core Principles

1. **Every place claim carries a receipt.** Citations point to verifiable primary editions (Geiger/Bode *Mahāvaṃsa*, Geiger/Rickmers *Cūḷavaṃsa*, GRETIL Pāli *Dhātuvaṃsa*, Faxian, UNESCO World Heritage, Siddham epigraphy, and IAHS `db.inscriptions.lk`).
2. **Strict epistemic separation.** Archaeological/epigraphic records, classical chronicles, living pilgrimage rituals, and local folklore are explicitly separated and never merged into a single claim of historical proof.
3. **Spatial precision is honest.** Fixed archaeological sites (e.g. Anurādhapura, Sigiriya, Tiriyaya) are distinguished from approximate chronicle zones (e.g. Tambapaṇṇi, Jambukola) via `coord_precision`.
4. **Accessible & zero-backend.** Runs as a static bundle with an interactive MapLibre GL map (Esri Dark Gray & Topographic basemaps, zero API keys), an offline-capable 2D SVG Sri Lanka atlas fallback, and a keyboard-accessible directory.

## Local Development, Verification & Deploy

```sh
npm ci
npm run verify-atlas
npm test
npm run dev
npm run build
npx -y firebase-tools@latest deploy --only hosting --project lanka-atlas
```
