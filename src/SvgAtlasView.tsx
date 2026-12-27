import type { AtlasSite, DistrictSummary, Lang, SacredRoute } from './types';
import { SITE_BY_ID } from './data';
import { SHORT_MAP_LABELS, TIER_META, pickText } from './strings';

interface SvgAtlasViewProps {
  sites: AtlasSite[];
  districts: DistrictSummary[];
  selectedSite: AtlasSite | null;
  activeRoute: SacredRoute | null;
  activeStopIndex: number;
  showDistricts: boolean;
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

// Detailed natural coastline polygon for Sri Lanka (Point Pedro clockwise)
const LANKA_COAST: [number, number][] = [
  [9.83, 80.24],
  [9.79, 80.02],
  [9.72, 79.89],
  [9.65, 79.96],
  [9.59, 80.12],
  [9.49, 80.04],
  [9.30, 80.05],
  [9.12, 80.07],
  [8.98, 79.90],
  [8.82, 79.93],
  [8.55, 79.94],
  [8.32, 79.84],
  [8.23, 79.72],
  [8.02, 79.80],
  [7.80, 79.82],
  [7.58, 79.79],
  [7.21, 79.84],
  [6.93, 79.84],
  [6.71, 79.90],
  [6.42, 79.99],
  [6.15, 80.10],
  [6.03, 80.21],
  [5.97, 80.42],
  [5.92, 80.59],
  [6.02, 80.79],
  [6.12, 81.12],
  [6.24, 81.39],
  [6.42, 81.57],
  [6.65, 81.79],
  [6.84, 81.84],
  [7.12, 81.86],
  [7.39, 81.83],
  [7.64, 81.74],
  [7.86, 81.57],
  [8.12, 81.46],
  [8.41, 81.25],
  [8.58, 81.24],
  [8.77, 81.14],
  [8.99, 80.98],
  [9.27, 80.82],
  [9.48, 80.60],
  [9.66, 80.42],
  [9.83, 80.24],
];

const COAST_PATH =
  LANKA_COAST.map(([lat, lng], idx) => {
    const [x, y] = project(lat, lng);
    return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
  }).join(' ') + ' Z';

// Hand-tuned label placements using concise names so zero labels overlap dots or cross the neatline
const SVG_LABEL_PLACEMENT: Record<string, { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }> = {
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
  districts,
  selectedSite,
  activeRoute,
  activeStopIndex,
  showDistricts,
  lang,
  onSelectSite,
  onSelectDistrict,
}: SvgAtlasViewProps) {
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

  return (
    <div className="svg-stage" role="region" aria-label="2D Sri Lanka Atlas">
      <svg viewBox="0 0 560 760" className="lanka-svg">
        {/* Archival Plate Double-Line Neatline */}
        <rect x="10" y="10" width="540" height="740" fill="var(--paper)" stroke="var(--rule-strong)" strokeWidth="1.5" />
        <rect x="16" y="16" width="528" height="728" fill="none" stroke="var(--rule)" strokeWidth="0.8" />

        {/* Graticule Hairlines */}
        {[6, 7, 8, 9].map((lat) => {
          const [, y] = project(lat, 80);
          return (
            <g key={`lat-${lat}`}>
              <line x1="16" y1={y} x2="544" y2={y} stroke="var(--rule)" strokeWidth="0.6" strokeDasharray="3 6" />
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
              <line x1={x} y1="16" x2={x} y2="744" stroke="var(--rule)" strokeWidth="0.6" strokeDasharray="3 6" />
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

        {/* Sri Lanka Island Plate */}
        <path
          d={COAST_PATH}
          fill="var(--paper-tint)"
          stroke="var(--ink-soft)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* District density bubbles when toggled */}
        {showDistricts &&
          districts.map((d) => {
            const [cx, cy] = project(d.lat, d.lng);
            const r = Math.max(8, Math.min(24, 6 + Math.sqrt(d.temple_directory_rows) * 0.44));
            return (
              <g
                key={d.id}
                className="svg-district-node"
                tabIndex={0}
                role="button"
                aria-label={`${pickText(lang, d.name_si, d.name_en)}: ${d.temple_directory_rows}`}
                onClick={() => onSelectDistrict(d.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDistrict(d.id);
                  }
                }}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="var(--accent)"
                  fillOpacity="0.16"
                  stroke="var(--accent)"
                  strokeWidth="1"
                />
                <text
                  x={cx}
                  y={cy + 3.2}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                  fill="var(--ink)"
                >
                  {d.temple_directory_rows}
                </text>
              </g>
            );
          })}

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
        {sites.map((site) => {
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
            ? pickText(lang, shortObj.si, shortObj.en)
            : pickText(lang, site.name_si, site.name_en).split('(')[0].trim();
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
