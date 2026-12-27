import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ANURADHAPURA_PRECINCT_IDS,
  ATLAS_DISTRICTS,
  ATLAS_MANIFEST,
  ATLAS_ROUTES,
  ATLAS_SITES,
  DISTRICT_RECONCILIATION,
  SITE_BY_ID,
  buildContributeIssueUrl,
  filterSites,
  getRouteCoordinates,
} from '../src/data.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadData(name: string) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, 'data', name), 'utf8'));
}

describe('Lanka Atlas v3.0 data integrity & filtering', () => {
  it('loads all 25 Sri Lankan districts + real ODbL GeoJSON polygons with reconciled totals', () => {
    const geo = loadData('sri-lanka-districts.geo.json');
    assert.equal(ATLAS_DISTRICTS.length, 25);
    assert.equal(geo.features.length, 25);
    const temples = ATLAS_DISTRICTS.reduce((sum, d) => sum + d.temple_directory_rows, 0);
    const aranyas = ATLAS_DISTRICTS.reduce((sum, d) => sum + d.aranya_rows, 0);
    assert.equal(temples, DISTRICT_RECONCILIATION.directory_district_rows_total);
    assert.equal(temples, 12377);
    assert.equal(aranyas, DISTRICT_RECONCILIATION.directory_aranya_rows_total);
    assert.equal(aranyas, 617);
  });

  it('loads 617 Arañña entries (with open-geocoded entries) and 61 regional profiles', () => {
    const aranya = loadData('aranya-directory.json');
    const profiles = loadData('regional-profiles.json');
    assert.equal(aranya.count, 617);
    assert.equal(aranya.entries.length, 617);
    assert.ok(aranya.geocoded_count >= 10);
    assert.equal(profiles.count, 61);
    assert.equal(profiles.profiles.length, 61);
  });

  it('includes 80 sites spanning Prehistory, Hydraulic Wewa, Coastal Ports, Later Kingdoms, and Epigraphy', () => {
    assert.equal(ATLAS_SITES.length, 80);
    assert.equal(ANURADHAPURA_PRECINCT_IDS.size, 11);
    for (const id of [
      'lk_fahien_lena',
      'lk_batadombalena',
      'lk_ibbankatuwa',
      'lk_yoda_ela',
      'lk_parakrama_samudra',
      'lk_padaviya',
      'lk_sorabora',
      'lk_rajagala',
      'lk_polonnaruwa',
      'lk_dambadeniya',
      'lk_velgam_vehera',
      'lk_mulkirigala',
      'lk_kantarodai',
      'lk_mantai',
      'lk_devinuwara',
    ]) {
      assert.ok(SITE_BY_ID.has(id), `Missing site ${id}`);
    }
    const tamilNamedCount = ATLAS_SITES.filter((s) => Boolean(s.name_ta)).length;
    assert.ok(tamilNamedCount >= 60, `Expected >= 60 Tamil-named sites, got ${tamilNamedCount}`);
    for (const site of ATLAS_SITES) {
      assert.ok(site.claims.length > 0);
      for (const claim of site.claims) {
        assert.ok(claim.citations.length > 0, `Uncited claim on ${site.id}`);
      }
    }
  });

  it('resolves all 7 routes (including Tooth Relic, Hydraulic Civilization & Ancient Ports) to valid coordinates', () => {
    assert.equal(ATLAS_ROUTES.length, 7);
    const toothRoute = ATLAS_ROUTES.find((r) => r.id === 'route_tooth_relic');
    const hydraulicRoute = ATLAS_ROUTES.find((r) => r.id === 'route_hydraulic_civilization');
    const portsRoute = ATLAS_ROUTES.find((r) => r.id === 'route_ancient_ports');
    assert.ok(toothRoute && toothRoute.stops.length === 9);
    assert.ok(hydraulicRoute && hydraulicRoute.stops.length === 8);
    assert.ok(portsRoute && portsRoute.stops.length === 8);
    for (const route of ATLAS_ROUTES) {
      const coords = getRouteCoordinates(route);
      assert.equal(coords.length, route.stops.length);
    }
  });

  it('loads all 6 Evidence Lab audits and mirrors lazy shards to public/data/', () => {
    const lab = loadData('evidence-lab.json');
    assert.equal(lab.audits.length, 6);
    for (const shard of [
      'sri-lanka-districts.geo.json',
      'aranya-directory.json',
      'regional-profiles.json',
      'evidence-lab.json',
    ]) {
      assert.ok(
        fs.existsSync(path.join(rootDir, 'public', 'data', shard)),
        `Missing mirrored public shard ${shard}`,
      );
    }
  });

  it('filters sites accurately and builds valid GitHub contribute URLs', () => {
    const pre = filterSites(ATLAS_SITES, {
      query: '',
      era: 'prehistory',
      tier: 'all',
      districtId: 'all',
    });
    assert.equal(pre.length, 7);

    const tamilMatch = filterSites(ATLAS_SITES, {
      query: 'வெல்கம்',
      era: 'all',
      tier: 'all',
      districtId: 'all',
    });
    assert.equal(tamilMatch.length, 1);
    assert.equal(tamilMatch[0].id, 'lk_velgam_vehera');

    const site = SITE_BY_ID.get('lk_mihintale')!;
    const url = buildContributeIssueUrl(site);
    assert.ok(url.startsWith('https://github.com/chamarairesh1982/lanka-atlas/issues/new?'));
    assert.ok(url.includes('lk_mihintale'));
  });

  it('keeps manifest verified counts synchronized with loaded datasets', () => {
    assert.equal(ATLAS_MANIFEST.verified, true);
    assert.equal(ATLAS_MANIFEST.counts.sites, 80);
    assert.equal(ATLAS_MANIFEST.counts.routes, 7);
    assert.equal(ATLAS_MANIFEST.counts.districts, 25);
    assert.equal(ATLAS_MANIFEST.counts.aranya_directory_rows, 617);
    assert.equal(ATLAS_MANIFEST.counts.regional_profiles, 61);
    assert.equal(ATLAS_MANIFEST.counts.evidence_lab_audits, 6);
  });

  it('verifies v3.0 Historical Timeline, Tripartite Regions, 12 Epigraphy specimens, and PWA/SEO assets', () => {
    const timeline = loadData('historical-timeline.json');
    assert.equal(timeline.regions.length, 3);
    assert.equal(timeline.reigns.length, 8);
    const covered = new Set(timeline.regions.flatMap((r: { district_ids: string[] }) => r.district_ids));
    assert.equal(covered.size, 25);

    const epigraphyCount = ATLAS_SITES.filter((s) => Boolean(s.epigraphy_excerpt)).length;
    assert.equal(epigraphyCount, 12);

    for (const pubFile of ['sw.js', 'manifest.webmanifest', 'icon.svg', 'og-card.svg', 'robots.txt', 'sitemap.xml']) {
      assert.ok(fs.existsSync(path.join(rootDir, 'public', pubFile)), `Missing public/${pubFile}`);
    }
    assert.ok(fs.existsSync(path.join(rootDir, 'worker', 'mcp-worker.mjs')));
  });
});
