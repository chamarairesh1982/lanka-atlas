import type {
  AranyaDirectoryData,
  DistrictsGeoJSON,
  EvidenceLabData,
  HistoricalTimelineData,
  HydraulicCanalsData,
  RegionalProfilesData,
  RulersIndexData,
  SiteMediaData,
} from './types';

let geoCache: Promise<DistrictsGeoJSON> | null = null;
let aranyaCache: Promise<AranyaDirectoryData> | null = null;
let profilesCache: Promise<RegionalProfilesData> | null = null;
let labCache: Promise<EvidenceLabData> | null = null;
let timelineCache: Promise<HistoricalTimelineData> | null = null;
let canalsCache: Promise<HydraulicCanalsData> | null = null;
let mediaCache: Promise<SiteMediaData> | null = null;
let rulersCache: Promise<RulersIndexData> | null = null;

function shardUrl(filename: string): string {
  const base = import.meta.env.BASE_URL || './';
  return `${base.replace(/\/$/, '')}/data/${filename}`;
}

async function fetchJson<T>(filename: string): Promise<T> {
  const res = await fetch(shardUrl(filename));
  if (!res.ok) throw new Error(`Failed to load ${filename}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

export function loadDistrictsGeoJSON(): Promise<DistrictsGeoJSON> {
  if (!geoCache) geoCache = fetchJson<DistrictsGeoJSON>('sri-lanka-districts.geo.json');
  return geoCache;
}

export function loadAranyaDirectory(): Promise<AranyaDirectoryData> {
  if (!aranyaCache) aranyaCache = fetchJson<AranyaDirectoryData>('aranya-directory.json');
  return aranyaCache;
}

export function loadRegionalProfiles(): Promise<RegionalProfilesData> {
  if (!profilesCache) profilesCache = fetchJson<RegionalProfilesData>('regional-profiles.json');
  return profilesCache;
}

export function loadEvidenceLab(): Promise<EvidenceLabData> {
  if (!labCache) labCache = fetchJson<EvidenceLabData>('evidence-lab.json');
  return labCache;
}

export function loadHistoricalTimeline(): Promise<HistoricalTimelineData> {
  if (!timelineCache) timelineCache = fetchJson<HistoricalTimelineData>('historical-timeline.json');
  return timelineCache;
}

export function loadHydraulicCanals(): Promise<HydraulicCanalsData> {
  if (!canalsCache) canalsCache = fetchJson<HydraulicCanalsData>('hydraulic-canals.json');
  return canalsCache;
}

export function loadSiteMedia(): Promise<SiteMediaData> {
  if (!mediaCache) {
    mediaCache = import('../data/site-media.json').then((m) => m.default as SiteMediaData);
  }
  return mediaCache;
}

export function loadRulersIndex(): Promise<RulersIndexData> {
  if (!rulersCache) rulersCache = fetchJson<RulersIndexData>('rulers-index.json');
  return rulersCache;
}
