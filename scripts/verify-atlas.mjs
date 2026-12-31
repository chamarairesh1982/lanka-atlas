import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const publicDataDir = path.join(rootDir, 'public', 'data');
const publicDownloadsDir = path.join(rootDir, 'public', 'downloads');

const SRI_LANKA_BOUNDS = {
  minLat: 5.85,
  maxLat: 9.90,
  minLng: 79.50,
  maxLng: 82.00,
};

const VALID_TIERS = new Set(['epigraphy', 'chronicle', 'ritual', 'folklore']);
const VALID_PRECISION = new Set(['exact', 'complex', 'approximate_zone']);
const VALID_ERAS = new Set([
  'prehistory',
  'chronicle_visits',
  'early_anuradhapura',
  'classic_kingdoms',
  'medieval_to_living',
]);
const VALID_CATEGORIES = new Set([
  'sacred_site',
  'capital',
  'monument',
  'inscription',
  'forest_monastery',
  'prehistory',
  'hydraulic',
]);

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath, 'utf8').replaceAll('\r\n', '\n');
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function readJson(name) {
  const filePath = path.join(dataDir, name);
  return {
    filePath,
    sha256: sha256File(filePath),
    data: JSON.parse(fs.readFileSync(filePath, 'utf8')),
  };
}

const errors = [];
function fail(msg) {
  errors.push(msg);
}

const sitesFile = readJson('atlas-sites.json');
const routesFile = readJson('atlas-routes.json');
const districtsFile = readJson('districts-summary.json');
const geoFile = readJson('sri-lanka-districts.geo.json');
const aranyaFile = readJson('aranya-directory.json');
const profilesFile = readJson('regional-profiles.json');
const labFile = readJson('evidence-lab.json');
const timelineFile = readJson('historical-timeline.json');
const canalsFile = readJson('hydraulic-canals.json');
const mediaFile = readJson('site-media.json');
const rulersFile = readJson('rulers-index.json');

const { sites } = sitesFile.data;
const { routes } = routesFile.data;
const { districts, reconciliation } = districtsFile.data;
const { features: geoFeatures } = geoFile.data;
const { entries: aranyaEntries } = aranyaFile.data;
const { profiles } = profilesFile.data;
const { audits: labAudits } = labFile.data;
const { regions: histRegions, reigns: histReigns } = timelineFile.data;
const { canals: hydraulicCanals } = canalsFile.data;
const { media: siteMediaMap } = mediaFile.data;
const { entries: rulersEntries } = rulersFile.data;

if (!Array.isArray(districts) || districts.length !== 25) {
  fail(`Expected exactly 25 districts, got ${districts?.length}`);
}

const districtIds = new Set();
let totalTemples = 0;
let totalAranyas = 0;
for (const d of districts) {
  if (!/^[a-z0-9_]+$/.test(d.id)) fail(`Invalid district id: ${d.id}`);
  if (districtIds.has(d.id)) fail(`Duplicate district id: ${d.id}`);
  districtIds.add(d.id);
  if (!d.name_si || !d.name_en || !d.province_si || !d.province_en) {
    fail(`Missing bilingual names for district ${d.id}`);
  }
  if (
    d.lat < SRI_LANKA_BOUNDS.minLat ||
    d.lat > SRI_LANKA_BOUNDS.maxLat ||
    d.lng < SRI_LANKA_BOUNDS.minLng ||
    d.lng > SRI_LANKA_BOUNDS.maxLng
  ) {
    fail(`District ${d.id} centroid outside Sri Lanka bounds`);
  }
  totalTemples += d.temple_directory_rows;
  totalAranyas += d.aranya_rows;
}

if (totalTemples !== reconciliation.directory_district_rows_total) {
  fail(`District temple rows sum (${totalTemples}) != reconciliation total (${reconciliation.directory_district_rows_total})`);
}
if (totalAranyas !== reconciliation.directory_aranya_rows_total) {
  fail(`District aranya rows sum (${totalAranyas}) != reconciliation total (${reconciliation.directory_aranya_rows_total})`);
}

