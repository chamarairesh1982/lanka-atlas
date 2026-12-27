import type { AtlasSite, DistrictSummary, Lang, SacredRoute } from './types';
import { SITE_BY_ID } from './data';
import { TIER_META, pickText } from './strings';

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

// Project (lat, lng) cleanly into SVG viewBox 0 0 560 760
const MIN_LNG = 79.45;
const MAX_LNG = 82.05;
const MIN_LAT = 5.80;
const MAX_LAT = 9.95;

function project(lat: number, lng: number): [number, number] {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 480 + 40;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * 680 + 40;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

// Simplified accurate coastline polygon for Sri Lanka (lat, lng)
const LANKA_COAST: [number, number][] = [
  [9.82, 80.22],
  [9.79, 79.96],
  [9.64, 79.88],
  [9.52, 80.08],
  [9.30, 80.02],
  [9.00, 79.90],
  [8.75, 79.92],
  [8.45, 79.88],
  [8.20, 79.74],
  [7.85, 79.78],
  [7.48, 79.80],
  [7.15, 79.83],
  [6.92, 79.85],
  [6.55, 79.96],
  [6.15, 80.09],
  [6.02, 80.22],
  [5.92, 80.58],
  [6.03, 80.82],
  [6.14, 81.15],
  [6.38, 81.53],
  [6.72, 81.82],
  [7.15, 81.86],
  [7.55, 81.78],
  [7.85, 81.56],
  [8.15, 81.46],
  [8.58, 81.24],
  [8.95, 81.02],
  [9.32, 80.82],
  [9.62, 80.42],
  [9.82, 80.22],
];

const COAST_PATH =
  LANKA_COAST.map(([lat, lng], idx) => {
    const [x, y] = project(lat, lng);
    return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
  }).join(' ') + ' Z';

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
    <div className="svg-stage" role="region" aria-label="2D Sri Lanka Dhamma Atlas">
      <svg viewBox="0 0 560 760" className="lanka-svg">
        <defs>
          <radialGradient id="oceanGlow" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="var(--panel-alt)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="var(--deep)" stopOpacity="1" />
          </radialGradient>
        </defs>

        <rect width="560" height="760" fill="url(#oceanGlow)" />

        {/* Subtle graticule lines */}
        {[6, 7, 8, 9].map((lat) => {
          const [, y] = project(lat, 80);
          return (
            <g key={`lat-${lat}`} opacity="0.22">
              <line x1="20" y1={y} x2="540" y2={y} stroke="var(--line)" strokeDasharray="3 6" />
              <text x="14" y={y - 4} fontSize="10" fill="var(--muted)">
                {lat}°N
              </text>
            </g>
          );
        })}
        {[80, 81].map((lng) => {
          const [x] = project(7, lng);
          return (
            <g key={`lng-${lng}`} opacity="0.22">
              <line x1={x} y1="20" x2={x} y2="740" stroke="var(--line)" strokeDasharray="3 6" />
              <text x={x + 4} y="24" fontSize="10" fill="var(--muted)">
                {lng}°E
              </text>
            </g>
          );
        })}

        {/* Sri Lanka Island Silhouette */}
        <path
          d={COAST_PATH}
          fill="var(--panel)"
          stroke="var(--filigree)"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* District density bubbles when toggled */}
        {showDistricts &&
          districts.map((d) => {
            const [cx, cy] = project(d.lat, d.lng);
            const r = Math.max(8, Math.min(26, 6 + Math.sqrt(d.temple_directory_rows) * 0.48));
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
                  fill="var(--gold)"
                  fillOpacity="0.22"
                  stroke="var(--gold)"
                  strokeWidth="1.2"
                />
                <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize="9.5" fill="var(--ink)">
                  {d.temple_directory_rows}
                </text>
              </g>
            );
          })}

        {/* Active route path */}
        {activeRoute && routePath && (
          <g>
            <path
              d={routePath}
              fill="none"
              stroke={activeRoute.color}
              strokeWidth="6"
              strokeOpacity="0.22"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={routePath}
              fill="none"
              stroke={activeRoute.color}
              strokeWidth="2.5"
              strokeDasharray="6 4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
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
                  r="14"
                  fill={tierColor}
                  fillOpacity="0.22"
                  stroke={tierColor}
                  strokeWidth="1.5"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? 7.5 : 5.5}
                fill={tierColor}
                stroke="var(--deep)"
                strokeWidth="1.8"
                strokeDasharray={site.coord_precision === 'approximate_zone' ? '2 2' : undefined}
              />
              {stopIdx >= 0 && (
                <text
                  x={cx}
                  y={cy - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={activeRoute?.color}
                >
                  {stopIdx + 1}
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
