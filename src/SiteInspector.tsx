import { ExternalLink, MapPin, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { AtlasSite, Lang } from './types';
import { DISTRICT_BY_ID } from './data';
import {
  CATEGORY_LABELS,
  CONCEPT_LABELS,
  PRECISION_LABELS,
  TIER_META,
  UI_STRINGS,
  pickText,
} from './strings';

interface SiteInspectorProps {
  site: AtlasSite | null;
  lang: Lang;
  onClose: () => void;
}

export function SiteInspector({ site, lang, onClose }: SiteInspectorProps) {
  const t = UI_STRINGS[lang];

  if (!site) {
    return (
      <aside className="inspector-panel is-empty" aria-label={t.evidenceReceipts}>
        <div className="empty-card">
          <Sparkles size={22} className="empty-icon" />
          <h2>{t.selectPromptTitle}</h2>
          <p>{t.selectPromptBody}</p>
          <div className="tier-legend-list">
            {(Object.keys(TIER_META) as Array<keyof typeof TIER_META>).map((tier) => {
              const meta = TIER_META[tier];
              return (
                <div key={tier} className="tier-legend-item">
                  <span className="tier-dot" style={{ background: meta.color }} />
                  <div>
                    <strong>{pickText(lang, meta.si, meta.en)}</strong>
                    <p>{pickText(lang, meta.desc_si, meta.desc_en)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  const district = DISTRICT_BY_ID.get(site.district_id);
  const primaryMeta = TIER_META[site.primary_tier];

  return (
    <aside className="inspector-panel" aria-label={pickText(lang, site.name_si, site.name_en)}>
      <div className="inspector-header">
        <div className="inspector-badges">
          <span
            className="tier-pill"
            style={{
              borderColor: primaryMeta.color,
              color: primaryMeta.color,
            }}
          >
            {pickText(lang, primaryMeta.si, primaryMeta.en)}
          </span>
          <span className="meta-pill">
            {pickText(lang, CATEGORY_LABELS[site.category].si, CATEGORY_LABELS[site.category].en)}
          </span>
          {site.solosmasthana && <span className="gold-pill">{t.solosmasthanaBadge}</span>}
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label={t.closePanel}
          title={t.closePanel}
        >
          <X size={18} />
        </button>
      </div>

      <h2 className="inspector-title">{pickText(lang, site.name_si, site.name_en)}</h2>
      <p className="inspector-subtitle">{pickText(lang, site.name_en, site.name_si)}</p>
      <p className="inspector-summary">{pickText(lang, site.summary_si, site.summary_en)}</p>

      <dl className="meta-grid">
        <div>
          <dt>{t.districtLabel}</dt>
          <dd>
            <MapPin size={13} />{' '}
            {district
              ? `${pickText(lang, district.name_si, district.name_en)} · ${pickText(
                  lang,
                  district.province_si,
                  district.province_en,
                )}`
              : site.district_id}
          </dd>
        </div>
        <div>
          <dt>{t.precisionLabel}</dt>
          <dd>
            {pickText(
              lang,
              PRECISION_LABELS[site.coord_precision].si,
              PRECISION_LABELS[site.coord_precision].en,
            )}{' '}
            <span className="coords-code">
              ({site.lat.toFixed(4)}°N, {site.lng.toFixed(4)}°E)
            </span>
          </dd>
        </div>
      </dl>

      <section className="dossier-section">
        <h3>
          <ShieldCheck size={15} /> {t.evidenceReceipts}
        </h3>
        <div className="claims-stack">
          {site.claims.map((claim, idx) => {
            const cMeta = TIER_META[claim.tier];
            return (
              <article key={idx} className="claim-card">
                <div className="claim-tier-row">
                  <span className="tier-dot" style={{ background: cMeta.color }} />
                  <span className="claim-tier-label" style={{ color: cMeta.color }}>
                    {pickText(lang, cMeta.si, cMeta.en)}
                  </span>
                </div>
                <p className="claim-text">{pickText(lang, claim.text_si, claim.text_en)}</p>
                <div className="citation-list">
                  {claim.citations.map((cit, cIdx) => (
                    <a
                      key={cIdx}
                      href={cit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="citation-chip"
                    >
                      <span>
                        {cit.work} · {cit.locator}
                      </span>
                      <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {site.ontology_concepts.length > 0 && (
        <section className="dossier-section">
          <h3>{t.dhammaConcepts}</h3>
          <div className="concept-pills">
            {site.ontology_concepts.map((cid) => {
              const info = CONCEPT_LABELS[cid];
              const label = info
                ? `${pickText(lang, info.si, info.en)} (${info.pi})`
                : cid;
              return (
                <a
                  key={cid}
                  href={`https://dhamma-atlas-tipitaka.web.app/?node=${encodeURIComponent(cid)}&lang=${lang}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="concept-pill"
                >
                  <span>{label}</span>
                  <ExternalLink size={11} />
                </a>
              );
            })}
          </div>
        </section>
      )}

      {site.mahavamsa_id && (
        <section className="dossier-section">
          <h3>{t.crossLinks}</h3>
          <a
            href={`https://chamarairesh1982.github.io/mahavamsa-graph/#${encodeURIComponent(site.mahavamsa_id)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="crosslink-btn"
          >
            <span>{t.openMahavamsa}</span>
            <ExternalLink size={14} />
          </a>
        </section>
      )}
    </aside>
  );
}
