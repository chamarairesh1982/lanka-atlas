import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Link2,
  Pause,
  Play,
  Printer,
  X,
} from 'lucide-react';
import type { Lang, SacredRoute } from './types';
import { UI_STRINGS, pickText } from './strings';

interface RouteBarProps {
  route: SacredRoute;
  stopIndex: number;
  isPlaying: boolean;
  lang: Lang;
  onPrev: () => void;
  onNext: () => void;
  onJump: (index: number) => void;
  onTogglePlay: () => void;
  onClose: () => void;
}

export function RouteBar({
  route,
  stopIndex,
  isPlaying,
  lang,
  onPrev,
  onNext,
  onJump,
  onTogglePlay,
  onClose,
}: RouteBarProps) {
  const [copied, setCopied] = useState(false);
  const t = UI_STRINGS[lang];
  const stop = route.stops[stopIndex];
  if (!stop) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="route-stepper"
      role="region"
      aria-label={pickText(lang, route.name_si, route.name_en, route.name_ta)}
    >
      <div className="route-stepper-top">
        <div className="route-stepper-title">
          <span className="route-swatch" style={{ background: route.color }} />
          <span>{pickText(lang, route.name_si, route.name_en, route.name_ta)}</span>
          <span className="plate-count">{t.stopOf(stopIndex + 1, route.stops.length)}</span>
        </div>
        <div className="route-stepper-controls">
          <button
            type="button"
            className="step-btn"
            onClick={onPrev}
            disabled={stopIndex === 0}
            aria-label={t.prevStop}
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="step-btn is-primary"
            onClick={onTogglePlay}
            aria-label={isPlaying ? t.pauseRoute : t.playRoute}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>{isPlaying ? t.pauseRoute : t.playRoute}</span>
          </button>
          <button
            type="button"
            className="step-btn"
            onClick={onNext}
            disabled={stopIndex >= route.stops.length - 1}
            aria-label={t.nextStop}
          >
            <ChevronRight size={14} />
          </button>
          <button
            type="button"
            className="monograph-close"
            onClick={() => window.print()}
            aria-label={t.printSheet}
            title={t.printSheet}
          >
            <Printer size={14} />
          </button>
          <button
            type="button"
            className="monograph-close"
            onClick={handleCopy}
            aria-label={copied ? t.copiedLink : t.shareLink}
            title={copied ? t.copiedLink : t.shareLink}
          >
            {copied ? <Check size={14} /> : <Link2 size={14} />}
          </button>
          <button
            type="button"
            className="monograph-close"
            onClick={onClose}
            aria-label={t.clearRoute}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="route-progress-dots" role="tablist" aria-label="Journey stops">
        {route.stops.map((st, idx) => (
          <button
            key={st.site_id + idx}
            type="button"
            role="tab"
            aria-selected={idx === stopIndex}
            aria-label={pickText(lang, st.step_si, st.step_en)}
            className={`route-dot-btn${idx <= stopIndex ? ' is-reached' : ''}`}
            onClick={() => onJump(idx)}
          />
        ))}
      </div>

      <div className="route-stop-headline">{pickText(lang, stop.step_si, stop.step_en)}</div>
      <p className="route-stop-copy">{pickText(lang, stop.note_si, stop.note_en)}</p>
      <a
        href={stop.citation.url}
        target="_blank"
        rel="noopener noreferrer"
        className="footnote-link"
      >
        <span>
          {stop.citation.work} · {stop.citation.locator}
        </span>
        <ArrowUpRight size={12} />
      </a>
    </div>
  );
}
