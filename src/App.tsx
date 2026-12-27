import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  FlaskConical,
  Info,
  Layers,
  List,
  Map as MapIcon,
  Moon,
  Route as RouteIcon,
  Search,
  SlidersHorizontal,
  Sun,
  Trees,
} from 'lucide-react';
import {
  ARANYA_DIRECTORY,
  ATLAS_DISTRICTS,
  ATLAS_MANIFEST,
  ATLAS_ROUTES,
  ATLAS_SITES,
  DISTRICT_BY_ID,
  DISTRICT_RECONCILIATION,
  EVIDENCE_LAB,
  SITE_BY_ID,
  filterSites,
} from './data';
import type { AtlasSite, EraId, EvidenceTier, Lang, SacredRoute, Theme, ViewMode } from './types';
import { ERA_LABELS, TIER_META, UI_STRINGS, pickText } from './strings';
import { MapView } from './MapView';
import { SvgAtlasView } from './SvgAtlasView';
import { SiteInspector } from './SiteInspector';
import { DistrictPanel } from './DistrictPanel';
import { AranyaDrawer } from './AranyaDrawer';
import { EvidenceLabDrawer } from './EvidenceLabDrawer';
import { RouteBar } from './RouteBar';
import { AboutModal } from './AboutModal';

const ERA_ORDER: EraId[] = [
  'all',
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

function getInitialLang(): Lang {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('lang');
  if (q === 'en' || q === 'si') return q;
  return 'si';
}

export function App() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [theme, setTheme] = useState<Theme>('light');
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [query, setQuery] = useState('');
  const [era, setEra] = useState<EraId>('all');
  const [tier, setTier] = useState<EvidenceTier | 'all'>('all');
  const [districtId, setDistrictId] = useState<string | 'all'>('all');
  const [onlySolosmasthana, setOnlySolosmasthana] = useState(false);

  const [selectedSite, setSelectedSite] = useState<AtlasSite | null>(null);
  const [activeRoute, setActiveRoute] = useState<SacredRoute | null>(null);
  const [routeStopIdx, setRouteStopIdx] = useState(0);
  const [isRoutePlaying, setIsRoutePlaying] = useState(false);

  const [showFilters, setShowFilters] = useState(false);
  const [showJourneys, setShowJourneys] = useState(false);
  const [showDistricts, setShowDistricts] = useState(false);
  const [showAranya, setShowAranya] = useState(false);
  const [showLab, setShowLab] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_STRINGS[lang];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
  }, [theme, lang]);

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

  const hasActiveFacet = tier !== 'all' || onlySolosmasthana || districtId !== 'all';
  const hasRightSheet = Boolean(selectedSite) || showLab;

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
    setSelectedSite(site);
  }, []);

  const handleFallbackToSvg = useCallback(() => {
    setViewMode('svg');
  }, []);

  const showSearchResults = searchFocused && query.trim().length > 0;

  return (
    <div className={`atlas-viewport${hasRightSheet ? ' has-sheet' : ''}`}>
      {/* Full-Bleed Primary Atlas Surface */}
      <main id="atlas-main" className="canvas-layer">
        {viewMode === 'map' && (
          <MapView
            sites={filteredSites}
            selectedSite={selectedSite}
            selectedDistrictId={districtId}
            activeRoute={activeRoute}
            activeStopIndex={routeStopIdx}
            showDistricts={showDistricts}
            lang={lang}
            theme={theme}
            onSelectSite={handleSelectSite}
            onSelectDistrict={(dId) => setDistrictId((prev) => (prev === dId ? 'all' : dId))}
            onFallbackToSvg={handleFallbackToSvg}
          />
        )}

        {viewMode === 'svg' && (
          <SvgAtlasView
            sites={filteredSites}
            selectedSite={selectedSite}
            selectedDistrictId={districtId}
            activeRoute={activeRoute}
            activeStopIndex={routeStopIdx}
            showDistricts={showDistricts}
            lang={lang}
            onSelectSite={handleSelectSite}
            onSelectDistrict={(dId) => setDistrictId((prev) => (prev === dId ? 'all' : dId))}
          />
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
                      <strong>{pickText(lang, site.name_si, site.name_en)}</strong>
                      <small>
                        {dist ? pickText(lang, dist.name_si, dist.name_en) : site.district_id}
                      </small>
                    </div>
                    <p className="index-row-summary">
                      {pickText(lang, site.summary_si, site.summary_en)}
                    </p>
                    <span className="index-row-tier" style={{ color: meta.color }}>
                      <span
                        className={`tier-glyph${site.category === 'inscription' ? ' is-diamond' : ''}`}
                        style={{ background: meta.color }}
                      />
                      {pickText(lang, meta.si, meta.en)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Floating Top-Left: Editorial Title Plate + Quiet Search & Filter Popover */}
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
                            <strong>{pickText(lang, site.name_si, site.name_en)}</strong>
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
                      <span>{isAll ? t.allTiers : pickText(lang, meta!.si, meta!.en)}</span>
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
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Floating Top-Right: Minimal Utility Cluster */}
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
            className={`util-btn${showLab ? ' is-active' : ''}`}
            onClick={() => {
              setShowLab((v) => !v);
              setSelectedSite(null);
            }}
            title={t.labTitle}
          >
            <FlaskConical size={13} /> <span>{t.labBtn}</span>
          </button>
          <button
            type="button"
            className="util-btn"
            onClick={() => setLang((l) => (l === 'si' ? 'en' : 'si'))}
          >
            {lang === 'si' ? 'EN' : 'සිං'}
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

      {/* Left Drawers: 25 Districts OR 617 Arañña Directory */}
      {showDistricts && !showAranya && (
        <DistrictPanel
          districts={ATLAS_DISTRICTS}
          reconciliation={DISTRICT_RECONCILIATION}
          selectedDistrictId={districtId}
          lang={lang}
          onSelectDistrict={setDistrictId}
          onClose={() => setShowDistricts(false)}
        />
      )}

      {showAranya && (
        <AranyaDrawer
          directory={ARANYA_DIRECTORY}
          districts={ATLAS_DISTRICTS}
          initialDistrictId={districtId}
          lang={lang}
          onClose={() => setShowAranya(false)}
        />
      )}

      {/* Right Archival Sheet: Evidence Lab OR Site Monograph */}
      {showLab ? (
        <EvidenceLabDrawer
          lab={EVIDENCE_LAB}
          lang={lang}
          onLocateSite={handleLocateFromLab}
          onClose={() => setShowLab(false)}
        />
      ) : (
        <SiteInspector site={selectedSite} lang={lang} onClose={() => setSelectedSite(null)} />
      )}

      {/* Bottom Floating Dock — Era Scrubber OR Active Journey Stepper */}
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
                  <span>{pickText(lang, r.name_si, r.name_en)}</span>
                </div>
                <p>{pickText(lang, r.summary_si, r.summary_en)}</p>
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
        ) : (
          <nav className="era-dock" aria-label={t.erasTitle}>
            {ERA_ORDER.map((eraId) => (
              <button
                key={eraId}
                type="button"
                className={`era-tab${era === eraId ? ' is-active' : ''}`}
                onClick={() => setEra(eraId)}
              >
                {pickText(lang, ERA_LABELS[eraId].si, ERA_LABELS[eraId].en)}
              </button>
            ))}
            <span className="dock-divider" aria-hidden="true" />
            <button
              type="button"
              className={`dock-action${showJourneys ? ' is-active' : ''}`}
              onClick={() => setShowJourneys((v) => !v)}
            >
              <RouteIcon size={13} />
              <span>{t.journeysBtn}</span>
            </button>
            <button
              type="button"
              className={`dock-action${showDistricts ? ' is-active' : ''}`}
              onClick={() => {
                setShowDistricts((v) => !v);
                setShowAranya(false);
                setShowFilters(false);
              }}
            >
              <Layers size={13} />
              <span>{t.districtsToggle}</span>
            </button>
            <button
              type="button"
              className={`dock-action${showAranya ? ' is-active' : ''}`}
              onClick={() => {
                setShowAranya((v) => !v);
                setShowDistricts(false);
                setShowFilters(false);
              }}
            >
              <Trees size={13} />
              <span>{t.aranyaBtn}</span>
            </button>
          </nav>
        )}
      </div>

      {showAbout && (
        <AboutModal manifest={ATLAS_MANIFEST} lang={lang} onClose={() => setShowAbout(false)} />
      )}
    </div>
  );
}