if (!Array.isArray(geoFeatures) || geoFeatures.length !== 25) {
  fail(`Expected 25 GeoJSON district features, got ${geoFeatures?.length}`);
} else {
  for (const f of geoFeatures) {
    if (!districtIds.has(f.properties?.id)) {
      fail(`GeoJSON feature has unknown district id: ${f.properties?.id}`);
    }
  }
}

let geocodedAranyas = 0;
if (!Array.isArray(aranyaEntries) || aranyaEntries.length !== totalAranyas) {
  fail(`Aranya directory count (${aranyaEntries?.length}) != expected (${totalAranyas})`);
} else {
  for (const a of aranyaEntries) {
    if (!districtIds.has(a.district_id)) fail(`Aranya ${a.id} has unknown district_id ${a.district_id}`);
    if (!a.name?.trim()) fail(`Aranya ${a.id} missing name`);
    if (typeof a.lat === 'number' && typeof a.lng === 'number') {
      geocodedAranyas++;
      if (
        a.lat < SRI_LANKA_BOUNDS.minLat ||
        a.lat > SRI_LANKA_BOUNDS.maxLat ||
        a.lng < SRI_LANKA_BOUNDS.minLng ||
        a.lng > SRI_LANKA_BOUNDS.maxLng
      ) {
        fail(`Aranya ${a.id} coordinates out of Sri Lanka bounds`);
      }
    }
  }
}

if (!Array.isArray(profiles) || profiles.length !== 61) {
  fail(`Expected 61 regional profiles, got ${profiles?.length}`);
} else {
  for (const p of profiles) {
    if (!p.name?.trim() || !/^https?:\/\//.test(p.url || '')) {
      fail(`Malformed regional profile ${p.id}`);
    }
  }
}

const siteIds = new Set();
let totalClaims = 0;
let totalCitations = 0;
let mahavamsaLinkedCount = 0;
let ontologyLinkedCount = 0;
const tierCounts = { epigraphy: 0, chronicle: 0, ritual: 0, folklore: 0 };

for (const s of sites) {
  if (!/^[a-z0-9_]+$/.test(s.id)) fail(`Invalid site id: ${s.id}`);
  if (siteIds.has(s.id)) fail(`Duplicate site id: ${s.id}`);
  siteIds.add(s.id);

  if (!s.name_si?.trim() || !s.name_en?.trim()) fail(`Missing bilingual name on ${s.id}`);
  if (!s.summary_si?.trim() || !s.summary_en?.trim()) fail(`Missing bilingual summary on ${s.id}`);
  if (!districtIds.has(s.district_id)) fail(`Unknown district_id '${s.district_id}' on ${s.id}`);
  if (!VALID_CATEGORIES.has(s.category)) fail(`Invalid category '${s.category}' on ${s.id}`);
  if (!VALID_PRECISION.has(s.coord_precision)) fail(`Invalid coord_precision '${s.coord_precision}' on ${s.id}`);
  if (!VALID_TIERS.has(s.primary_tier)) fail(`Invalid primary_tier '${s.primary_tier}' on ${s.id}`);
  if (!Array.isArray(s.eras) || s.eras.length === 0) fail(`Missing eras on ${s.id}`);
  for (const era of s.eras) {
    if (!VALID_ERAS.has(era)) fail(`Invalid era '${era}' on ${s.id}`);
  }
  if (
    typeof s.lat !== 'number' ||
    typeof s.lng !== 'number' ||
    s.lat < SRI_LANKA_BOUNDS.minLat ||
    s.lat > SRI_LANKA_BOUNDS.maxLat ||
    s.lng < SRI_LANKA_BOUNDS.minLng ||
    s.lng > SRI_LANKA_BOUNDS.maxLng
  ) {
    fail(`Coordinates out of Sri Lanka bounds on ${s.id}: (${s.lat}, ${s.lng})`);
  }
  if (!Array.isArray(s.claims) || s.claims.length === 0) {
    fail(`Site ${s.id} must have at least one cited evidence claim`);
  } else {
    for (const c of s.claims) {
      totalClaims++;
      if (!VALID_TIERS.has(c.tier)) fail(`Invalid claim tier '${c.tier}' on ${s.id}`);
      else tierCounts[c.tier]++;
      if (!c.text_si?.trim() || !c.text_en?.trim()) fail(`Missing bilingual claim text on ${s.id}`);
      if (!Array.isArray(c.citations) || c.citations.length === 0) {
        fail(`Uncited claim on ${s.id}: ${c.text_en}`);
      }
      for (const cit of c.citations) {
        totalCitations++;
        if (!cit.work?.trim() || !cit.locator?.trim() || !/^https?:\/\//.test(cit.url || '')) {
          fail(`Malformed citation on ${s.id}: ${JSON.stringify(cit)}`);
        }
      }
    }
  }
  if (s.mahavamsa_id) mahavamsaLinkedCount++;
  if (Array.isArray(s.ontology_concepts) && s.ontology_concepts.length > 0) ontologyLinkedCount++;
}

