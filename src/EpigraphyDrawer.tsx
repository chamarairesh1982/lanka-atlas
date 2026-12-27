import { useMemo, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import type { AtlasSite, Lang } from './types';
import { UI_STRINGS, pickSiteName, pickText } from './strings';

interface EpigraphyDrawerProps {
  sites: AtlasSite[];
  lang: Lang;
  onLocateSite: (siteId: string) => void;
  onClose: () => void;
}

type ScriptFamily = 'all' | 'brahmi' | 'sanskrit' | 'tamil' | 'sinhala';

function classifyScript(scriptEn: string): Exclude<ScriptFamily, 'all'> {
  const s = scriptEn.toLowerCase();
  if (s.includes('tamil')) return 'tamil';
  if (s.includes('sanskrit') || s.includes('grantha')) return 'sanskrit';
  if (s.includes('brāhmī') || s.includes('brahmi')) return 'brahmi';
  return 'sinhala';
}

const SCRIPT_TABS: Array<{ id: ScriptFamily; si: string; ta: string; en: string }> = [
  { id: 'all', si: 'සියල්ල', ta: 'அனைத்தும்', en: 'All' },
  { id: 'brahmi', si: 'බ්‍රාහ්මී', ta: 'பிராமி', en: 'Brāhmī' },
  { id: 'tamil', si: 'දෙමළ', ta: 'தமிழ்', en: 'Tamil' },
  { id: 'sanskrit', si: 'සංස්කෘත', ta: 'சமஸ்கிருதம்', en: 'Sanskrit' },
  { id: 'sinhala', si: 'සිංහල / සන්නස්', ta: 'சிங்களம் / சுவடி', en: 'Sinhala / Charter' },
];

export function EpigraphyDrawer({ sites, lang, onLocateSite, onClose }: EpigraphyDrawerProps) {
  const t = UI_STRINGS[lang];
  const [family, setFamily] = useState<ScriptFamily>('all');
  const [q, setQ] = useState('');

  const specimens = useMemo(
    () =>
      sites
        .filter((s): s is AtlasSite & { epigraphy_excerpt: NonNullable<AtlasSite['epigraphy_excerpt']> } =>
          Boolean(s.epigraphy_excerpt),
        )
        .map((site) => ({
          site,
          family: classifyScript(site.epigraphy_excerpt.script_en),
        })),
    [sites],
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return specimens.filter(({ site, family: fam }) => {
      if (family !== 'all' && fam !== family) return false;
      if (!query) return true;
      const ex = site.epigraphy_excerpt;
      return [
        site.name_si,
        site.name_en,
        site.name_ta ?? '',
        ex.script_si,
        ex.script_en,
        ex.phrase,
        ex.gloss_si,
        ex.gloss_en,
        ex.source_id,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [specimens, family, q]);

  return (
    <aside className="monograph-sheet is-wide" aria-label={t.epigraphyTitle}>
      <div className="monograph-scroll">
        <div className="monograph-top-row">
          <span className="monograph-kicker" style={{ color: 'var(--tier-epigraphy)' }}>
            <span className="tier-glyph is-diamond" style={{ background: 'var(--tier-epigraphy)' }} />
            {t.epigraphyBtn} · {filtered.length}/{specimens.length}
          </span>
          <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
            <X size={17} />
          </button>
        </div>

        <h2 className="monograph-title">{t.epigraphyTitle}</h2>
        <p className="monograph-lead">{t.epigraphyLead}</p>

        <div className="aranya-controls" style={{ marginBottom: 14 }}>
          <div className="aranya-search">
            <Search size={13} className="search-icon" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.epigraphySearch}
              aria-label={t.epigraphySearch}
            />
          </div>
          <div className="script-chip-row">
            {SCRIPT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`filter-opt${family === tab.id ? ' is-active' : ''}`}
                onClick={() => setFamily(tab.id)}
              >
                {pickText(lang, tab.si, tab.en, tab.ta)}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-stack">
          {filtered.map(({ site }) => {
            const ex = site.epigraphy_excerpt;
            return (
              <article key={site.id} className="epigraphy-archive-card">
                <div className="specimen-head">
                  <span className="specimen-script">
                    ◆ {pickText(lang, ex.script_si, ex.script_en)}
                  </span>
                  <span className="specimen-id">{ex.source_id}</span>
                </div>
                <h3 className="epigraphy-card-title">{pickSiteName(lang, site)}</h3>
                <blockquote className="specimen-phrase">“{ex.phrase}”</blockquote>
                <p className="specimen-gloss">{pickText(lang, ex.gloss_si, ex.gloss_en)}</p>
                <div className="epigraphy-card-footer">
                  <button
                    type="button"
                    className="text-link-btn lab-locate-btn"
                    onClick={() => onLocateSite(site.id)}
                  >
                    <MapPin size={12} />
                    <span>{t.labLocateSite}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
