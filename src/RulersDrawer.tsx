import { useMemo, useState } from 'react';
import { BookOpen, Crown, MapPin, X } from 'lucide-react';
import type { Lang, RulersIndexData } from './types';
import { SITE_BY_ID } from './data';
import { UI_STRINGS, pickSiteName, pickText } from './strings';

interface RulersDrawerProps {
  data: RulersIndexData | null;
  activeEntryId: string | null;
  lang: Lang;
  onSelectEntry: (entryId: string | null) => void;
  onLocateSite: (siteId: string) => void;
  onClose: () => void;
}

export function RulersDrawer({
  data,
  activeEntryId,
  lang,
  onSelectEntry,
  onLocateSite,
  onClose,
}: RulersDrawerProps) {
  const t = UI_STRINGS[lang];
  const [tab, setTab] = useState<'all' | 'ruler' | 'corpus'>('all');

  const entries = useMemo(() => {
    if (!data) return [];
    return tab === 'all' ? data.entries : data.entries.filter((e) => e.kind === tab);
  }, [data, tab]);

  return (
    <aside className="monograph-sheet is-wide" aria-label={t.rulersTitle}>
      <div className="monograph-scroll">
        <div className="monograph-top-row">
          <span className="monograph-kicker" style={{ color: 'var(--accent)' }}>
            <Crown size={13} />
            <span>{t.rulersBtn}</span>
          </span>
          <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
            <X size={17} />
          </button>
        </div>

        <h2 className="monograph-title">{t.rulersTitle}</h2>
        <p className="monograph-lead">{t.rulersLead}</p>

        <div className="script-chip-row" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`filter-opt${tab === 'all' ? ' is-active' : ''}`}
            onClick={() => setTab('all')}
          >
            {t.allTiers}
          </button>
          <button
            type="button"
            className={`filter-opt${tab === 'ruler' ? ' is-active' : ''}`}
            onClick={() => setTab('ruler')}
          >
            <Crown size={12} /> {pickText(lang, 'රජවරු', 'Rulers', 'மன்னர்கள்')}
          </button>
          <button
            type="button"
            className={`filter-opt${tab === 'corpus' ? ' is-active' : ''}`}
            onClick={() => setTab('corpus')}
          >
            <BookOpen size={12} /> {pickText(lang, 'මූලාශ්‍ර සංග්‍රහ', 'Primary Corpora', 'முதன்மை நூல்கள்')}
          </button>
          {activeEntryId && (
            <button
              type="button"
              className="text-link-btn"
              onClick={() => onSelectEntry(null)}
            >
              {t.resetFilters}
            </button>
          )}
        </div>

        {!data ? (
          <p className="monograph-lead">{t.loadingData}</p>
        ) : (
          <div className="lab-stack">
            {entries.map((entry) => {
              const isActive = activeEntryId === entry.id;
              return (
                <article
                  key={entry.id}
                  className={`epigraphy-archive-card${isActive ? ' is-highlighted-card' : ''}`}
                >
                  <div className="specimen-head">
                    <span className="specimen-script">
                      {entry.kind === 'ruler' ? '♛ ' : '§ '}
                      {pickText(lang, entry.period_si, entry.period_en, entry.period_ta)}
                    </span>
                    <button
                      type="button"
                      className={`step-btn${isActive ? ' is-primary' : ''}`}
                      onClick={() => onSelectEntry(isActive ? null : entry.id)}
                    >
                      {isActive
                        ? pickText(lang, 'සිතියමේ සක්‍රියයි', 'Highlighted', 'காட்டப்படுகிறது')
                        : pickText(
                            lang,
                            `සිතියමේ පෙන්වන්න (${entry.site_ids.length})`,
                            `Highlight ${entry.site_ids.length} sites`,
                            `${entry.site_ids.length} இடங்களைக் காட்டு`,
                          )}
                    </button>
                  </div>
                  <h3 className="epigraphy-card-title">
                    {pickText(lang, entry.name_si, entry.name_en, entry.name_ta)}
                  </h3>
                  <p className="specimen-gloss">
                    {pickText(lang, entry.summary_si, entry.summary_en, entry.summary_ta)}
                  </p>
                  <div className="ruler-site-pills">
                    {entry.site_ids.map((sid) => {
                      const s = SITE_BY_ID.get(sid);
                      if (!s) return null;
                      return (
                        <button
                          key={sid}
                          type="button"
                          className="inline-concept ruler-site-pill"
                          onClick={() => onLocateSite(sid)}
                        >
                          <MapPin size={10} />
                          <span>{pickSiteName(lang, s).split('(')[0].trim()}</span>
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
