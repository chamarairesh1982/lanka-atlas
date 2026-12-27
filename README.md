# ලංකා ධම්ම සිතියම · Lanka Dhamma Atlas

A bilingual (Sinhala / English), citation-first spatial and historical geography atlas of Sri Lankan Buddhist heritage, connecting sacred sites, Mahāvaṃsa chronicle routes, stone inscriptions, and 25-district temple/Aranya counts into the **DhammaAtlas** ecosystem.

## Core Principles

1. **Every place claim carries a receipt.** Citations point to verifiable primary editions (Geiger/Bode *Mahāvaṃsa*, Geiger/Rickmers *Cūḷavaṃsa*, GRETIL Pāli *Dhātuvaṃsa*, Faxian, UNESCO World Heritage, Siddham epigraphy, and IAHS `db.inscriptions.lk`).
2. **Strict epistemic separation.** Archaeological/epigraphic records, classical chronicles, living pilgrimage rituals, and local folklore are explicitly separated and never merged into a single claim of historical proof.
3. **Spatial precision is honest.** Fixed archaeological sites (e.g. Anurādhapura, Sigiriya, Tiriyaya) are distinguished from approximate chronicle zones (e.g. Tambapaṇṇi, Jambukola) via `coord_precision`.
4. **Connected to the Dhamma.** Sites cross-link via stable ASCII IDs to `@dhamma-atlas/ontology`, **Tipiṭaka Cosmos**, **Jātaka Cosmos**, and **Mahāvaṃsa Knowledge Graph**.
5. **Accessible & zero-backend.** Runs as a static bundle with an interactive MapLibre GL map, an offline-capable 2D SVG Sri Lanka atlas fallback, and a keyboard-accessible directory.

## Local Development & Verification

```sh
npm ci
npm run verify-atlas
npm test
npm run dev
npm run build
```
