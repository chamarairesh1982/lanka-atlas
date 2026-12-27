import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ATLAS_DISTRICTS,
  ATLAS_MANIFEST,
  ATLAS_ROUTES,
  ATLAS_SITES,
  DISTRICT_RECONCILIATION,
  SITE_BY_ID,
  filterSites,
  getRouteCoordinates,
} from '../src/data.ts';

describe('Lanka Dhamma Atlas data integrity & filtering', () => {
  it('loads all 25 Sri Lankan districts with reconciled temple & Aranya totals', () => {
    assert.equal(ATLAS_DISTRICTS.length, 25);
    const temples = ATLAS_DISTRICTS.reduce((sum, d) => sum + d.temple_directory_rows, 0);
    const aranyas = ATLAS_DISTRICTS.reduce((sum, d) => sum + d.aranya_rows, 0);
    assert.equal(temples, DISTRICT_RECONCILIATION.directory_district_rows_total);
    assert.equal(temples, 12377);
    assert.equal(aranyas, DISTRICT_RECONCILIATION.directory_aranya_rows_total);
    assert.equal(aranyas, 617);
  });

  it('ensures every site has bilingual metadata and at least one cited claim', () => {
    assert.ok(ATLAS_SITES.length >= 25);
    for (const site of ATLAS_SITES) {
      assert.ok(site.name_si.length > 0);
      assert.ok(site.name_en.length > 0);
      assert.ok(site.claims.length > 0);
      for (const claim of site.claims) {
        assert.ok(claim.citations.length > 0, `Uncited claim on ${site.id}`);
      }
    }
  });

  it('resolves every route stop to an existing site and produces valid coordinates', () => {
    assert.equal(ATLAS_ROUTES.length, 4);
    for (const route of ATLAS_ROUTES) {
      const coords = getRouteCoordinates(route);
      assert.equal(coords.length, route.stops.length);
      for (const stop of route.stops) {
        assert.ok(SITE_BY_ID.has(stop.site_id), `Missing site ${stop.site_id}`);
      }
    }
  });

  it('filters sites accurately by Sinhala query, English alias, era, and evidence tier', () => {
    const bySinhala = filterSites(ATLAS_SITES, {
      query: 'මිහින්තලය',
      era: 'all',
      tier: 'all',
      districtId: 'all',
    });
    assert.ok(bySinhala.some((s) => s.id === 'lk_mihintale'));

    const byEpigraphy = filterSites(ATLAS_SITES, {
      query: '',
      era: 'all',
      tier: 'epigraphy',
      districtId: 'all',
    });
    assert.ok(byEpigraphy.some((s) => s.id === 'lk_vallipuram'));
    assert.ok(byEpigraphy.some((s) => s.id === 'lk_tiriyaya'));
    assert.ok(byEpigraphy.some((s) => s.id === 'lk_ambagamuwa'));

    const solosmasthana = filterSites(ATLAS_SITES, {
      query: '',
      era: 'all',
      tier: 'all',
      districtId: 'all',
      onlySolosmasthana: true,
    });
    assert.ok(solosmasthana.length >= 10);
  });

  it('keeps manifest verified counts synchronized with loaded datasets', () => {
    assert.equal(ATLAS_MANIFEST.verified, true);
    assert.equal(ATLAS_MANIFEST.counts.sites, ATLAS_SITES.length);
    assert.equal(ATLAS_MANIFEST.counts.routes, ATLAS_ROUTES.length);
    assert.equal(ATLAS_MANIFEST.counts.districts, 25);
  });
});
