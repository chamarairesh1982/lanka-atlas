import { useMemo } from 'react';
import type {
  AtlasSite,
  DistrictGeoFeature,
  DistrictsGeoJSON,
  HistoricalRegion,
  HydraulicCanalsData,
  Lang,
  SacredRoute,
} from './types';
import { ANURADHAPURA_PRECINCT_IDS, SITE_BY_ID } from './data';
import { SHORT_MAP_LABELS, TIER_META, pickSiteName, pickText } from './strings';

interface SvgAtlasViewProps {
  sites: AtlasSite[];
  districtsGeo: DistrictsGeoJSON | null;
  historicalRegions: HistoricalRegion[] | null;
  hydraulicCanals: HydraulicCanalsData | null;
  selectedSite: AtlasSite | null;
  selectedDistrictId: string | 'all';
  activeRoute: SacredRoute | null;
  activeStopIndex: number;
  showDistricts: boolean;
  showRegions: boolean;
  showCanals: boolean;
  lang: Lang;
  onSelectSite: (site: AtlasSite) => void;
  onSelectDistrict: (districtId: string) => void;
}

const MIN_LNG = 79.35;
const MAX_LNG = 82.15;
const MIN_LAT = 5.72;
const MAX_LAT = 10.02;

function project(lat: number, lng: number): [number, number] {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 450 + 55;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * 650 + 55;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

function ringToSvgPath(ring: number[][]): string {
  return (
    ring
      .map(([lng, lat], idx) => {
        const [x, y] = project(lat, lng);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

function featureToSvgPath(feature: DistrictGeoFeature): string {
  if (feature.geometry.type === 'Polygon') {
    const rings = feature.geometry.coordinates as number[][][];
    return rings.map(ringToSvgPath).join(' ');
  }
  const polys = feature.geometry.coordinates as number[][][][];
  return polys.map((poly) => poly.map(ringToSvgPath).join(' ')).join(' ');
}

function choroplethFill(rows: number): string {
  if (rows >= 1100) return 'color-mix(in srgb, var(--accent) 52%, var(--paper))';
  if (rows >= 700) return 'color-mix(in srgb, var(--accent) 36%, var(--paper))';
  if (rows >= 350) return 'color-mix(in srgb, var(--accent) 22%, var(--paper))';
  if (rows >= 100) return 'color-mix(in srgb, var(--accent) 12%, var(--paper))';
  return 'var(--paper-tint)';
}

const SVG_LABEL_PLACEMENT: Record<
  string,
  { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }
> = {
  lk_nagadipa: { dx: 10, dy: -8, anchor: 'start' },
  lk_anuradhapura: { dx: -10, dy: 4, anchor: 'end' },
  lk_seruwila: { dx: 10, dy: -5, anchor: 'start' },
  lk_sigiriya: { dx: 10, dy: 4, anchor: 'start' },
  lk_dalada_maligawa: { dx: -10, dy: -6, anchor: 'end' },
  lk_kelaniya: { dx: 10, dy: 12, anchor: 'start' },
  lk_dighavapi: { dx: -10, dy: 12, anchor: 'end' },
  lk_sri_pada: { dx: -10, dy: 12, anchor: 'end' },
  lk_kataragama: { dx: -10, dy: -6, anchor: 'end' },
};

export function SvgAtlasView({
  sites,
  districtsGeo,
  historicalRegions,
  hydraulicCanals,
  selectedSite,
  selectedDistrictId,
  activeRoute,
  activeStopIndex,
  showDistricts,
  showRegions,
  showCanals,
  lang,
  onSelectSite,
  onSelectDistrict,
}: SvgAtlasViewProps) {
  const regionColorByDist = useMemo(() => {
    const map = new Map<string, string>();
    if (historicalRegions) {
      for (const reg of historicalRegions) {
        for (const dId of reg.district_ids) map.set(dId, reg.color);
      }
    }
    return map;
  }, [historicalRegions]);
  const districtPaths = useMemo(
    () =>
      (districtsGeo?.features ?? []).map((f) => ({
        id: f.properties.id,
        props: f.properties,
        d: featureToSvgPath(f),
      })),
    [districtsGeo],
  );

  const routePoints = activeRoute
    ? activeRoute.stops
        .map((st) => SITE_BY_ID.get(st.site_id))
        .filter((s): s is AtlasSite => Boolean(s))
        .map((s) => project(s.lat, s.lng))
    : [];

  const routePath =
    routePoints.length >= 2
      ? routePoints.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ')
      : '';

  // Avoid drawing 8 overlapping dots inside Anuradhapura on the static 2D island plate
  const visibleSvgSites = sites.filter(
    (s) =>
      !ANURADHAPURA_PRECINCT_IDS.has(s.id) ||
      s.id === 'lk_anuradhapura' ||
      selectedSite?.id === s.id ||
      Boolean(activeRoute?.stops.some((st) => st.site_id === s.id)),
  );

  return (
    <div className="svg-stage" role="region" aria-label="2D Sri Lanka Atlas">
      <svg viewBox="0 0 560 760" className="lanka-svg">
        {/* Archival Plate Double-Line Neatline */}
        <rect
          x="10"
          y="10"
          width="540"
          height="740"
          fill="var(--paper)"
          stroke="var(--rule-strong)"
          strokeWidth="1.5"
        />
        <rect
          x="16"
          y="16"
          width="528"
          height="728"
          fill="none"
          stroke="var(--rule)"
          strokeWidth="0.8"
        />

        {/* Graticule Hairlines */}
        {[6, 7, 8, 9].map((lat) => {
          const [, y] = project(lat, 80);
          return (
            <g key={`lat-${lat}`}>
              <line
                x1="16"
                y1={y}
                x2="544"
                y2={y}
                stroke="var(--rule)"
                strokeWidth="0.6"
                strokeDasharray="3 6"
              />
              <text x="22" y={y - 4} fontSize="9" fontFamily="var(--font-mono)" fill="var(--ink-muted)">
                {lat}°N
              </text>
            </g>
          );
        })}
        {[80, 81].map((lng) => {
          const [x] = project(7, lng);
          return (
            <g key={`lng-${lng}`}>
              <line
                x1={x}
                y1="16"
                x2={x}
                y2="744"
                stroke="var(--rule)"
                strokeWidth="0.6"
                strokeDasharray="3 6"
              />
              <text x={x + 4} y="30" fontSize="9" fontFamily="var(--font-mono)" fill="var(--ink-muted)">
                {lng}°E
              </text>
            </g>
          );
        })}

        {/* Quiet North Arrow */}
        <g transform="translate(500, 68)" opacity="0.65">
          <line x1="0" y1="22" x2="0" y2="-16" stroke="var(--ink)" strokeWidth="1" />
          <polygon points="0,-20 -4,-10 0,-13 4,-10" fill="var(--ink)" />
          <text x="0" y="-24" textAnchor="middle" fontSize="9" fontFamily="var(--font-serif)" fill="var(--ink)">
            N
          </text>
        </g>

        {/* Real 25-District Polygons (subtle survey hairlines normally; shaded choropleth in Districts mode) */}
        <g>
          {districtPaths.map(({ id, props, d }) => {
            const isSelected = selectedDistrictId === id;
            const regColor = regionColorByDist.get(id);
            const fill = showRegions && regColor
              ? `color-mix(in srgb, ${regColor} 28%, var(--paper))`
              : showDistricts
                ? choroplethFill(props.temple_directory_rows)
                : 'var(--paper-tint)';
            return (
              <path
                key={id}
                d={d}
                fill={fill}
                stroke={isSelected ? 'var(--accent)' : showDistricts ? 'var(--ink-soft)' : 'var(--rule-strong)'}
                strokeWidth={isSelected ? '1.8' : showDistricts ? '0.8' : '0.55'}
                strokeLinejoin="round"
                className={showDistricts ? 'svg-district-node' : undefined}
                onClick={showDistricts ? () => onSelectDistrict(id) : undefined}
              >
                <title>
                  {`${pickText(lang, props.name_si, props.name_en)} — ${props.temple_directory_rows.toLocaleString()} / ${props.aranya_rows} Arañña`}
                </title>
              </path>
            );
          })}
        </g>

        {/* Ancient Hydraulic Feeder Canals */}
        {showCanals && hydraulicCanals && (
          <g>
            {hydraulicCanals.canals.map((canal) => {
              const d = canal.coordinates
                .map(([lng, lat], i) => {
                  const [x, y] = project(lat, lng);
                  return `${i === 0 ? 'M' : 'L'}${x},${y}`;
                })
                .join(' ');
              return (
                <g key={canal.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke={canal.color}
                    strokeWidth="5"
                    strokeOpacity="0.22"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={canal.color}
                    strokeWidth="2.2"
                    strokeDasharray="4 2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <title>{pickText(lang, canal.name_si, canal.name_en, canal.name_ta)}</title>
                  </path>
                </g>
              );
            })}
          </g>
        )}

        {/* Active route path */}
        {activeRoute && routePath && (
          <path
            d={routePath}
            fill="none"
            stroke={activeRoute.color}
            strokeWidth="2.2"
            strokeDasharray="5 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Site markers */}
        {visibleSvgSites.map((site) => {
          const [cx, cy] = project(site.lat, site.lng);
          const isSelected = selectedSite?.id === site.id;
          const tierColor = TIER_META[site.primary_tier].color;
          const stopIdx = activeRoute
            ? activeRoute.stops.findIndex((st) => st.site_id === site.id)
            : -1;
          const isActiveStop = stopIdx >= 0 && stopIdx === activeStopIndex;
          const placement = SVG_LABEL_PLACEMENT[site.id];
          const showLabel = !showDistricts && (isSelected || isActiveStop || Boolean(placement));
          const shortObj = SHORT_MAP_LABELS[site.id];
          const shortName = shortObj
            ? pickText(lang, shortObj.si, shortObj.en, shortObj.ta)
            : pickSiteName(lang, site).split('(')[0].trim();
          const dx = placement?.dx ?? (cx > 340 ? -10 : 10);
          const dy = placement?.dy ?? 4;
          const anchor = placement?.anchor ?? (cx > 340 ? 'end' : 'start');

          return (
            <g
              key={site.id}
              className="svg-site-node"
              tabIndex={0}
              role="button"
              aria-label={pickText(lang, site.name_si, site.name_en)}
              onClick={() => onSelectSite(site)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectSite(site);
                }
              }}
            >
              {(isSelected || isActiveStop) && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="12"
                  fill={tierColor}
                  fillOpacity="0.2"
                  stroke={tierColor}
                  strokeWidth="1.2"
                />
              )}
              {site.category === 'inscription' ? (
                <rect
                  x={cx - 4.5}
                  y={cy - 4.5}
                  width="9"
                  height="9"
                  transform={`rotate(45 ${cx} ${cy})`}
                  fill={tierColor}
                  stroke="var(--paper)"
                  strokeWidth="1.4"
                />
              ) : (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 6.5 : 4.8}
                  fill={site.coord_precision === 'approximate_zone' ? 'var(--paper)' : tierColor}
                  stroke={site.coord_precision === 'approximate_zone' ? tierColor : 'var(--paper)'}
                  strokeWidth="1.6"
                  strokeDasharray={site.coord_precision === 'approximate_zone' ? '2 2' : undefined}
                />
              )}
              {stopIdx >= 0 && (
                <text
                  x={cx}
                  y={cy - 10}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                  fill="var(--ink)"
                >
                  {stopIdx + 1}
                </text>
              )}
              {showLabel && (
                <text
                  x={cx + dx}
                  y={cy + dy}
                  textAnchor={anchor}
                  fontSize="10.5"
                  fontWeight={isSelected ? '700' : '600'}
                  fill="var(--ink)"
                  stroke="var(--paper)"
                  strokeWidth="3.5"
                  paintOrder="stroke"
                >
                  {shortName}
                </text>
              )}
              <title>{pickText(lang, site.name_si, site.name_en)}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
