import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play, X } from 'lucide-react';
import type { Lang, SacredRoute } from './types';
import { UI_STRINGS, pickText } from './strings';

interface RouteBarProps {
  route: SacredRoute;
  stopIndex: number;
  isPlaying: boolean;
  lang: Lang;
  onPrev: () => void;
  onNext: () => void;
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
  onTogglePlay,
  onClose,
}: RouteBarProps) {
  const t = UI_STRINGS[lang];
  const stop = route.stops[stopIndex];
  if (!stop) return null;

  return (
    <div className="route-player" role="region" aria-label={pickText(lang, route.name_si, route.name_en)}>
      <div className="route-player-head">
        <div className="route-player-title">
          <span className="route-swatch" style={{ background: route.color }} />
          <strong>{pickText(lang, route.name_si, route.name_en)}</strong>
          <span className="route-counter">{t.stopOf(stopIndex + 1, route.stops.length)}</span>
        </div>
        <div className="route-controls">
          <button
            type="button"
            className="ctrl-btn"
            onClick={onPrev}
            disabled={stopIndex === 0}
            aria-label={t.prevStop}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="ctrl-btn is-primary"
            onClick={onTogglePlay}
            aria-label={isPlaying ? t.pauseRoute : t.playRoute}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
            <span>{isPlaying ? t.pauseRoute : t.playRoute}</span>
          </button>
          <button
            type="button"
            className="ctrl-btn"
            onClick={onNext}
            disabled={stopIndex >= route.stops.length - 1}
            aria-label={t.nextStop}
          >
            <ChevronRight size={16} />
          </button>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.clearRoute}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="route-stop-body">
        <div className="route-stop-step">{pickText(lang, stop.step_si, stop.step_en)}</div>
        <p className="route-stop-note">{pickText(lang, stop.note_si, stop.note_en)}</p>
        <a
          href={stop.citation.url}
          target="_blank"
          rel="noopener noreferrer"
          className="citation-chip"
        >
          <span>
            {stop.citation.work} · {stop.citation.locator}
          </span>
          <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}
