#!/usr/bin/env node
/**
 * Reproducible Open Geocoding Enrichment Script (Wikidata CC0 SPARQL)
 * Matches Sri Lankan Buddhist monasteries/temples with verified Wikidata coordinates
 * conservatively against data/aranya-directory.json using normalized Sinhala/English tokens
 * and district sanity bounds. Never fabricates coordinates.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const aranyaPath = path.join(rootDir, 'data', 'aranya-directory.json');

const SPARQL_QUERY = `
SELECT ?item ?itemLabel ?siLabel ?coord WHERE {
  ?item wdt:P17 wd:Q854 .
  ?item wdt:P625 ?coord .
  { ?item wdt:P31/wdt:P279* wd:Q44613 . } UNION { ?item wdt:P31/wdt:P279* wd:Q5393308 . }
  OPTIONAL { ?item rdfs:label ?siLabel FILTER(LANG(?siLabel) = "si") }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,si". }
}
LIMIT 600
`;

function parseWktPoint(wkt) {
  const m = /Point\(([-\d.]+)\s+([-\d.]+)\)/i.exec(wkt || '');
  if (!m) return null;
  return { lng: Number(Number(m[1]).toFixed(4)), lat: Number(Number(m[2]).toFixed(4)) };
}

function norm(s) {
  return (s || '')
    .toLowerCase()
    .replace(/ආරණ්‍ය|සේනාසනය|විහාරය|රජමහා|පුරාණ|ශ්‍රී|ශ්‍රි|temple|monastery|vihara|aranya/gi, '')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .trim();
}

async function run() {
  const url =
    'https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(SPARQL_QUERY);
  const res = await fetch(url, {
    headers: {
      Accept: 'application/sparql-results+json',
      'User-Agent': 'LankaAtlasOpenGeocoder/2.0 (https://github.com/chamarairesh1982/lanka-atlas)',
    },
  });
  if (!res.ok) {
    console.error(`Wikidata SPARQL returned HTTP ${res.status}`);
    process.exit(1);
  }
  const json = await res.json();
  const wdItems = [];
  for (const row of json.results.bindings) {
    const pt = parseWktPoint(row.coord?.value);
    if (!pt) continue;
    if (pt.lat < 5.85 || pt.lat > 9.9 || pt.lng < 79.5 || pt.lng > 82.0) continue;
    const siKey = norm(row.siLabel?.value);
    if (siKey.length < 4) continue;
    wdItems.push({
      qid: row.item?.value?.split('/').pop(),
      si: row.siLabel?.value || '',
      en: row.itemLabel?.value || '',
      siKey,
      ...pt,
    });
  }

  const ar = JSON.parse(fs.readFileSync(aranyaPath, 'utf8'));
  let added = 0;
  for (const entry of ar.entries) {
    if (typeof entry.lat === 'number') continue;
    const key = norm(entry.name);
    if (key.length < 5) continue;
    const hit = wdItems.find((w) => w.siKey === key);
    if (hit) {
      entry.lat = hit.lat;
      entry.lng = hit.lng;
      entry.coord_source = `Wikidata CC0 (${hit.qid})`;
      added++;
    }
  }

  ar.geocoded_count = ar.entries.filter((e) => typeof e.lat === 'number').length;
  fs.writeFileSync(aranyaPath, JSON.stringify(ar));
  console.log(
    `Wikidata scanned ${wdItems.length} Sinhala-labelled Sri Lankan sites; added ${added} exact matches (total geocoded Araññas: ${ar.geocoded_count}).`,
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
