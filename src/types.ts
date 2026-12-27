export type Lang = 'si' | 'en';
export type Theme = 'dark' | 'light';
export type ViewMode = 'map' | 'svg' | 'list';

export type EvidenceTier = 'epigraphy' | 'chronicle' | 'ritual' | 'folklore';
export type CoordPrecision = 'exact' | 'complex' | 'approximate_zone';
export type SiteCategory =
  | 'sacred_site'
  | 'capital'
  | 'monument'
  | 'inscription'
  | 'forest_monastery';

export type EraId =
  | 'all'
  | 'chronicle_visits'
  | 'early_anuradhapura'
  | 'classic_kingdoms'
  | 'medieval_to_living';

export interface Citation {
  work: string;
  locator: string;
  url: string;
}

export interface EvidenceClaim {
  tier: EvidenceTier;
  text_si: string;
  text_en: string;
  citations: Citation[];
}

export interface AtlasSite {
  id: string;
  name_si: string;
  name_en: string;
  aliases: string[];
  district_id: string;
  category: SiteCategory;
  lat: number;
  lng: number;
  coord_precision: CoordPrecision;
  primary_tier: EvidenceTier;
  eras: Exclude<EraId, 'all'>[];
  solosmasthana?: boolean;
  mahavamsa_id?: string;
  summary_si: string;
  summary_en: string;
  ontology_concepts: string[];
  claims: EvidenceClaim[];
}

export interface RouteStop {
  site_id: string;
  step_si: string;
  step_en: string;
  note_si: string;
  note_en: string;
  citation: Citation;
}

export interface SacredRoute {
  id: string;
  name_si: string;
  name_en: string;
  era: Exclude<EraId, 'all'>;
  evidence_tier: EvidenceTier;
  color: string;
  summary_si: string;
  summary_en: string;
  stops: RouteStop[];
}

export interface DistrictSummary {
  id: string;
  name_si: string;
  name_en: string;
  province_si: string;
  province_en: string;
  lat: number;
  lng: number;
  temple_directory_rows: number;
  aranya_rows: number;
}

export interface DistrictReconciliation {
  parliament_registered_viharas: number;
  parliament_act_4_1_shrines: number;
  parliament_as_of: string;
  parliament_source_url: string;
  dba_dashboard_viharaya_records: number;
  dba_dashboard_updated_vihara_records: number;
  dba_dashboard_historical_bhikkhu_registrations: number;
  dba_source_url: string;
  directory_district_rows_total: number;
  directory_aranya_rows_total: number;
  directory_source_url: string;
  note_si: string;
  note_en: string;
}

export interface AtlasManifest {
  schema_version: number;
  verified: boolean;
  counts: {
    sites: number;
    routes: number;
    route_stops: number;
    districts: number;
    evidence_claims: number;
    primary_citations: number;
    mahavamsa_linked_sites: number;
    ontology_linked_sites: number;
    temple_directory_rows: number;
    aranya_directory_rows: number;
    claims_by_tier: Record<EvidenceTier, number>;
  };
  files: Record<string, string>;
}
