import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Compass,
  Crown,
  FlaskConical,
  Info,
  Layers,
  List,
  LocateFixed,
  Map as MapIcon,
  Moon,
  Route as RouteIcon,
  ScrollText,
  Search,
  SlidersHorizontal,
  Sun,
  Trees,
  Waves,
} from 'lucide-react';
import {
  ATLAS_DISTRICTS,
  ATLAS_MANIFEST,
  ATLAS_ROUTES,
  ATLAS_SITES,
  DISTRICT_BY_ID,
  DISTRICT_RECONCILIATION,
  SITE_BY_ID,
  filterSites,
} from './data';
import {
  loadAranyaDirectory,
  loadDistrictsGeoJSON,
  loadEvidenceLab,
  loadHistoricalTimeline,
  loadHydraulicCanals,
  loadRegionalProfiles,
  loadRulersIndex,
} from './lazyData';
import type {
  AranyaDirectoryData,
  AranyaEntry,
  AtlasSite,
  DistrictsGeoJSON,
  EraId,
  EvidenceLabData,
  EvidenceTier,
  HistoricalTimelineData,
  HydraulicCanalsData,
  Lang,
  RegionalProfilesData,
  RulersIndexData,
  SacredRoute,
  Theme,
  ViewMode,
} from './types';
import { ERA_LABELS, TIER_META, UI_STRINGS, pickSiteName, pickText } from './strings';
import 'maplibre-gl/dist/maplibre-gl.css';
import { SiteInspector } from './SiteInspector';
import { RouteBar } from './RouteBar';

const MapView = lazy(() => import('./MapView').then((m) => ({ default: m.MapView })));
const SvgAtlasView = lazy(() => import('./SvgAtlasView').then((m) => ({ default: m.SvgAtlasView })));
const DistrictPanel = lazy(() => import('./DistrictPanel').then((m) => ({ default: m.DistrictPanel })));
const AranyaDrawer = lazy(() => import('./AranyaDrawer').then((m) => ({ default: m.AranyaDrawer })));
const NearbyDrawer = lazy(() => import('./NearbyDrawer').then((m) => ({ default: m.NearbyDrawer })));
const EvidenceLabDrawer = lazy(() => import('./EvidenceLabDrawer').then((m) => ({ default: m.EvidenceLabDrawer })));
const EpigraphyDrawer = lazy(() => import('./EpigraphyDrawer').then((m) => ({ default: m.EpigraphyDrawer })));
const TimelineBar = lazy(() => import('./TimelineBar').then((m) => ({ default: m.TimelineBar })));
const AboutModal = lazy(() => import('./AboutModal').then((m) => ({ default: m.AboutModal })));
const CompareModal = lazy(() => import('./CompareModal').then((m) => ({ default: m.CompareModal })));
const ContributeDrawer = lazy(() => import('./ContributeDrawer').then((m) => ({ default: m.ContributeDrawer })));
const TripDrawer = lazy(() => import('./TripDrawer').then((m) => ({ default: m.TripDrawer })));
const RulersDrawer = lazy(() => import('./RulersDrawer').then((m) => ({ default: m.RulersDrawer })));

const TRIP_STORAGE_KEY = 'lanka_atlas_trip_v1';

const ERA_ORDER: EraId[] = [
  'all',
  'prehistory',
  'chronicle_visits',
  'early_anuradhapura',
  'classic_kingdoms',
  'medieval_to_living',
];

const TIER_ORDER: Array<EvidenceTier | 'all'> = [
  'all',
  'epigraphy',
  'chronicle',
  'ritual',
  'folklore',
];

const ROUTE_BY_ID = new Map(ATLAS_ROUTES.map((r) => [r.id, r]));

