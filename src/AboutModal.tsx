import { ShieldCheck, X } from 'lucide-react';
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
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={t.aboutTitle}>
      <div className="modal-card">
        <div className="modal-head">
          <h2>{t.aboutTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.closePanel}>
            <X size={18} />
          </button>
        </div>

        <p className="modal-lead">
          {pickText(
            lang,
            'ලංකා ධම්ම සිතියම DhammaAtlas පද්ධතියේ මූලාශ්‍ර-ප්‍රමුඛ භූගෝලීය අංගයයි. සෑම ස්ථාන සඳහනකටම සෘජු මූලාශ්‍රයක් ඇති අතර අභිලේඛන, වංසකථා, චාරිත්‍ර සහ ජනප්‍රවාද කිසිවිටෙක එකට මිශ්‍ර නොකරයි.',
            'Lanka Dhamma Atlas is the spatial and historical geography explorer of the DhammaAtlas ecosystem. Every claim carries a direct primary receipt, strictly separating epigraphy, classical chronicles, living rituals, and local folklore.',
          )}
        </p>

        <div className="audit-grid">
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

        <h3>{t.tiersTitle}</h3>
        <div className="tier-legend-list">
          {(Object.keys(TIER_META) as Array<keyof typeof TIER_META>).map((tier) => {
            const meta = TIER_META[tier];
            return (
              <div key={tier} className="tier-legend-item">
                <span className="tier-dot" style={{ background: meta.color }} />
                <div>
                  <strong>
                    {pickText(lang, meta.si, meta.en)} ({c.claims_by_tier[tier]})
                  </strong>
                  <p>{pickText(lang, meta.desc_si, meta.desc_en)}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="sha-box">
          <div className="sha-title">
            <ShieldCheck size={15} /> {t.verifiedBadge}
          </div>
          {Object.entries(manifest.files).map(([file, hash]) => (
            <div key={file} className="sha-row">
              <code>{file}</code>
              <code>{hash.slice(0, 16)}…</code>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
