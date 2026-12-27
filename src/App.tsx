import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Info,
  Layers,
  List,
  Map as MapIcon,
  Moon,
  Route as RouteIcon,
  Search,
  Sun,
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
import type { AtlasSite, EraId, EvidenceTier, Lang, SacredRoute, Theme, ViewMode } from './types';
import { ERA_LABELS, TIER_META, UI_STRINGS, pickText } from './strings';
import { MapView } from './MapView';
import { SvgAtlasView } from './SvgAtlasView';
import { SiteInspector } from './SiteInspector';
import { DistrictPanel } from './DistrictPanel';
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
  const [theme, setTheme] = useState<Theme>('dark');
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [query, setQuery] = useState('');
  const [era, setEra] = useState<EraId>('all');
  const [tier, setTier] = useState<EvidenceTier | 'all'>('all');
  const [districtId, setDistrictId] = useState<string | 'all'>('all');
  const [onlySolosmasthana, setOnlySolosmasthana] = useState(false);

  const [selectedSite, setSelectedSite] = useState<AtlasSite | null>(
    () => SITE_BY_ID.get('lk_mihintale') ?? ATLAS_SITES[0] ?? null,
  );
  const [activeRoute, setActiveRoute] = useState<SacredRoute | null>(null);
  const [routeStopIdx, setRouteStopIdx] = useState(0);
  const [isRoutePlaying, setIsRoutePlaying] = useState(false);
  const [showDistricts, setShowDistricts] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const t = UI_STRINGS[lang];

  // Sync theme & lang attributes on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
  }, [theme, lang]);

  // Keyboard shortcut `/` or Ctrl/Cmd+K to focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if ((e.key === '/' && !isInput) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && showAbout) {
        setShowAbout(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAbout]);

  // Route playback timer (respects reduced motion)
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

  // Sync selected site whenever route stop advances
  useEffect(() => {
    if (!activeRoute) return;
    const stop = activeRoute.stops[routeStopIdx];
    if (!stop) return;
    const site = SITE_BY_ID.get(stop.site_id);
    if (site) setSelectedSite(site);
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

  const handleLaunchRoute = useCallback((route: SacredRoute) => {
    setEra('all');
    setTier('all');
    setDistrictId('all');
    setOnlySolosmasthana(false);
    setQuery('');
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

  const handleFallbackToSvg = useCallback(() => {
    setViewMode('svg');
  }, []);

  return (
    <div className="atlas-shell">
      <header className="masthead">
        <div className="masthead-left">
          <div className="brand-seal" aria-hidden="true">
            <Compass size={19} />
          </div>
          <div className="brand-copy">
            <h1>{t.brandTitle}</h1>
            <p>{t.brandSub}</p>
          </div>
        </div>

        <div className="masthead-search">
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
          />
          <span className="count-pill">{t.sitesShown(filteredSites.length, ATLAS_SITES.length)}</span>
        </div>

        <div className="masthead-actions">
          <div className="segmented" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === 'map' ? 'is-active' : ''}
              onClick={() => setViewMode('map')}
            >
              <MapIcon size={14} /> <span>{t.viewMap}</span>
            </button>
            <button
              type="button"
              className={viewMode === 'svg' ? 'is-active' : ''}
              onClick={() => setViewMode('svg')}
            >
              <Compass size={14} /> <span>{t.viewSvg}</span>
            </button>
            <button
              type="button"
              className={viewMode === 'list' ? 'is-active' : ''}
              onClick={() => setViewMode('list')}
            >
              <List size={14} /> <span>{t.viewList}</span>
            </button>
          </div>

          <button
            type="button"
            className={`action-btn${showDistricts ? ' is-active' : ''}`}
            onClick={() => setShowDistricts((v) => !v)}
          >
            <Layers size={14} /> <span>{t.districtsToggle}</span>
          </button>

          <button
            type="button"
            className="action-btn"
            onClick={() => setLang((l) => (l === 'si' ? 'en' : 'si'))}
          >
            {lang === 'si' ? 'EN' : 'සිංහල'}
          </button>

          <button
            type="button"
            className="action-btn"
            onClick={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
            title={theme === 'dark' ? t.themeLight : t.themeDark}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          <button type="button" className="action-btn" onClick={() => setShowAbout(true)}>
            <Info size={14} /> <span>{t.aboutBtn}</span>
          </button>
        </div>
      </header>

      <div className="filter-ribbon">
        <div className="filter-group">
          <span className="filter-label">{t.erasTitle}:</span>
          <div className="chip-row">
            {ERA_ORDER.map((eraId) => (
              <button
                key={eraId}
                type="button"
                className={`filter-chip${era === eraId ? ' is-active' : ''}`}
                onClick={() => setEra(eraId)}
              >
                {pickText(lang, ERA_LABELS[eraId].si, ERA_LABELS[eraId].en)}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">{t.tiersTitle}:</span>
          <div className="chip-row">
            {TIER_ORDER.map((tierId) => {
              const isAll = tierId === 'all';
              const meta = isAll ? null : TIER_META[tierId];
              return (
                <button
                  key={tierId}
                  type="button"
                  className={`filter-chip${tier === tierId ? ' is-active' : ''}`}
                  onClick={() => setTier(tierId)}
                >
                  {meta && <span className="tier-dot" style={{ background: meta.color }} />}
                  {isAll ? t.allTiers : pickText(lang, meta!.si, meta!.en)}
                </button>
              );
            })}
            <button
              type="button"
              className={`filter-chip${onlySolosmasthana ? ' is-active' : ''}`}
              onClick={() => setOnlySolosmasthana((v) => !v)}
            >
              ✦ {t.solosmasthanaBadge}
            </button>
          </div>
        </div>
      </div>

      <main id="atlas-main" className="atlas-workspace">
        <aside className="left-rail" aria-label={t.routesTitle}>
          <div className="rail-section">
            <h2 className="rail-heading">
              <RouteIcon size={14} /> {t.routesTitle}
            </h2>
            <div className="route-cards">
              {ATLAS_ROUTES.map((r) => {
                const isActive = activeRoute?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`route-card${isActive ? ' is-active' : ''}`}
                    onClick={() => (isActive ? handleClearRoute() : handleLaunchRoute(r))}
                  >
                    <div className="route-card-top">
                      <span className="route-swatch" style={{ background: r.color }} />
                      <strong>{pickText(lang, r.name_si, r.name_en)}</strong>
                    </div>
                    <p>{pickText(lang, r.summary_si, r.summary_en)}</p>
                    <span className="route-stops-meta">
                      {r.stops.length} {pickText(lang, 'ස්ථාන', 'stops')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rail-section rail-sites">
            <h2 className="rail-heading">
              {t.sitesShown(filteredSites.length, ATLAS_SITES.length)}
            </h2>
            {filteredSites.length === 0 ? (
              <div className="empty-list">
                <p>{t.noMatches}</p>
                <button type="button" className="reset-dist-btn" onClick={handleResetFilters}>
                  {t.resetFilters}
                </button>
              </div>
            ) : (
              <ul className="site-index-list">
                {filteredSites.map((site) => {
                  const dist = DISTRICT_BY_ID.get(site.district_id);
                  const isSel = selectedSite?.id === site.id;
                  return (
                    <li key={site.id}>
                      <button
                        type="button"
                        className={`site-index-btn${isSel ? ' is-selected' : ''}`}
                        onClick={() => setSelectedSite(site)}
                      >
                        <span
                          className="tier-dot"
                          style={{ background: TIER_META[site.primary_tier].color }}
                        />
                        <span className="site-index-text">
                          <strong>{pickText(lang, site.name_si, site.name_en)}</strong>
                          <small>
                            {dist ? pickText(lang, dist.name_si, dist.name_en) : site.district_id}
                          </small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        <section className="center-stage">
          {viewMode === 'map' && (
            <MapView
              sites={filteredSites}
              districts={ATLAS_DISTRICTS}
              selectedSite={selectedSite}
              activeRoute={activeRoute}
              activeStopIndex={routeStopIdx}
              showDistricts={showDistricts}
              lang={lang}
              theme={theme}
              onSelectSite={setSelectedSite}
              onSelectDistrict={(dId) => setDistrictId((prev) => (prev === dId ? 'all' : dId))}
              onFallbackToSvg={handleFallbackToSvg}
            />
          )}

          {viewMode === 'svg' && (
            <SvgAtlasView
              sites={filteredSites}
              districts={ATLAS_DISTRICTS}
              selectedSite={selectedSite}
              activeRoute={activeRoute}
              activeStopIndex={routeStopIdx}
              showDistricts={showDistricts}
              lang={lang}
              onSelectSite={setSelectedSite}
              onSelectDistrict={(dId) => setDistrictId((prev) => (prev === dId ? 'all' : dId))}
            />
          )}

          {viewMode === 'list' && (
            <div className="list-stage">
              <div className="list-grid">
                {filteredSites.map((site) => {
                  const dist = DISTRICT_BY_ID.get(site.district_id);
                  const isSel = selectedSite?.id === site.id;
                  const meta = TIER_META[site.primary_tier];
                  return (
                    <button
                      key={site.id}
                      type="button"
                      className={`list-card${isSel ? ' is-selected' : ''}`}
                      onClick={() => setSelectedSite(site)}
                    >
                      <div className="list-card-head">
                        <span className="tier-dot" style={{ background: meta.color }} />
                        <span style={{ color: meta.color }}>
                          {pickText(lang, meta.si, meta.en)}
                        </span>
                        {dist && (
                          <span className="list-dist">
                            · {pickText(lang, dist.name_si, dist.name_en)}
                          </span>
                        )}
                      </div>
                      <h3>{pickText(lang, site.name_si, site.name_en)}</h3>
                      <p>{pickText(lang, site.summary_si, site.summary_en)}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {showDistricts && (
            <DistrictPanel
              districts={ATLAS_DISTRICTS}
              reconciliation={DISTRICT_RECONCILIATION}
              selectedDistrictId={districtId}
              lang={lang}
              onSelectDistrict={setDistrictId}
              onClose={() => setShowDistricts(false)}
            />
          )}

          {activeRoute && (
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
              onTogglePlay={() => setIsRoutePlaying((p) => !p)}
              onClose={handleClearRoute}
            />
          )}
        </section>

        <SiteInspector
          site={selectedSite}
          lang={lang}
          onClose={() => setSelectedSite(null)}
        />
      </main>

      {showAbout && (
        <AboutModal manifest={ATLAS_MANIFEST} lang={lang} onClose={() => setShowAbout(false)} />
      )}
    </div>
  );
}
