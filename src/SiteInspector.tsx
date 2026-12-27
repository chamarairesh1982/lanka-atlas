import { useState } from 'react';
import { ArrowUpRight, Check, Link2, Navigation, PenLine, Printer, X } from 'lucide-react';
import type { AtlasSite, Lang } from './types';
import { DISTRICT_BY_ID, buildContributeIssueUrl } from './data';
import { googleMapsDirectionsUrl, osmDirectionsUrl } from './geoUtils';
import {
  CATEGORY_LABELS,
  CONCEPT_LABELS,
  PRECISION_LABELS,
  TIER_META,
  UI_STRINGS,
  pickSiteName,
  pickText,
} from './strings';

interface SiteInspectorProps {
  site: AtlasSite | null;
  lang: Lang;
  onClose: () => void;
}

const BIRTHPLACE_ATLAS_SITE_MAP: Record<string, string> = {
  lk_bambaragala: 'lk_bambaragala',
  lk_rajagala: 'lk_rajagala',
  lk_anuradhapura: 'lk_anuradhapura',
  lk_ruwanwelisaya: 'lk_anuradhapura',
  lk_jetavana: 'lk_anuradhapura',
  lk_tiriyaya: 'lk_tiriyaya',
  lk_sri_pada: 'lk_sri_pada',
  lk_ambagamuwa: 'lk_sri_pada',
  lk_situlpahuwa: 'lk_situlpahuwa_dekundara',
  lk_dimbulagala: 'lk_dimbulagala',
  lk_beligala: 'lk_beligala',
};

