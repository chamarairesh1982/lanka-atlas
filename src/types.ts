export type Lang = 'si' | 'ta' | 'en';
export type Theme = 'dark' | 'light';
export type ViewMode = 'map' | 'svg' | 'list';

export type EvidenceTier = 'epigraphy' | 'chronicle' | 'ritual' | 'folklore';
export type CoordPrecision = 'exact' | 'complex' | 'approximate_zone';
export type SiteCategory =
  | 'sacred_site'
  | 'capital'
  | 'monument'
  | 'inscription'
  | 'forest_monastery'
  | 'prehistory'
  | 'hydraulic';

export type EraId =
  | 'all'
  | 'prehistory'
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
  text_ta?: string;
  citations: Citation[];
}

export interface EpigraphyExcerpt {
  script_si: string;
  script_en: string;
  phrase: string;
  gloss_si: string;
  gloss_en: string;
  source_id: string;
}

export interface AtlasSite {
  id: string;
  name_si: string;
  name_en: string;
  name_ta?: string;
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
  summary_ta?: string;
  ontology_concepts: string[];
  epigraphy_excerpt?: EpigraphyExcerpt;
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
  name_ta?: string;
  era: Exclude<EraId, 'all'>;
  evidence_tier: EvidenceTier;
  color: string;
  summary_si: string;
  summary_en: string;
  summary_ta?: string;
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

export interface EvidenceLabAudit {
  id: string;
  title_si: string;
  title_en: string;
  linked_site_id: string;
  proposal_si: string;
  proposal_en: string;
  epigraphy_si: string;
  epigraphy_en: string;
  chronicle_si: string;
  chronicle_en: string;
  confirm_criteria_si: string;
  confirm_criteria_en: string;
  citations: Citation[];
}

export interface EvidenceLabData {
  schema_version: number;
  intro_si: string;
  intro_en: string;
  audits: EvidenceLabAudit[];
}

export interface AranyaEntry {
  id: string;
  name: string;
  address: string;
  district_id: string;
  ds: string;
  balamandala: string;
  lat?: number;
  lng?: number;
  coord_source?: string;
}

export interface AranyaDirectoryData {
  schema_version: number;
  snapshot_date: string;
  source_url: string;
  coord_status: string;
  note_si: string;
  note_en: string;
  count: number;
  geocoded_count?: number;
  entries: AranyaEntry[];
}

export interface RegionalProfile {
  id: string;
  name: string;
  url: string;
  published_date: string;
  topics: string[];
  resident_note: string | null;
}

export interface RegionalProfilesData {
  schema_version: number;
  snapshot_date: string;
  source_url: string;
  note_si: string;
  note_en: string;
  count: number;
  profiles: RegionalProfile[];
}

export interface DistrictGeoFeature {
  type: 'Feature';
  properties: {
    id: string;
    name_si: string;
    name_en: string;
    province_si: string;
    province_en: string;
    temple_directory_rows: number;
    aranya_rows: number;
  };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
}

export interface DistrictsGeoJSON {
  type: 'FeatureCollection';
  license: string;
  source_url: string;
  features: DistrictGeoFeature[];
}

export interface HistoricalRegion {
  id: string;
  name_si: string;
  name_en: string;
  color: string;
  district_ids: string[];
}

export interface ReignSnapshot {
  id: string;
  period_si: string;
  period_en: string;
  title_si: string;
  title_en: string;
  capital_id: string;
  era_filter: Exclude<EraId, 'all'>;
  highlight_site_ids: string[];
  summary_si: string;
  summary_en: string;
}

export interface HistoricalTimelineData {
  schema_version: number;
  regions_note_si: string;
  regions_note_en: string;
  regions: HistoricalRegion[];
  reigns: ReignSnapshot[];
}

export interface HydraulicCanal {
  id: string;
  name_si: string;
  name_en: string;
  name_ta?: string;
  era_si: string;
  era_en: string;
  era_ta?: string;
  color: string;
  linked_site_id: string;
  citation: Citation;
  coordinates: [number, number][];
}

export interface HydraulicCanalsData {
  schema_version: number;
  note_si: string;
  note_en: string;
  note_ta?: string;
  canals: HydraulicCanal[];
}

export interface SiteMediaItem {
  image_url: string;
  caption_en: string;
  author: string;
  license: string;
  commons_url: string;
}

export interface SiteMediaData {
  schema_version: number;
  source_note: string;
  count: number;
  media: Record<string, SiteMediaItem>;
}

export interface RulerIndexEntry {
  id: string;
  kind: 'ruler' | 'corpus';
  period_si: string;
  period_en: string;
  period_ta?: string;
  name_si: string;
  name_en: string;
  name_ta?: string;
  summary_si: string;
  summary_en: string;
  summary_ta?: string;
  site_ids: string[];
}

export interface RulersIndexData {
  schema_version: number;
  entries: RulerIndexEntry[];
}

export interface AtlasManifest {
  schema_version: number;
  verified: boolean;
  counts: {
    sites: number;
    routes: number;
    route_stops: number;
    districts: number;
    district_geojson_features: number;
    evidence_claims: number;
    primary_citations: number;
    evidence_lab_audits: number;
    regional_profiles: number;
    timeline_reigns?: number;
    epigraphy_specimens?: number;
    hydraulic_canals?: number;
    site_media_plates?: number;
    rulers_index_entries?: number;
    mahavamsa_linked_sites: number;
    ontology_linked_sites: number;
    temple_directory_rows: number;
    aranya_directory_rows: number;
    aranya_geocoded_rows: number;
    claims_by_tier: Record<EvidenceTier, number>;
  };
  files: Record<string, string>;
}