function readInitialUrlState() {
  const p = new URLSearchParams(window.location.search);
  const langParam = p.get('lang');
  const lang: Lang = langParam === 'en' || langParam === 'ta' ? langParam : 'si';
  const viewParam = p.get('view');
  const viewMode: ViewMode = viewParam === 'svg' || viewParam === 'list' ? viewParam : 'map';
  const eraParam = p.get('era') as EraId | null;
  const era: EraId = eraParam && ERA_ORDER.includes(eraParam) ? eraParam : 'all';
  const tierParam = p.get('tier') as EvidenceTier | 'all' | null;
  const tier: EvidenceTier | 'all' =
    tierParam && TIER_ORDER.includes(tierParam) ? tierParam : 'all';
  const districtParam = p.get('district');
  const districtId = districtParam && DISTRICT_BY_ID.has(districtParam) ? districtParam : 'all';
  const routeParam = p.get('route');
  const activeRoute = routeParam ? ROUTE_BY_ID.get(routeParam) ?? null : null;
  const rawStop = Number.parseInt(p.get('stop') ?? '0', 10);
  const routeStopIdx =
    activeRoute && Number.isFinite(rawStop)
      ? Math.max(0, Math.min(activeRoute.stops.length - 1, rawStop))
      : 0;
  const siteParam = p.get('site');
  const selectedSite = activeRoute
    ? SITE_BY_ID.get(activeRoute.stops[routeStopIdx]?.site_id ?? '') ?? null
    : siteParam
      ? SITE_BY_ID.get(siteParam) ?? null
      : null;
  const showLab = p.get('lab') === '1' && !selectedSite;
  const showDistricts = districtId !== 'all' || p.get('districts') === '1';
  const isEmbed = p.get('embed') === '1';
  const tripParam = p.get('trip');
  const urlTripIds = tripParam
    ? tripParam.split(',').filter((id) => SITE_BY_ID.has(id))
    : null;

  return {
    lang,
    viewMode,
    era,
    tier,
    districtId,
    activeRoute,
    routeStopIdx,
    selectedSite,
    showLab,
    showDistricts,
    isEmbed,
    urlTripIds,
  };
}

