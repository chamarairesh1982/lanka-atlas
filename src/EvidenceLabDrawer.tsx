import { ArrowUpRight, MapPin, X } from 'lucide-react';
import type { EvidenceLabData, Lang } from './types';
import { UI_STRINGS, pickText } from './strings';

interface EvidenceLabDrawerProps {
  lab: EvidenceLabData | null;
  lang: Lang;
  onLocateSite: (siteId: string) => void;
  onClose: () => void;
}

export function EvidenceLabDrawer({
  lab,
  lang,
  onLocateSite,
  onClose,
}: EvidenceLabDrawerProps) {
  const t = UI_STRINGS[lang];

  if (!lab) {
    return (
      <aside className="monograph-sheet is-wide" aria-label={t.labTitle}>
        <div className="monograph-scroll">
          <div className="monograph-top-row">
            <span className="monograph-kicker">{t.labBtn}</span>
            <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
              <X size={17} />
            </button>
          </div>
          <p className="monograph-lead">{t.loadingData}</p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="monograph-sheet is-wide" aria-label={t.labTitle}>
      <div className="monograph-scroll">
        <div className="monograph-top-row">
          <span className="monograph-kicker" style={{ color: 'var(--tier-epigraphy)' }}>
            <span className="tier-glyph is-diamond" style={{ background: 'var(--tier-epigraphy)' }} />
            {t.labBtn} · {lab.audits.length}
          </span>
          <button
            type="button"
            className="monograph-close"
            onClick={onClose}
            aria-label={t.closePanel}
          >
            <X size={17} />
          </button>
        </div>

        <h2 className="monograph-title">{t.labTitle}</h2>
        <p className="monograph-lead">{pickText(lang, lab.intro_si, lab.intro_en)}</p>

        <div className="lab-stack">
          {lab.audits.map((audit, idx) => (
            <article key={audit.id} className="lab-audit-entry">
              <div className="lab-audit-head">
                <span className="lab-index">{String(idx + 1).padStart(2, '0')}</span>
                <h3>{pickText(lang, audit.title_si, audit.title_en)}</h3>
              </div>

              <div className="lab-grid">
                <div className="lab-block">
                  <span className="lab-label">{t.labProposal}</span>
                  <p>{pickText(lang, audit.proposal_si, audit.proposal_en)}</p>
                </div>
                <div className="lab-block">
                  <span className="lab-label" style={{ color: 'var(--tier-epigraphy)' }}>
                    ◆ {t.labEpigraphy}
                  </span>
                  <p>{pickText(lang, audit.epigraphy_si, audit.epigraphy_en)}</p>
                </div>
                <div className="lab-block">
                  <span className="lab-label" style={{ color: 'var(--tier-chronicle)' }}>
                    ● {t.labChronicle}
                  </span>
                  <p>{pickText(lang, audit.chronicle_si, audit.chronicle_en)}</p>
                </div>
                <div className="lab-block is-criteria">
                  <span className="lab-label">{t.labConfirm}</span>
                  <p>{pickText(lang, audit.confirm_criteria_si, audit.confirm_criteria_en)}</p>
                </div>
              </div>

              <div className="lab-audit-footer">
                <div className="footnote-links">
                  {audit.citations.map((cit, cIdx) => (
                    <a
                      key={cIdx}
                      href={cit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="footnote-link"
                    >
                      <span>
                        [{cIdx + 1}] {cit.work} · {cit.locator}
                      </span>
                      <ArrowUpRight size={12} />
                    </a>
                  ))}
                </div>
                <button
                  type="button"
                  className="text-link-btn lab-locate-btn"
                  onClick={() => onLocateSite(audit.linked_site_id)}
                >
                  <MapPin size={12} /> {t.labLocateSite}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </aside>
  );
}
