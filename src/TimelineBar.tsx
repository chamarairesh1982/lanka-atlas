import { ChevronLeft, ChevronRight, Crown, Map as MapIcon, X } from 'lucide-react';
import type { HistoricalTimelineData, Lang } from './types';
import { SITE_BY_ID } from './data';
import { UI_STRINGS, pickText } from './strings';

interface TimelineBarProps {
  timeline: HistoricalTimelineData | null;
  reignIndex: number;
  showRegions: boolean;
  lang: Lang;
  onChangeReign: (idx: number) => void;
  onToggleRegions: () => void;
  onSelectSiteId: (siteId: string) => void;
  onClose: () => void;
}

export function TimelineBar({
  timeline,
  reignIndex,
  showRegions,
  lang,
  onChangeReign,
  onToggleRegions,
  onSelectSiteId,
  onClose,
}: TimelineBarProps) {
  const t = UI_STRINGS[lang];
  if (!timeline) {
    return (
      <div className="route-stepper" role="region" aria-label={t.timelineBtn}>
        <span>{t.loadingData}</span>
      </div>
    );
  }

  const reign = timeline.reigns[reignIndex] ?? timeline.reigns[0];
  const capital = SITE_BY_ID.get(reign.capital_id);

  return (
    <div className="route-stepper timeline-stepper" role="region" aria-label={t.timelineBtn}>
      <div className="route-stepper-top">
        <div className="route-stepper-title">
          <Crown size={15} style={{ color: 'var(--accent)' }} />
          <span>{pickText(lang, reign.period_si, reign.period_en)}</span>
          <span className="plate-count">
            {reignIndex + 1}/{timeline.reigns.length}
          </span>
        </div>

        <div className="route-stepper-controls">
          <button
            type="button"
            className={`step-btn${showRegions ? ' is-primary' : ''}`}
            onClick={onToggleRegions}
          >
            <MapIcon size={12} />
            <span>{t.triRegionsBtn}</span>
          </button>
          <button
            type="button"
            className="step-btn"
            onClick={() => onChangeReign(Math.max(0, reignIndex - 1))}
            disabled={reignIndex === 0}
            aria-label={t.prevStop}
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="step-btn"
            onClick={() => onChangeReign(Math.min(timeline.reigns.length - 1, reignIndex + 1))}
            disabled={reignIndex >= timeline.reigns.length - 1}
            aria-label={t.nextStop}
          >
            <ChevronRight size={14} />
          </button>
          <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="route-progress-dots" role="tablist" aria-label="Historical centuries">
        {timeline.reigns.map((r, idx) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={idx === reignIndex}
            aria-label={pickText(lang, r.period_si, r.period_en)}
            className={`route-dot-btn${idx <= reignIndex ? ' is-reached' : ''}`}
            onClick={() => onChangeReign(idx)}
          />
        ))}
      </div>

      <div className="route-stop-headline">{pickText(lang, reign.title_si, reign.title_en)}</div>
      <p className="route-stop-copy">{pickText(lang, reign.summary_si, reign.summary_en)}</p>

      <div className="timeline-footer-row">
        {capital && (
          <button
            type="button"
            className="text-link-btn"
            onClick={() => onSelectSiteId(capital.id)}
          >
            {pickText(lang, 'අගනුවර / කේන්ද්‍රය:', 'Focus centre:')}{' '}
            {pickText(lang, capital.name_si, capital.name_en)}
          </button>
        )}
        {showRegions && (
          <div className="region-legend-inline">
            {timeline.regions.map((reg) => (
              <span key={reg.id} className="region-chip">
                <span className="tier-glyph" style={{ background: reg.color }} />
                {pickText(lang, reg.name_si, reg.name_en)}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
