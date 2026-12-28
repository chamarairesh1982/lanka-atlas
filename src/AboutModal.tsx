import { ArrowUpRight, Download, X } from 'lucide-react';
import type { AtlasManifest, Lang } from './types';
import { TIER_META, UI_STRINGS, pickText } from './strings';

interface AboutModalProps {
  manifest: AtlasManifest;
  lang: Lang;
  onClose: () => void;
}

export function AboutModal({ manifest, lang, onClose }: AboutModalProps) {
  const t = UI_STRINGS[lang];
  const c = manifest.counts;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.aboutTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-head">
          <h2>{t.aboutTitle}</h2>
          <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
            <X size={18} />
          </button>
        </div>

        <p className="modal-lead">
          {pickText(
            lang,
            'ලංකා සිතියම ශ්‍රී ලංකාවේ ඓතිහාසික, පුරාවිද්‍යාත්මක සහ සංස්කෘතික ස්ථාන සඳහා වූ මූලාශ්‍ර-ප්‍රමුඛ භූගෝලීය සිතියමයි. සෑම ස්ථාන සඳහනකටම සෘජු මූලාශ්‍රයක් ඇති අතර අභිලේඛන, වංසකථා, චාරිත්‍ර සහ ජනප්‍රවාද කිසිවිටෙක එකට මිශ්‍ර නොකරයි.',
            'Lanka Atlas is a standalone, citation-first historical geography and heritage atlas of Sri Lanka. Every claim carries a direct primary receipt, strictly separating epigraphy, classical chronicles, living rituals, and local folklore.',
            'இலங்கை வரைபடம் என்பது இலங்கையின் வரலாற்று, தொல்லியல் மற்றும் பண்பாட்டுத் தலங்களுக்கான முதன்மைச் சான்று-அடிப்படையிலான வரைபடமாகும். கல்வெட்டுகள், வரலாற்று நூல்கள், வாழும் மரபுகள் மற்றும் நாட்டார் கதைகள் தனித்தனியாகப் பிரிக்கப்பட்டுள்ளன.',
          )}
        </p>

        <div className="audit-strip">
          <div className="audit-cell">
            <strong>{c.sites}</strong>
            <span>{pickText(lang, 'සත්‍යාපිත ස්ථාන', 'Verified Sites')}</span>
          </div>
          <div className="audit-cell">
            <strong>{c.evidence_claims}</strong>
            <span>{pickText(lang, 'සාක්ෂි සටහන්', 'Cited Claims')}</span>
          </div>
          <div className="audit-cell">
            <strong>{c.primary_citations}</strong>
            <span>{pickText(lang, 'මූලාශ්‍ර යොමු', 'Primary Receipts')}</span>
          </div>
          <div className="audit-cell">
            <strong>{c.routes}</strong>
            <span>{pickText(lang, 'ගමන් මාර්ග', 'Sacred Routes')}</span>
          </div>
          <div className="audit-cell">
            <strong>{c.mahavamsa_linked_sites}</strong>
            <span>{pickText(lang, 'මහාවංස සබැඳි', 'Mahāvaṃsa Links')}</span>
          </div>
          <div className="audit-cell">
            <strong>{c.districts}</strong>
            <span>{pickText(lang, 'දිස්ත්‍රික්ක', 'Districts')}</span>
          </div>
        </div>

        <h3 className="ledger-heading">{t.tiersTitle}</h3>
        <div>
          {(Object.keys(TIER_META) as Array<keyof typeof TIER_META>).map((tier) => {
            const meta = TIER_META[tier];
            return (
              <div key={tier} className="tier-legend-row">
                <span
                  className={`tier-glyph${tier === 'epigraphy' ? ' is-diamond' : ''}`}
                  style={{ background: meta.color, marginTop: 6 }}
                />
                <div>
                  <strong>
                    {pickText(lang, meta.si, meta.en, meta.ta)} ({c.claims_by_tier[tier]})
                  </strong>
                  <p>{pickText(lang, meta.desc_si, meta.desc_en)}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="open-data-box">
          <h3 className="ledger-heading">{t.openDataTitle}</h3>
          <p className="open-data-desc">{t.openDataDesc}</p>
          <div className="open-data-links">
            <a href="./downloads/lanka-atlas-sites.geojson" download className="download-pill">
              <Download size={12} /> GeoJSON (100 sites)
            </a>
            <a href="./downloads/lanka-atlas-sites.csv" download className="download-pill">
              <Download size={12} /> CSV (UTF-8)
            </a>
            <a href="./downloads/lanka-atlas-bibliography.bib" download className="download-pill">
              <Download size={12} /> BibTeX (.bib)
            </a>
            <a href="./downloads/lanka-atlas-manifest.json" download className="download-pill">
              <Download size={12} /> SHA-256 Manifest
            </a>
            <a
              href="https://lanka-atlas-mcp.chamara-iresh.workers.dev/health"
              target="_blank"
              rel="noopener noreferrer"
              className="download-pill"
            >
              <ArrowUpRight size={12} /> Live MCP API
            </a>
          </div>
        </div>

        <div className="sha-box">
          <h3 className="ledger-heading">
            {pickText(lang, 'සහෝදර සිතියම', 'Sister Evidence Atlas')}
          </h3>
          <a
            href={`https://buddha-birthplace-atlas.web.app/?lang=${lang}`}
            target="_blank"
            rel="noopener noreferrer"
            className="related-link-row"
          >
            <span>
              {pickText(
                lang,
                'බුදු උපන් බිම සාක්ෂි සිතියම (ලුම්බිණි, කිඹුල්වත්, අශෝක ලිපි හා ලංකා විමසුම්)',
                'Buddha Birthplace Evidence Atlas (Lumbinī, Kapilavastu, Aśokan Edicts & Lanka Audits)',
              )}
            </span>
            <ArrowUpRight size={14} />
          </a>
        </div>

        <div className="sha-box">
          <h3 className="ledger-heading">{t.verifiedBadge}</h3>
          {Object.entries(manifest.files).map(([file, hash]) => (
            <div key={file} className="sha-row">
              <span>{file}</span>
              <span>{hash.slice(0, 16)}…</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