export function App() {
  const initial = useMemo(readInitialUrlState, []);

  const [lang, setLang] = useState<Lang>(initial.lang);
  const [theme, setTheme] = useState<Theme>('light');
  const [viewMode, setViewMode] = useState<ViewMode>(initial.viewMode);
  const [query, setQuery] = useState('');
  const [era, setEra] = useState<EraId>(initial.era);
  const [tier, setTier] = useState<EvidenceTier | 'all'>(initial.tier);
  const [districtId, setDistrictId] = useState<string | 'all'>(initial.districtId);
  const [onlySolosmasthana, setOnlySolosmasthana] = useState(false);

  const [selectedSite, setSelectedSite] = useState<AtlasSite | null>(initial.selectedSite);
  const [activeRoute, setActiveRoute] = useState<SacredRoute | null>(initial.activeRoute);
  const [routeStopIdx, setRouteStopIdx] = useState(initial.routeStopIdx);
  const [isRoutePlaying, setIsRoutePlaying] = useState(false);
  const [focusCoord, setFocusCoord] = useState<{ lat: number; lng: number; label: string } | null>(
    null,
  );

  const [showFilters, setShowFilters] = useState(false);
  const [showJourneys, setShowJourneys] = useState(false);
  const [showDistricts, setShowDistricts] = useState(initial.showDistricts);
  const [showAranya, setShowAranya] = useState(false);
  const [showNearby, setShowNearby] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [reignIdx, setReignIdx] = useState(1);
  const [showRegions, setShowRegions] = useState(false);
  const [showCanals, setShowCanals] = useState(false);
  const [showEpigraphy, setShowEpigraphy] = useState(false);
  const [showRulers, setShowRulers] = useState(false);
  const [activeRulerId, setActiveRulerId] = useState<string | null>(null);
  const [showTrip, setShowTrip] = useState(Boolean(initial.urlTripIds && initial.urlTripIds.length > 0));
  const [tripIds, setTripIds] = useState<string[]>(() => {
    if (initial.urlTripIds && initial.urlTripIds.length > 0) return initial.urlTripIds;
    try {
      const saved = JSON.parse(window.localStorage.getItem(TRIP_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string' && SITE_BY_ID.has(id)) : [];
    } catch {
      return [];
    }
  });
  const [showLab, setShowLab] = useState(initial.showLab);
  const [showAbout, setShowAbout] = useState(false);
  const [compareSiteId, setCompareSiteId] = useState<string | null>(null);
  const [contributeSite, setContributeSite] = useState<AtlasSite | null>(null);
  const [showContribute, setShowContribute] = useState(false);
  const [isPickingCoord, setIsPickingCoord] = useState(false);
  const [pickedCoord, setPickedCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const isEmbed = initial.isEmbed;

  // Lazy-loaded shards
  const [districtsGeo, setDistrictsGeo] = useState<DistrictsGeoJSON | null>(null);
  const [aranyaDir, setAranyaDir] = useState<AranyaDirectoryData | null>(null);
  const [regionalProfiles, setRegionalProfiles] = useState<RegionalProfilesData | null>(null);
  const [evidenceLab, setEvidenceLab] = useState<EvidenceLabData | null>(null);
  const [timelineData, setTimelineData] = useState<HistoricalTimelineData | null>(null);
  const [hydraulicCanals, setHydraulicCanals] = useState<HydraulicCanalsData | null>(null);
  const [rulersIndex, setRulersIndex] = useState<RulersIndexData | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_STRINGS[lang];

  // Sync theme & lang attributes on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
  }, [theme, lang]);

  // Bidirectional URL deep-link synchronization (clean, shareable links)
  useEffect(() => {
    const p = new URLSearchParams();
    if (lang !== 'si') p.set('lang', lang);
    if (viewMode !== 'map') p.set('view', viewMode);
    if (era !== 'all') p.set('era', era);
    if (tier !== 'all') p.set('tier', tier);
    if (districtId !== 'all') p.set('district', districtId);
    if (activeRoute) {
      p.set('route', activeRoute.id);
      if (routeStopIdx > 0) p.set('stop', String(routeStopIdx));
    } else if (selectedSite) {
      p.set('site', selectedSite.id);
    }
    if (showLab) p.set('lab', '1');
    if (isEmbed) p.set('embed', '1');
    const qs = p.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [lang, viewMode, era, tier, districtId, activeRoute, routeStopIdx, selectedSite, showLab, isEmbed]);

  // Lazy-load GeoJSON polygons when Districts, Tripartite Regions, or 2D SVG Plate is activated
  useEffect(() => {
    if ((showDistricts || showRegions || viewMode === 'svg') && !districtsGeo) {
      loadDistrictsGeoJSON().then(setDistrictsGeo).catch(() => {});
    }
  }, [showDistricts, showRegions, viewMode, districtsGeo]);

  // Lazy-load Historical Timeline & Tripartite Regions when activated
  useEffect(() => {
    if ((showTimeline || showRegions) && !timelineData) {
      loadHistoricalTimeline().then(setTimelineData).catch(() => {});
    }
  }, [showTimeline, showRegions, timelineData]);

  // Lazy-load 617 Araññas + 61 Regional Profiles when Living Directory opens
  useEffect(() => {
    if (!showAranya) return;
    if (!aranyaDir) loadAranyaDirectory().then(setAranyaDir).catch(() => {});
    if (!regionalProfiles) loadRegionalProfiles().then(setRegionalProfiles).catch(() => {});
  }, [showAranya, aranyaDir, regionalProfiles]);

  // Lazy-load Evidence Lab when toggled
  useEffect(() => {
    if (showLab && !evidenceLab) {
      loadEvidenceLab().then(setEvidenceLab).catch(() => {});
    }
  }, [showLab, evidenceLab]);

  // Lazy-load Ancient Hydraulic Canals when toggled or Hydraulic route is active
  useEffect(() => {
    if ((showCanals || activeRoute?.id === 'route_hydraulic_civilization') && !hydraulicCanals) {
      loadHydraulicCanals().then(setHydraulicCanals).catch(() => {});
    }
  }, [showCanals, activeRoute, hydraulicCanals]);

  // Lazy-load Rulers & Primary Corpora index
  useEffect(() => {
    if (showRulers && !rulersIndex) {
      loadRulersIndex().then(setRulersIndex).catch(() => {});
    }
  }, [showRulers, rulersIndex]);

  // Persist custom field trip in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(tripIds));
    } catch {
      // ignore storage quota errors
    }
  }, [tripIds]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if ((e.key === '/' && !isInput) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (showAbout) setShowAbout(false);
        else if (showLab) setShowLab(false);
        else if (showFilters) setShowFilters(false);
        else if (showJourneys) setShowJourneys(false);
        else if (searchFocused) {
          setSearchFocused(false);
          searchInputRef.current?.blur();
        } else if (selectedSite) {
          setSelectedSite(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAbout, showLab, showFilters, showJourneys, searchFocused, selectedSite]);

  useEffect(() => {
    if (!isRoutePlaying || !activeRoute) return;
    const timer = window.setInterval(() => {
      setRouteStopIdx((prev) => {
        if (prev + 1 >= activeRoute.stops.length) {
          setIsRoutePlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isRoutePlaying, activeRoute]);

  useEffect(() => {
    if (!activeRoute) return;
    const stop = activeRoute.stops[routeStopIdx];
    if (!stop) return;
    const site = SITE_BY_ID.get(stop.site_id);
    if (site) {
      setShowLab(false);
      setSelectedSite(site);
    }
  }, [activeRoute, routeStopIdx]);

  const filteredSites = useMemo(
    () =>
      filterSites(ATLAS_SITES, {
        query,
        era,
        tier,
        districtId,
        onlySolosmasthana,
      }),
    [query, era, tier, districtId, onlySolosmasthana],
  );

  const hasActiveFacet = tier !== 'all' || onlySolosmasthana || districtId !== 'all' || showCanals;
  const hasRightSheet = Boolean(selectedSite) || showLab || showEpigraphy || showRulers;
  const hasWideRightSheet = showLab || showEpigraphy || showRulers;
  const highlightSiteIds = useMemo(() => {
    if (activeRulerId && rulersIndex) {
      const entry = rulersIndex.entries.find((e) => e.id === activeRulerId);
      if (entry) return new Set(entry.site_ids);
    }
    if (!showTimeline || !timelineData) return null;
    const reign = timelineData.reigns[reignIdx];
    return reign ? new Set(reign.highlight_site_ids) : null;
  }, [activeRulerId, rulersIndex, showTimeline, timelineData, reignIdx]);

  const handleLaunchRoute = useCallback((route: SacredRoute) => {
    setEra('all');
    setTier('all');
    setDistrictId('all');
    setOnlySolosmasthana(false);
    setQuery('');
    setShowJourneys(false);
    setShowDistricts(false);
    setShowAranya(false);
    setShowLab(false);
    setActiveRoute(route);
    setRouteStopIdx(0);
    setIsRoutePlaying(false);
    const first = SITE_BY_ID.get(route.stops[0]?.site_id ?? '');
    if (first) setSelectedSite(first);
  }, []);

  const handleClearRoute = useCallback(() => {
    setActiveRoute(null);
    setRouteStopIdx(0);
    setIsRoutePlaying(false);
  }, []);

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setEra('all');
    setTier('all');
    setDistrictId('all');
    setOnlySolosmasthana(false);
  }, []);

  const handleSelectSite = useCallback((site: AtlasSite) => {
    setShowLab(false);
    setShowEpigraphy(false);
    setShowRulers(false);
    setSelectedSite(site);
    setSearchFocused(false);
    setShowFilters(false);
  }, []);

  const handleLocateFromLab = useCallback((siteId: string) => {
    const site = SITE_BY_ID.get(siteId);
    if (!site) return;
    setEra('all');
    setTier('all');
    setDistrictId('all');
    setOnlySolosmasthana(false);
    setShowLab(false);
    setShowEpigraphy(false);
    setShowRulers(false);
    setSelectedSite(site);
  }, []);

  const handleToggleTripSite = useCallback((siteId: string) => {
    setTripIds((prev) =>
      prev.includes(siteId) ? prev.filter((id) => id !== siteId) : [...prev, siteId],
    );
  }, []);

  const handleMoveTripSite = useCallback((index: number, delta: -1 | 1) => {
    setTripIds((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }, []);

  const handleFocusAranyaCoord = useCallback((entry: AranyaEntry) => {
    if (typeof entry.lat !== 'number' || typeof entry.lng !== 'number') return;
    setViewMode('map');
    setFocusCoord({ lat: entry.lat, lng: entry.lng, label: entry.name });
  }, []);

  const handlePickCoord = useCallback((lat: number, lng: number) => {
    setPickedCoord({ lat, lng });
    setIsPickingCoord(false);
  }, []);

  const handleOpenContribute = useCallback((site: AtlasSite) => {
    setContributeSite(site);
    setPickedCoord({ lat: site.lat, lng: site.lng });
    setShowContribute(true);
    setShowDistricts(false);
    setShowAranya(false);
    setShowNearby(false);
  }, []);

  const handleFallbackToSvg = useCallback(() => {
    setViewMode('svg');
  }, []);

  const handleMapDistrict = useCallback((id: string) => {
    setDistrictId((prev) => (prev === id ? 'all' : id));
  }, []);

  const showSearchResults = searchFocused && query.trim().length > 0;

  return (
    <div
      className={`atlas-viewport${hasRightSheet ? ' has-sheet' : ''}${
        hasWideRightSheet ? ' has-wide-sheet' : ''
      }${Boolean(activeRoute) || showTimeline ? ' has-bottom-bar' : ''}`}
    >
      {/* Full-Bleed Primary Atlas Surface */}
      <main id="atlas-main" className="canvas-layer">
        {viewMode === 'map' && (
          <Suspense fallback={null}>
            <MapView
              sites={filteredSites}
              districtsGeo={districtsGeo}
              historicalRegions={timelineData?.regions ?? null}
              hydraulicCanals={hydraulicCanals}
              highlightSiteIds={highlightSiteIds}
              focusCoord={focusCoord}
              selectedSite={selectedSite}
              selectedDistrictId={districtId}
              activeRoute={activeRoute}
              activeStopIndex={routeStopIdx}
              showDistricts={showDistricts}
              showRegions={showRegions}
              showCanals={showCanals || activeRoute?.id === 'route_hydraulic_civilization'}
              isPickingCoord={isPickingCoord}
              lang={lang}
              theme={theme}
              onSelectSite={handleSelectSite}
              onSelectDistrict={handleMapDistrict}
              onPickCoord={handlePickCoord}
              onFallbackToSvg={handleFallbackToSvg}
            />
          </Suspense>
        )}

        {viewMode === 'svg' && (
          <Suspense fallback={null}>
            <SvgAtlasView
              sites={filteredSites}
              districtsGeo={districtsGeo}
              historicalRegions={timelineData?.regions ?? null}
              hydraulicCanals={hydraulicCanals}
              selectedSite={selectedSite}
              selectedDistrictId={districtId}
              activeRoute={activeRoute}
              activeStopIndex={routeStopIdx}
              showDistricts={showDistricts}
              showRegions={showRegions}
              showCanals={showCanals || activeRoute?.id === 'route_hydraulic_civilization'}
              lang={lang}
              onSelectSite={handleSelectSite}
              onSelectDistrict={(dId) => setDistrictId((prev) => (prev === dId ? 'all' : dId))}
            />
          </Suspense>
        )}

        {viewMode === 'list' && (
          <div className="index-stage">
            <div className="index-sheet">
              {filteredSites.map((site) => {
                const dist = DISTRICT_BY_ID.get(site.district_id);
                const isSel = selectedSite?.id === site.id;
                const meta = TIER_META[site.primary_tier];
                return (
                  <button
                    key={site.id}
                    type="button"
                    className={`index-row${isSel ? ' is-selected' : ''}`}
                    onClick={() => handleSelectSite(site)}
                  >
                    <div className="index-row-title">
                      <strong>{pickSiteName(lang, site)}</strong>
                      <small>
                        {dist ? pickText(lang, dist.name_si, dist.name_en) : site.district_id}
                      </small>
                    </div>
                    <p className="index-row-summary">
                      {pickText(lang, site.summary_si, site.summary_en, site.summary_ta)}
                    </p>
                    <span className="index-row-tier" style={{ color: meta.color }}>
                      <span
                        className={`tier-glyph${site.category === 'inscription' ? ' is-diamond' : ''}`}
                        style={{ background: meta.color }}
                      />
                      {pickText(lang, meta.si, meta.en, meta.ta)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Compact Embed Attribution Badge (when ?embed=1) */}
      {isEmbed && (
        <a
          href={`https://lankaatlas.org/${selectedSite ? `?site=${encodeURIComponent(selectedSite.id)}&lang=${lang}` : `?lang=${lang}`}`}
          target="_blank"
          rel="noopener noreferrer"
          className="embed-watermark"
        >
          <span>{t.brandTitle}</span>
          <span>· {t.openFullAtlas}</span>
          <ArrowUpRight size={13} />
        </a>
      )}

      {/* Floating Top-Left: Editorial Title Plate + Quiet Search & Filter Popover */}
      {!isEmbed && (
      <header className="floating-brand-bar">
        <div className="brand-plate">
          <div className="brand-titles">
            <h1>{t.brandTitle}</h1>
            <p>{t.brandSub}</p>
          </div>
          <span className="plate-count">
            {filteredSites.length}/{ATLAS_SITES.length}
          </span>
        </div>

        <div className="search-plate">
          <Search size={14} className="search-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
          />
          <button
            type="button"
            className={`plate-icon-btn${showFilters || hasActiveFacet ? ' is-active' : ''}`}
            onClick={() => {
              setShowFilters((v) => !v);
              setSearchFocused(false);
            }}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal size={13} />
            <span>{t.filtersBtn}</span>
            {hasActiveFacet && <span className="filter-badge-dot" />}
          </button>
        </div>

        <div className="explorer-strip is-four" role="toolbar" aria-label={t.routesTitle}>
          <button
            type="button"
            className={`explorer-pill${showJourneys || Boolean(activeRoute) ? ' is-active' : ''}`}
            onClick={() => {
              setShowJourneys((v) => !v);
              setShowTimeline(false);
              setShowFilters(false);
            }}
          >
            <RouteIcon size={13} />
            <span>{t.journeysBtn}</span>
          </button>
          <button
            type="button"
            className={`explorer-pill${showTimeline ? ' is-active' : ''}`}
            onClick={() => {
              setShowTimeline((v) => !v);
              setActiveRoute(null);
              setShowJourneys(false);
              setShowFilters(false);
            }}
          >
            <Crown size={13} />
            <span>{t.timelineBtn}</span>
          </button>
          <button
            type="button"
            className={`explorer-pill${showDistricts ? ' is-active' : ''}`}
            onClick={() => {
              setShowDistricts((v) => !v);
              setShowAranya(false);
              setShowNearby(false);
              setShowRegions(false);
              setShowFilters(false);
            }}
          >
            <Layers size={13} />
            <span>{t.districtsToggle}</span>
          </button>
          <button
            type="button"
            className={`explorer-pill${showAranya ? ' is-active' : ''}`}
            onClick={() => {
              setShowAranya((v) => !v);
              setShowDistricts(false);
              setShowNearby(false);
              setShowFilters(false);
            }}
          >
            <Trees size={13} />
            <span>{t.aranyaBtn}</span>
          </button>
        </div>

        {showSearchResults && (
          <div className="floating-popover">
            {filteredSites.length === 0 ? (
              <div className="popover-section">
                <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  {t.noMatches}
                </p>
                <button type="button" className="text-link-btn" onClick={handleResetFilters}>
                  {t.resetFilters}
                </button>
              </div>
            ) : (
              <ul className="search-results-list">
                {filteredSites.slice(0, 8).map((site) => {
                  const dist = DISTRICT_BY_ID.get(site.district_id);
                  const meta = TIER_META[site.primary_tier];
                  return (
                    <li key={site.id}>
                      <button
                        type="button"
                        className="search-result-item"
                        onClick={() => handleSelectSite(site)}
                      >
                        <div className="search-result-main">
                          <span
                            className={`tier-glyph${site.category === 'inscription' ? ' is-diamond' : ''}`}
                            style={{ background: meta.color }}
                          />
                          <div>
                            <strong>{pickSiteName(lang, site)}</strong>
                            <small>
                              {dist
                                ? pickText(lang, dist.name_si, dist.name_en)
                                : site.district_id}
                            </small>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {showFilters && !showSearchResults && (
          <div className="floating-popover">
            <div className="popover-section">
              <div className="popover-kicker">
                <span>{t.tiersTitle}</span>
                {hasActiveFacet && (
                  <button type="button" className="text-link-btn" onClick={handleResetFilters}>
                    {t.resetFilters}
                  </button>
                )}
              </div>
              <div className="tier-filter-grid">
                {TIER_ORDER.map((tierId) => {
                  const isAll = tierId === 'all';
                  const meta = isAll ? null : TIER_META[tierId];
                  return (
                    <button
                      key={tierId}
                      type="button"
                      className={`filter-opt${tier === tierId ? ' is-active' : ''}`}
                      onClick={() => setTier(tierId)}
                    >
                      {meta && (
                        <span
                          className={`tier-glyph${tierId === 'epigraphy' ? ' is-diamond' : ''}`}
                          style={{ background: meta.color }}
                        />
                      )}
                      <span>{isAll ? t.allTiers : pickText(lang, meta!.si, meta!.en, meta!.ta)}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={`filter-opt${onlySolosmasthana ? ' is-active' : ''}`}
                  onClick={() => setOnlySolosmasthana((v) => !v)}
                >
                  <span>✦ {t.solosmasthanaBadge}</span>
                </button>
                <button
                  type="button"
                  className={`filter-opt${showCanals ? ' is-active' : ''}`}
                  style={{ gridColumn: '1 / -1' }}
                  onClick={() => setShowCanals((v) => !v)}
                >
                  <Waves size={13} />
                  <span>{t.canalsToggle}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </header>
      )}

      {/* Floating Top-Right: Minimal Utility Cluster */}
      {!isEmbed && (
      <div className="floating-utilities">
        <div className="util-group" role="group" aria-label="View mode">
          <button
            type="button"
            className={`util-btn${viewMode === 'map' ? ' is-active' : ''}`}
            onClick={() => setViewMode('map')}
          >
            <MapIcon size={13} /> <span>{t.viewMap}</span>
          </button>
          <button
            type="button"
            className={`util-btn${viewMode === 'svg' ? ' is-active' : ''}`}
            onClick={() => setViewMode('svg')}
          >
            <Compass size={13} /> <span>{t.viewSvg}</span>
          </button>
          <button
            type="button"
            className={`util-btn${viewMode === 'list' ? ' is-active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <List size={13} /> <span>{t.viewList}</span>
          </button>
        </div>

        <div className="util-group">
          <button
            type="button"
            className={`util-btn${showNearby ? ' is-active' : ''}`}
            onClick={() => {
              setShowNearby((v) => !v);
              setShowDistricts(false);
              setShowAranya(false);
              setShowTrip(false);
              setShowJourneys(false);
            }}
            aria-label={t.nearbyTitle}
            title={t.nearbyTitle}
          >
            <LocateFixed size={14} /> <span className="util-tool-label">{t.nearbyBtn}</span>
          </button>
          <button
            type="button"
            className={`util-btn${showTrip ? ' is-active' : ''}`}
            onClick={() => {
              setShowTrip((v) => !v);
              setShowNearby(false);
              setShowDistricts(false);
              setShowAranya(false);
              setShowContribute(false);
            }}
            aria-label={t.tripTitle}
            title={t.tripTitle}
          >
            <Bookmark size={14} />
            <span className="util-tool-label">{t.tripBtn}</span>
            {tripIds.length > 0 && <b className="util-count-badge">{tripIds.length}</b>}
          </button>
          <button
            type="button"
            className={`util-btn${showRulers ? ' is-active' : ''}`}
            onClick={() => {
              setShowRulers((v) => !v);
              setShowEpigraphy(false);
              setShowLab(false);
              setSelectedSite(null);
            }}
            aria-label={t.rulersTitle}
            title={t.rulersTitle}
          >
            <BookOpen size={14} /> <span className="util-tool-label">{t.rulersBtn}</span>
          </button>
          <button
            type="button"
            className={`util-btn${showEpigraphy ? ' is-active' : ''}`}
            onClick={() => {
              setShowEpigraphy((v) => !v);
              setShowRulers(false);
              setShowLab(false);
              setSelectedSite(null);
            }}
            aria-label={t.epigraphyTitle}
            title={t.epigraphyTitle}
          >
            <ScrollText size={14} /> <span className="util-tool-label">{t.epigraphyBtn}</span>
          </button>
          <button
            type="button"
            className={`util-btn${showLab ? ' is-active' : ''}`}
            onClick={() => {
              setShowLab((v) => !v);
              setShowEpigraphy(false);
              setShowRulers(false);
              setSelectedSite(null);
            }}
            aria-label={t.labTitle}
            title={t.labTitle}
          >
            <FlaskConical size={14} /> <span className="util-tool-label">{t.labBtn}</span>
          </button>
          <button
            type="button"
            className="util-btn"
            onClick={() => setLang((l) => (l === 'si' ? 'ta' : l === 'ta' ? 'en' : 'si'))}
            title="Switch language: සිංහල / தமிழ் / English"
          >
            {lang === 'si' ? 'தமி' : lang === 'ta' ? 'EN' : 'සිං'}
          </button>
          <button
            type="button"
            className="util-btn"
            onClick={() => setTheme((th) => (th === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
            title={theme === 'dark' ? t.themeLight : t.themeDark}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            type="button"
            className="util-btn"
            onClick={() => setShowAbout(true)}
            aria-label={t.aboutBtn}
            title={t.aboutBtn}
          >
            <Info size={14} />
          </button>
        </div>
      </div>
      )}

      {/* Left Drawers: Contribute Pin-Picker, 25 Districts, Living Directory, OR Nearby Sites */}
      <Suspense fallback={null}>
        {!isEmbed && showContribute && (
          <ContributeDrawer
            initialSite={contributeSite}
            pickedCoord={pickedCoord}
            isPickingCoord={isPickingCoord}
            lang={lang}
            onTogglePick={() => setIsPickingCoord((v) => !v)}
            onClose={() => {
              setShowContribute(false);
              setIsPickingCoord(false);
            }}
          />
        )}

        {!isEmbed && showDistricts && !showAranya && !showNearby && !showContribute && (
          <DistrictPanel
            districts={ATLAS_DISTRICTS}
            reconciliation={DISTRICT_RECONCILIATION}
            selectedDistrictId={districtId}
            lang={lang}
            onSelectDistrict={setDistrictId}
            onClose={() => setShowDistricts(false)}
          />
        )}

        {!isEmbed && showAranya && !showContribute && (
          <AranyaDrawer
            directory={aranyaDir}
            profiles={regionalProfiles}
            districts={ATLAS_DISTRICTS}
            initialDistrictId={districtId}
            lang={lang}
            onFocusCoordinate={handleFocusAranyaCoord}
            onClose={() => setShowAranya(false)}
          />
        )}

        {!isEmbed && showNearby && !showContribute && !showTrip && (
          <NearbyDrawer
            sites={ATLAS_SITES}
            lang={lang}
            onSelectSite={handleSelectSite}
            onClose={() => setShowNearby(false)}
          />
        )}

        {!isEmbed && showTrip && !showContribute && (
          <TripDrawer
            tripIds={tripIds}
            lang={lang}
            onSelectSite={handleSelectSite}
            onMoveSite={handleMoveTripSite}
            onRemoveSite={handleToggleTripSite}
            onClearTrip={() => setTripIds([])}
            onClose={() => setShowTrip(false)}
          />
        )}

        {/* Right Archival Sheet: Rulers Index OR Epigraphy Archive OR Evidence Lab OR Site Monograph */}
        {showRulers && !isEmbed ? (
          <RulersDrawer
            data={rulersIndex}
            activeEntryId={activeRulerId}
            lang={lang}
            onSelectEntry={setActiveRulerId}
            onLocateSite={handleLocateFromLab}
            onClose={() => {
              setShowRulers(false);
              setActiveRulerId(null);
            }}
          />
        ) : showEpigraphy && !isEmbed ? (
          <EpigraphyDrawer
            sites={ATLAS_SITES}
            lang={lang}
            onLocateSite={handleLocateFromLab}
            onClose={() => setShowEpigraphy(false)}
          />
        ) : showLab && !isEmbed ? (
          <EvidenceLabDrawer
            lab={evidenceLab}
            lang={lang}
            onLocateSite={handleLocateFromLab}
            onClose={() => setShowLab(false)}
          />
        ) : (
          <SiteInspector
            site={selectedSite}
            lang={lang}
            isInTrip={Boolean(selectedSite && tripIds.includes(selectedSite.id))}
            onToggleTrip={isEmbed ? undefined : handleToggleTripSite}
            onSelectSite={handleSelectSite}
            onCompareSite={isEmbed ? undefined : (id) => setCompareSiteId(id)}
            onOpenContribute={isEmbed ? undefined : handleOpenContribute}
            onClose={() => setSelectedSite(null)}
          />
        )}
      </Suspense>

      {/* Bottom Floating Dock — Era Scrubber OR Active Journey Stepper */}
      {(!isEmbed || Boolean(activeRoute)) && (
      <div className="floating-bottom-dock">
        {showJourneys && !activeRoute && (
          <div className="journey-picker" role="menu" aria-label={t.routesTitle}>
            {ATLAS_ROUTES.map((r) => (
              <button
                key={r.id}
                type="button"
                className="journey-option"
                onClick={() => handleLaunchRoute(r)}
              >
                <div className="journey-opt-head">
                  <span className="route-swatch" style={{ background: r.color }} />
                  <span>{pickText(lang, r.name_si, r.name_en, r.name_ta)}</span>
                </div>
                <p>{pickText(lang, r.summary_si, r.summary_en, r.summary_ta)}</p>
                <span className="journey-opt-meta">
                  {r.stops.length} {pickText(lang, 'ස්ථාන', 'stops')}
                </span>
              </button>
            ))}
          </div>
        )}

        {activeRoute ? (
          <RouteBar
            route={activeRoute}
            stopIndex={routeStopIdx}
            isPlaying={isRoutePlaying}
            lang={lang}
            onPrev={() => {
              setIsRoutePlaying(false);
              setRouteStopIdx((i) => Math.max(0, i - 1));
            }}
            onNext={() => {
              setIsRoutePlaying(false);
              setRouteStopIdx((i) => Math.min(activeRoute.stops.length - 1, i + 1));
            }}
            onJump={(idx) => {
              setIsRoutePlaying(false);
              setRouteStopIdx(idx);
            }}
            onTogglePlay={() => setIsRoutePlaying((p) => !p)}
            onClose={handleClearRoute}
          />
        ) : showTimeline ? (
          <Suspense fallback={null}>
            <TimelineBar
              timeline={timelineData}
              reignIndex={reignIdx}
              showRegions={showRegions}
              lang={lang}
              onChangeReign={setReignIdx}
              onToggleRegions={() => {
                setShowRegions((v) => !v);
                setShowDistricts(false);
              }}
              onSelectSiteId={handleLocateFromLab}
              onClose={() => {
                setShowTimeline(false);
                setShowRegions(false);
              }}
            />
          </Suspense>
        ) : (
          <nav className="era-dock" aria-label={t.erasTitle}>
                {ERA_ORDER.map((eraId) => (
              <button
                key={eraId}
                type="button"
                className={`era-tab${era === eraId ? ' is-active' : ''}`}
                onClick={() => setEra(eraId)}
              >
                {pickText(lang, ERA_LABELS[eraId].si, ERA_LABELS[eraId].en, ERA_LABELS[eraId].ta)}
              </button>
            ))}
          </nav>
        )}
      </div>
      )}

      <Suspense fallback={null}>
        {showAbout && (
          <AboutModal manifest={ATLAS_MANIFEST} lang={lang} onClose={() => setShowAbout(false)} />
        )}
        {compareSiteId && (
          <CompareModal
            initialSiteId={compareSiteId}
            lang={lang}
            onSelectSite={handleSelectSite}
            onClose={() => setCompareSiteId(null)}
          />
        )}
      </Suspense>
    </div>
  );
}