const routeIds = new Set();
let totalRouteStops = 0;
for (const r of routes) {
  if (!/^[a-z0-9_]+$/.test(r.id)) fail(`Invalid route id: ${r.id}`);
  if (routeIds.has(r.id)) fail(`Duplicate route id: ${r.id}`);
  routeIds.add(r.id);
  if (!r.name_si?.trim() || !r.name_en?.trim()) fail(`Missing bilingual name on route ${r.id}`);
  if (!VALID_ERAS.has(r.era)) fail(`Invalid era on route ${r.id}`);
  if (!VALID_TIERS.has(r.evidence_tier)) fail(`Invalid evidence_tier on route ${r.id}`);
  if (!Array.isArray(r.stops) || r.stops.length < 2) fail(`Route ${r.id} must have at least 2 stops`);
  for (const stop of r.stops) {
    totalRouteStops++;
    if (!siteIds.has(stop.site_id)) fail(`Route ${r.id} references unknown site_id '${stop.site_id}'`);
    if (!stop.step_si?.trim() || !stop.step_en?.trim()) fail(`Missing bilingual step label on route ${r.id} stop ${stop.site_id}`);
    if (!stop.citation?.url || !/^https?:\/\//.test(stop.citation.url)) fail(`Missing valid citation URL on route ${r.id} stop ${stop.site_id}`);
  }
}

if (!Array.isArray(labAudits) || labAudits.length === 0) {
  fail('Evidence Lab must have at least one comparative audit');
} else {
  for (const audit of labAudits) {
    if (!siteIds.has(audit.linked_site_id)) {
      fail(`Evidence audit ${audit.id} links to unknown site ${audit.linked_site_id}`);
    }
    if (!Array.isArray(audit.citations) || audit.citations.length === 0) {
      fail(`Evidence audit ${audit.id} missing citations`);
    }
  }
}

if (!Array.isArray(histRegions) || histRegions.length !== 3) {
  fail(`Expected 3 tripartite historical regions, got ${histRegions?.length}`);
} else {
  const covered = new Set();
  for (const reg of histRegions) {
    for (const dId of reg.district_ids || []) {
      if (!districtIds.has(dId)) fail(`Region ${reg.id} references unknown district ${dId}`);
      covered.add(dId);
    }
  }
  if (covered.size !== 25) fail(`Tripartite regions must cover all 25 districts, got ${covered.size}`);
}

if (!Array.isArray(histReigns) || histReigns.length < 6) {
  fail('Historical timeline must have at least 6 reign snapshots');
} else {
  for (const r of histReigns) {
    if (!siteIds.has(r.capital_id)) fail(`Reign ${r.id} references unknown capital ${r.capital_id}`);
    for (const sid of r.highlight_site_ids || []) {
      if (!siteIds.has(sid)) fail(`Reign ${r.id} references unknown highlight site ${sid}`);
    }
  }
}

if (!Array.isArray(hydraulicCanals) || hydraulicCanals.length < 3) {
  fail('Expected at least 3 verified ancient hydraulic canals');
} else {
  for (const c of hydraulicCanals) {
    if (!siteIds.has(c.linked_site_id)) {
      fail(`Canal ${c.id} references unknown linked_site_id ${c.linked_site_id}`);
    }
    if (!Array.isArray(c.coordinates) || c.coordinates.length < 2) {
      fail(`Canal ${c.id} must have >= 2 coordinate pairs`);
    } else {
      for (const [lng, lat] of c.coordinates) {
        if (
          lat < SRI_LANKA_BOUNDS.minLat ||
          lat > SRI_LANKA_BOUNDS.maxLat ||
          lng < SRI_LANKA_BOUNDS.minLng ||
          lng > SRI_LANKA_BOUNDS.maxLng
        ) {
          fail(`Canal ${c.id} coordinate out of bounds: (${lat}, ${lng})`);
        }
      }
    }
  }
}

if (!Array.isArray(rulersEntries) || rulersEntries.length < 10) {
  fail('Expected at least 10 entries in rulers-index.json');
} else {
  for (const r of rulersEntries) {
    for (const sid of r.site_ids || []) {
      if (!siteIds.has(sid)) fail(`Ruler/Corpus ${r.id} references unknown site_id ${sid}`);
    }
  }
}

for (const [sid, m] of Object.entries(siteMediaMap || {})) {
  if (!siteIds.has(sid)) fail(`site-media.json references unknown site_id ${sid}`);
  if (!/^https:\/\//.test(m.image_url || '') || !/^https:\/\//.test(m.commons_url || '')) {
    fail(`Malformed media URLs for ${sid}`);
  }
}

if (errors.length > 0) {
  console.error('❌ Atlas verification FAILED:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

// Mirror lazy-loaded shards cleanly into public/data/ for on-demand fetching (zero drift)
fs.mkdirSync(publicDataDir, { recursive: true });
const LAZY_SHARDS = [
  'sri-lanka-districts.geo.json',
  'aranya-directory.json',
  'regional-profiles.json',
  'evidence-lab.json',
  'historical-timeline.json',
  'hydraulic-canals.json',
  'site-media.json',
  'rulers-index.json',
];
for (const shard of LAZY_SHARDS) {
  fs.copyFileSync(path.join(dataDir, shard), path.join(publicDataDir, shard));
}

const manifest = {
  schema_version: 5,
  verified: true,
  counts: {
    sites: sites.length,
    routes: routes.length,
    route_stops: totalRouteStops,
    districts: districts.length,
    district_geojson_features: geoFeatures.length,
    evidence_claims: totalClaims,
    primary_citations: totalCitations,
    evidence_lab_audits: labAudits.length,
    regional_profiles: profiles.length,
    timeline_reigns: histReigns.length,
    epigraphy_specimens: sites.filter((s) => Boolean(s.epigraphy_excerpt)).length,
    hydraulic_canals: hydraulicCanals.length,
    site_media_plates: Object.keys(siteMediaMap || {}).length,
    rulers_index_entries: rulersEntries.length,
    mahavamsa_linked_sites: mahavamsaLinkedCount,
    ontology_linked_sites: ontologyLinkedCount,
    temple_directory_rows: totalTemples,
    aranya_directory_rows: aranyaEntries.length,
    aranya_geocoded_rows: geocodedAranyas,
    claims_by_tier: tierCounts,
  },
  files: {
    'atlas-sites.json': sitesFile.sha256,
    'atlas-routes.json': routesFile.sha256,
    'districts-summary.json': districtsFile.sha256,
    'sri-lanka-districts.geo.json': geoFile.sha256,
    'aranya-directory.json': aranyaFile.sha256,
    'regional-profiles.json': profilesFile.sha256,
    'evidence-lab.json': labFile.sha256,
    'historical-timeline.json': timelineFile.sha256,
    'hydraulic-canals.json': canalsFile.sha256,
    'site-media.json': mediaFile.sha256,
    'rulers-index.json': rulersFile.sha256,
  },
};

fs.writeFileSync(
  path.join(dataDir, 'manifest.json'),
  JSON.stringify(manifest, null, 2) + '\n',
  'utf8',
);

// Auto-generate Open-Data Research Exports (GeoJSON, CSV, BibTeX, Manifest)
fs.mkdirSync(publicDownloadsDir, { recursive: true });

const sitesGeoJson = {
  type: 'FeatureCollection',
  name: 'Lanka Atlas Verified Heritage Sites',
  generated_from: 'https://lankaatlas.org/',
  features: sites.map((s) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [s.lng, s.lat] },
    properties: {
      id: s.id,
      name_en: s.name_en,
      name_si: s.name_si,
      name_ta: s.name_ta || '',
      district_id: s.district_id,
      category: s.category,
      primary_tier: s.primary_tier,
      coord_precision: s.coord_precision,
      eras: s.eras,
      summary_en: s.summary_en,
      summary_si: s.summary_si,
      summary_ta: s.summary_ta || '',
      epigraphy_source: s.epigraphy_excerpt?.source_id || null,
      citations: s.claims.flatMap((cl) => cl.citations.map((ci) => `${ci.work} (${ci.locator}): ${ci.url}`)),
    },
  })),
};
fs.writeFileSync(
  path.join(publicDownloadsDir, 'lanka-atlas-sites.geojson'),
  JSON.stringify(sitesGeoJson, null, 2) + '\n',
  'utf8',
);