export function SiteInspector({ site, lang, onClose }: SiteInspectorProps) {
  const [copied, setCopied] = useState(false);

  if (!site) return null;

  const t = UI_STRINGS[lang];
  const district = DISTRICT_BY_ID.get(site.district_id);
  const primaryMeta = TIER_META[site.primary_tier];

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  return (
    <aside className="monograph-sheet" aria-label={pickSiteName(lang, site)}>
      <div className="monograph-scroll">
        <div className="monograph-top-row">
          <span className="monograph-kicker" style={{ color: primaryMeta.color }}>
            <span
              className={`tier-glyph${site.category === 'inscription' ? ' is-diamond' : ''}`}
              style={{ background: primaryMeta.color }}
            />
            {pickText(
              lang,
              CATEGORY_LABELS[site.category].si,
              CATEGORY_LABELS[site.category].en,
              CATEGORY_LABELS[site.category].ta,
            )}
            {site.solosmasthana && <span className="solos-tag">· {t.solosmasthanaBadge}</span>}
          </span>
          <div className="monograph-top-actions no-print">
            <button
              type="button"
              className="monograph-close"
              onClick={() => window.print()}
              aria-label={t.printSheet}
              title={t.printSheet}
            >
              <Printer size={15} />
            </button>
            <button
              type="button"
              className="monograph-close"
              onClick={handleCopyShare}
              aria-label={copied ? t.copiedLink : t.shareLink}
              title={copied ? t.copiedLink : t.shareLink}
            >
              {copied ? <Check size={15} /> : <Link2 size={15} />}
            </button>
            <button
              type="button"
              className="monograph-close"
              onClick={onClose}
              aria-label={t.closePanel}
              title={t.closePanel}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <h2 className="monograph-title">{pickSiteName(lang, site)}</h2>
        <p className="monograph-alt-name">
          {lang === 'ta'
            ? `${site.name_en} · ${site.name_si}`
            : pickText(lang, site.name_en, site.name_si)}
        </p>
        <p className="monograph-lead">
          {pickText(lang, site.summary_si, site.summary_en, site.summary_ta)}
        </p>

        <div className="monograph-meta-strip">
          <div>
            <span className="meta-item-label">{t.districtLabel}</span>
            <span className="meta-item-value">
              {district
                ? `${pickText(lang, district.name_si, district.name_en)} · ${pickText(
                    lang,
                    district.province_si,
                    district.province_en,
                  )}`
                : site.district_id}
            </span>
          </div>
          <div>
            <span className="meta-item-label">{t.precisionLabel}</span>
            <span className="meta-item-value">
              {pickText(
                lang,
                PRECISION_LABELS[site.coord_precision].si,
                PRECISION_LABELS[site.coord_precision].en,
                PRECISION_LABELS[site.coord_precision].ta,
              )}
            </span>
            <span className="meta-coords">
              {site.lat.toFixed(4)}°N, {site.lng.toFixed(4)}°E
            </span>
          </div>
        </div>

        {site.epigraphy_excerpt && (
          <section className="epigraphy-specimen">
            <div className="specimen-head">
              <span className="specimen-script">
                ◆ {pickText(lang, site.epigraphy_excerpt.script_si, site.epigraphy_excerpt.script_en)}
              </span>
              <span className="specimen-id">{site.epigraphy_excerpt.source_id}</span>
            </div>
            <blockquote className="specimen-phrase">“{site.epigraphy_excerpt.phrase}”</blockquote>
            <p className="specimen-gloss">
              {pickText(lang, site.epigraphy_excerpt.gloss_si, site.epigraphy_excerpt.gloss_en)}
            </p>
          </section>
        )}

        <section>
          <h3 className="ledger-heading">{t.evidenceReceipts}</h3>
          <div className="ledger-list">
            {(() => {
              let refCounter = 0;
              return site.claims.map((claim, idx) => {
                const cMeta = TIER_META[claim.tier];
                return (
                  <article key={idx} className="ledger-entry">
                    <div className="ledger-tier-line" style={{ color: cMeta.color }}>
                      <span
                        className={`tier-glyph${claim.tier === 'epigraphy' ? ' is-diamond' : ''}`}
                        style={{ background: cMeta.color }}
                      />
                      <span>{pickText(lang, cMeta.si, cMeta.en, cMeta.ta)}</span>
                    </div>
                    <p className="ledger-body">{pickText(lang, claim.text_si, claim.text_en)}</p>
                    <div className="footnote-links">
                      {claim.citations.map((cit, cIdx) => {
                        refCounter += 1;
                        return (
                          <a
                            key={cIdx}
                            href={cit.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="footnote-link"
                          >
                            <span>
                              [{refCounter}] {cit.work} · {cit.locator}
                            </span>
                            <ArrowUpRight size={12} />
                          </a>
                        );
                      })}
                    </div>
                  </article>
                );
              });
            })()}
          </div>
        </section>

        {site.ontology_concepts.length > 0 && (
          <section className="monograph-footer-block">
            <h3 className="ledger-heading">{t.dhammaConcepts}</h3>
            <div className="inline-concept-list">
              {site.ontology_concepts.map((cid) => {
                const info = CONCEPT_LABELS[cid];
                const label = info ? `${pickText(lang, info.si, info.en)} (${info.pi})` : cid;
                return (
                  <a
                    key={cid}
                    href={`https://dhamma-atlas-tipitaka.web.app/?node=${encodeURIComponent(cid)}&lang=${lang}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-concept"
                  >
                    <span>{label}</span>
                    <ArrowUpRight size={11} />
                  </a>
                );
              })}
            </div>
          </section>
        )}

        <section className="monograph-footer-block monograph-links-col">
          {site.coord_precision !== 'approximate_zone' && (
            <div className="directions-row">
              <span className="directions-label">
                <Navigation size={12} /> {t.directionsLabel}:
              </span>
              <a
                href={osmDirectionsUrl(site.lat, site.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="footnote-link"
              >
                OpenStreetMap <ArrowUpRight size={11} />
              </a>
              <a
                href={googleMapsDirectionsUrl(site.lat, site.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="footnote-link"
              >
                Google Maps <ArrowUpRight size={11} />
              </a>
            </div>
          )}
          {BIRTHPLACE_ATLAS_SITE_MAP[site.id] && (
            <a
              href={`https://buddha-birthplace-atlas.web.app/?site=${encodeURIComponent(BIRTHPLACE_ATLAS_SITE_MAP[site.id])}&lang=${lang}`}
              target="_blank"
              rel="noopener noreferrer"
              className="related-link-row"
            >
              <span>
                {pickText(
                  lang,
                  'බුදු උපන් බිම සාක්ෂි සිතියමේ විමසුම බලන්න',
                  'Inspect in Buddha Birthplace Evidence Atlas',
                )}
              </span>
              <ArrowUpRight size={14} />
            </a>
          )}
          {site.mahavamsa_id && (
            <a
              href={`https://chamarairesh1982.github.io/mahavamsa-graph/#${encodeURIComponent(site.mahavamsa_id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="related-link-row"
            >
              <span>{t.openMahavamsa}</span>
              <ArrowUpRight size={14} />
            </a>
          )}
          <a
            href={buildContributeIssueUrl(site)}
            target="_blank"
            rel="noopener noreferrer"
            className="contribute-link-row"
          >
            <PenLine size={13} />
            <span>{t.contributeBtn}</span>
            <ArrowUpRight size={13} />
          </a>
        </section>
      </div>
    </aside>
  );
}
