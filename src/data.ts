import sitesRaw from '../data/atlas-sites.json';
import routesRaw from '../data/atlas-routes.json';
import districtsRaw from '../data/districts-summary.json';
import manifestRaw from '../data/manifest.json';
import type {
  AtlasManifest,
  AtlasSite,
  DistrictReconciliation,
  DistrictSummary,
  EraId,
  EvidenceTier,
  SacredRoute,
} from './types';

export const ATLAS_SITES: AtlasSite[] = sitesRaw.sites as AtlasSite[];
export const ATLAS_ROUTES: SacredRoute[] = routesRaw.routes as SacredRoute[];
export const ATLAS_DISTRICTS: DistrictSummary[] = districtsRaw.districts as DistrictSummary[];
export const DISTRICT_RECONCILIATION: DistrictReconciliation =
  districtsRaw.reconciliation as DistrictReconciliation;
export const ATLAS_MANIFEST: AtlasManifest = manifestRaw as AtlasManifest;

export const SITE_BY_ID = new Map<string, AtlasSite>(ATLAS_SITES.map((s) => [s.id, s]));
export const DISTRICT_BY_ID = new Map<string, DistrictSummary>(
  ATLAS_DISTRICTS.map((d) => [d.id, d]),
);

export interface FilterCriteria {
  query: string;
  era: EraId;
  tier: EvidenceTier | 'all';
  districtId: string | 'all';
  onlySolosmasthana?: boolean;
}

export function filterSites(sites: AtlasSite[], criteria: FilterCriteria): AtlasSite[] {
  const q = criteria.query.trim().toLowerCase();
  return sites.filter((site) => {
    if (criteria.era !== 'all' && !site.eras.includes(criteria.era)) {
      return false;
    }
    if (criteria.tier !== 'all') {
      const hasTier =
        site.primary_tier === criteria.tier || site.claims.some((c) => c.tier === criteria.tier);
      if (!hasTier) return false;
    }
    if (criteria.districtId !== 'all' && site.district_id !== criteria.districtId) {
      return false;
    }
    if (criteria.onlySolosmasthana && !site.solosmasthana) {
      return false;
    }
    if (!q) return true;
    const dist = DISTRICT_BY_ID.get(site.district_id);
    const haystack = [
      site.id,
      site.name_si,
      site.name_en,
      site.summary_si,
      site.summary_en,
      ...site.aliases,
      dist?.name_si ?? '',
      dist?.name_en ?? '',
      ...site.ontology_concepts,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function getRouteCoordinates(route: SacredRoute): [number, number][] {
  return route.stops
    .map((stop) => SITE_BY_ID.get(stop.site_id))
    .filter((s): s is AtlasSite => Boolean(s))
    .map((s) => [s.lng, s.lat]);
}