const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const csvLines = [
  'id,name_en,name_si,name_ta,district_id,category,primary_tier,coord_precision,lat,lng,eras,claims_count,primary_citation_urls',
  ...sites.map((s) =>
    [
      s.id,
      s.name_en,
      s.name_si,
      s.name_ta || '',
      s.district_id,
      s.category,
      s.primary_tier,
      s.coord_precision,
      s.lat,
      s.lng,
      s.eras.join('|'),
      s.claims.length,
      s.claims.flatMap((c) => c.citations.map((ci) => ci.url)).join(' ; '),
    ]
      .map(csvEsc)
      .join(','),
  ),
];
fs.writeFileSync(
  path.join(publicDownloadsDir, 'lanka-atlas-sites.csv'),
  '\uFEFF' + csvLines.join('\n') + '\n',
  'utf8',
);

const bibSeen = new Map();
let bibIdx = 1;
const collectCitation = (cit, siteRef) => {
  const key = `${cit.work}|||${cit.url}`;
  if (!bibSeen.has(key)) {
    bibSeen.set(key, { id: `lanka_atlas_ref_${String(bibIdx++).padStart(3, '0')}`, cit, refs: new Set([siteRef]) });
  } else {
    bibSeen.get(key).refs.add(siteRef);
  }
};
for (const s of sites) {
  for (const cl of s.claims) {
    for (const ci of cl.citations) collectCitation(ci, s.id);
  }
}
for (const r of routes) {
  for (const st of r.stops) collectCitation(st.citation, r.id);
}
for (const c of hydraulicCanals) {
  collectCitation(c.citation, c.id);
}
const bibTex = [
  '% Lanka Atlas — Primary Source Bibliography (Auto-generated by verify-atlas.mjs)',
  '% Live Atlas: https://lankaatlas.org/',
  '',
  ...Array.from(bibSeen.values()).map(
    ({ id, cit, refs }) =>
      `@misc{${id},\n  title = {${cit.work.replace(/[{}]/g, '')}},\n  note = {${cit.locator.replace(/[{}]/g, '')}; Cited in: ${Array.from(refs).slice(0, 6).join(', ')}},\n  howpublished = {\\url{${cit.url}}}\n}`,
  ),
].join('\n\n') + '\n';
fs.writeFileSync(path.join(publicDownloadsDir, 'lanka-atlas-bibliography.bib'), bibTex, 'utf8');
fs.copyFileSync(
  path.join(dataDir, 'manifest.json'),
  path.join(publicDownloadsDir, 'lanka-atlas-manifest.json'),
);

console.log(
  `✅ Atlas verified: ${sites.length} sites, ${routes.length} routes (${totalRouteStops} stops), ${totalClaims} claims (${totalCitations} citations), ${manifest.counts.epigraphy_specimens} epigraphy specimens, ${hydraulicCanals.length} hydraulic canals, ${labAudits.length} lab audits, ${profiles.length} regional profiles, ${districts.length} GeoJSON districts (${totalTemples} temple rows, ${aranyaEntries.length} aranyas [${geocodedAranyas} geocoded]).`,
);
