import { useMemo, useState } from 'react';
import { GitCompareArrows, MapPin, X } from 'lucide-react';
import type { AtlasSite, Lang } from './types';
import { ATLAS_ROUTES, ATLAS_SITES, DISTRICT_BY_ID, SITE_BY_ID } from './data';
import { haversineKm } from './geoUtils';
import {
  CATEGORY_LABELS,
  ERA_LABELS,
  PRECISION_LABELS,
  TIER_META,
  UI_STRINGS,
  pickSiteName,
  pickText,
} from './strings';

interface CompareModalProps {
  initialSiteId: string;
  lang: Lang;
  onSelectSite: (site: AtlasSite) => void;
  onClose: () => void;
}

export function CompareModal({ initialSiteId, lang, onSelectSite, onClose }: CompareModalProps) {
  const t = UI_STRINGS[lang];
  const [leftId, setLeftId] = useState(initialSiteId);
  const [rightId, setRightId] = useState(() => {
    const first = SITE_BY_ID.get(initialSiteId);
    if (!first) return ATLAS_SITES[1]?.id ?? ATLAS_SITES[0].id;
    const nearest = ATLAS_SITES.filter((s) => s.id !== first.id)
      .map((s) => ({ s, d: haversineKm(first.lat, first.lng, s.lat, s.lng) }))
      .sort((a, b) => a.d - b.d)[0];
    return nearest?.s.id ?? ATLAS_SITES[0].id;
  });

  const left = SITE_BY_ID.get(leftId) ?? ATLAS_SITES[0];
  const right = SITE_BY_ID.get(rightId) ?? ATLAS_SITES[1];

  const distKm = useMemo(
    () => haversineKm(left.lat, left.lng, right.lat, right.lng),
    [left, right],
  );

  const sharedRoutes = useMemo(
    () =>
      ATLAS_ROUTES.filter(
        (r) =>
          r.stops.some((st) => st.site_id === left.id) &&
          r.stops.some((st) => st.site_id === right.id),
      ),
    [left, right],
  );

  const renderCol = (site: AtlasSite, onChange: (id: string) => void) => {
    const dist = DISTRICT_BY_ID.get(site.district_id);
    const meta = TIER_META[site.primary_tier];
    return (
      <div className="compare-col">
        <select
          className="full-select"
          value={site.id}
          onChange={(e) => onChange(e.target.value)}
          aria-label={pickSiteName(lang, site)}
        >
          {ATLAS_SITES.map((s) => (
            <option key={s.id} value={s.id}>
              {pickSiteName(lang, s)}
            </option>
          ))}
        </select>

        <h3 className="compare-site-title">{pickSiteName(lang, site)}</h3>
        <p className="compare-summary">
          {pickText(lang, site.summary_si, site.summary_en, site.summary_ta)}
        </p>

        <dl className="compare-dl">
          <div>
            <dt>{t.districtLabel}</dt>
            <dd>{dist ? pickText(lang, dist.name_si, dist.name_en) : site.district_id}</dd>
          </div>
          <div>
            <dt>{t.tiersTitle}</dt>
            <dd style={{ color: meta.color, fontWeight: 600 }}>
              {pickText(lang, meta.si, meta.en, meta.ta)} ({site.claims.length})
            </dd>
          </div>
          <div>
            <dt>{pickText(lang, 'ප්‍රවර්ගය', 'Category', 'வகை')}</dt>
            <dd>
              {pickText(
                lang,
                CATEGORY_LABELS[site.category].si,
                CATEGORY_LABELS[site.category].en,
                CATEGORY_LABELS[site.category].ta,
              )}
            </dd>
          </div>
          <div>
            <dt>{t.erasTitle}</dt>
            <dd>
              {site.eras
                .map((e) => pickText(lang, ERA_LABELS[e].si, ERA_LABELS[e].en, ERA_LABELS[e].ta))
                .join(' · ')}
            </dd>
          </div>
          <div>
            <dt>{t.precisionLabel}</dt>
            <dd>
              {pickText(
                lang,
                PRECISION_LABELS[site.coord_precision].si,
                PRECISION_LABELS[site.coord_precision].en,
                PRECISION_LABELS[site.coord_precision].ta,
              )}
            </dd>
          </div>
          <div>
            <dt>{pickText(lang, 'ශිලා ලේඛන', 'Epigraphy', 'கல்வெட்டு')}</dt>
            <dd>
              {site.epigraphy_excerpt
                ? pickText(lang, site.epigraphy_excerpt.script_si, site.epigraphy_excerpt.script_en)
                : '—'}
            </dd>
          </div>
        </dl>

        <button
          type="button"
          className="text-link-btn lab-locate-btn"
          onClick={() => {
            onSelectSite(site);
            onClose();
          }}
        >
          <MapPin size={12} />
          <span>{t.labLocateSite}</span>
        </button>
      </div>
    );
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.compareTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card is-wide-modal">
        <div className="modal-head">
          <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <GitCompareArrows size={17} />
            <span>{t.compareTitle}</span>
          </h2>
          <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
            <X size={18} />
          </button>
        </div>

        <div className="compare-banner">
          <span>
            {pickText(lang, 'සෘජු භූගෝලීය දුර:', 'Great-circle distance:', 'நேரடி தூரம்:')}{' '}
            <strong>{distKm < 10 ? distKm.toFixed(1) : Math.round(distKm)} km</strong>
          </span>
          {sharedRoutes.length > 0 && (
            <span>
              {pickText(lang, 'පොදු මාර්ග:', 'Shared routes:', 'பொது வழிகள்:')}{' '}
              <strong>
                {sharedRoutes.map((r) => pickText(lang, r.name_si, r.name_en, r.name_ta)).join(' · ')}
              </strong>
            </span>
          )}
        </div>

        <div className="compare-grid">
          {renderCol(left, setLeftId)}
          {renderCol(right, setRightId)}
        </div>
      </div>
    </div>
  );
}
