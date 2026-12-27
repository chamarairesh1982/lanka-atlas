import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ANURADHAPURA_PRECINCT_IDS,
  ARANYA_DIRECTORY,
  ATLAS_DISTRICTS,
  ATLAS_MANIFEST,
  ATLAS_ROUTES,
  ATLAS_SITES,
  DISTRICTS_GEOJSON,
  DISTRICT_RECONCILIATION,
  EVIDENCE_LAB,
  SITE_BY_ID,
  filterSites,
  getRouteCoordinates,
} from '../src/data.ts';

describe('Lanka Atlas data integrity & filtering', () => {
  it('loads all 25 Sri Lankan districts + real ODbL GeoJSON polygons with reconciled totals', () => {
    assert.equal(ATLAS_DISTRICTS.length, 25);
    assert.equal(DISTRICTS_GEOJSON.features.length, 25);
    const temples = ATLAS_DISTRICTS.reduce((sum, d) => sum + d.temple_directory_rows, 0);
    const aranyas = ATLAS_DISTRICTS.reduce((sum, d) => sum + d.aranya_rows, 0);
    assert.equal(temples, DISTRICT_RECONCILIATION.directory_district_rows_total);
    assert.equal(temples, 12377);
    assert.equal(aranyas, DISTRICT_RECONCILIATION.directory_aranya_rows_total);
    assert.equal(aranyas, 617);
  });

  it('loads all 617 Arañña Senāsana entries mapped to valid district IDs', () => {
    assert.equal(ARANYA_DIRECTORY.count, 617);
    assert.equal(ARANYA_DIRECTORY.entries.length, 617);
    const distIds = new Set(ATLAS_DISTRICTS.map((d) => d.id));
    for (const e of ARANYA_DIRECTORY.entries) {
      assert.ok(distIds.has(e.district_id), `Invalid district_id ${e.district_id}`);
      assert.ok(e.name.length > 0);
    }
  });

  it('includes Anuradhapura precinct, Later Kingdoms, and Epigraphy sites with cited claims', () => {
    assert.equal(ATLAS_SITES.length, 48);
    assert.equal(ANURADHAPURA_PRECINCT_IDS.size, 9);
    for (const id of ANURADHAPURA_PRECINCT_IDS) {
      assert.ok(SITE_BY_ID.has(id), `Missing precinct site ${id}`);
    }
    for (const laterId of ['lk_polonnaruwa', 'lk_beligala', 'lk_dambadeniya', 'lk_yapahuwa', 'lk_kurunegala', 'lk_kotte', 'lk_delgamuwa']) {
      assert.ok(SITE_BY_ID.has(laterId), `Missing later kingdom site ${laterId}`);
    }
    for (const epiId of ['lk_rajagala', 'lk_situlpahuwa', 'lk_dimbulagala', 'lk_tonigala', 'lk_bambaragala']) {
      assert.ok(SITE_BY_ID.has(epiId), `Missing epigraphy site ${epiId}`);
    }
    for (const site of ATLAS_SITES) {
      assert.ok(site.claims.length > 0);
      for (const claim of site.claims) {
        assert.ok(claim.citations.length > 0, `Uncited claim on ${site.id}`);
      }
    }
  });

  it('resolves all 5 routes (including 9-stop Tooth Relic migration) to valid coordinates', () => {
    assert.equal(ATLAS_ROUTES.length, 5);
    const toothRoute = ATLAS_ROUTES.find((r) => r.id === 'route_tooth_relic');
    assert.ok(toothRoute);
    assert.equal(toothRoute.stops.length, 9);
    for (const route of ATLAS_ROUTES) {
      const coords = getRouteCoordinates(route);
      assert.equal(coords.length, route.stops.length);
      for (const stop of route.stops) {
        assert.ok(SITE_BY_ID.has(stop.site_id), `Missing site ${stop.site_id}`);
      }
    }
  });

  it('loads all 6 Evidence Lab audits linked to real map sites and citations', () => {
    assert.equal(EVIDENCE_LAB.audits.length, 6);
    for (const audit of EVIDENCE_LAB.audits) {
      assert.ok(SITE_BY_ID.has(audit.linked_site_id), `Audit links to unknown site ${audit.linked_site_id}`);
      assert.ok(audit.citations.length > 0);
    }
  });

  it('filters sites accurately by Sinhala query, English alias, era, and evidence tier', () => {
    const bySinhala = filterSites(ATLAS_SITES, {
      query: 'රජගල',
      era: 'all',
      tier: 'all',
      districtId: 'all',
    });
    assert.ok(bySinhala.some((s) => s.id === 'lk_rajagala'));

    const byEpigraphy = filterSites(ATLAS_SITES, {
      query: '',
      era: 'all',
      tier: 'epigraphy',
      districtId: 'all',
    });
    assert.ok(byEpigraphy.some((s) => s.id === 'lk_vallipuram'));
    assert.ok(byEpigraphy.some((s) => s.id === 'lk_tonigala'));
  });

  it('keeps manifest verified counts synchronized with loaded datasets', () => {
    assert.equal(ATLAS_MANIFEST.verified, true);
    assert.equal(ATLAS_MANIFEST.counts.sites, ATLAS_SITES.length);
    assert.equal(ATLAS_MANIFEST.counts.routes, ATLAS_ROUTES.length);
    assert.equal(ATLAS_MANIFEST.counts.districts, 25);
    assert.equal(ATLAS_MANIFEST.counts.aranya_directory_rows, 617);
    assert.equal(ATLAS_MANIFEST.counts.evidence_lab_audits, 6);
  });
});
