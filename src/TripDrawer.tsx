import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Link2,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import type { AtlasSite, Lang } from './types';
import { SITE_BY_ID } from './data';
import { haversineKm } from './geoUtils';
import { buildGpx, buildKml, triggerFileDownload } from './tripExport';
import { UI_STRINGS, pickSiteName, pickText } from './strings';

interface TripDrawerProps {
  tripIds: string[];
  lang: Lang;
  onSelectSite: (site: AtlasSite) => void;
  onMoveSite: (index: number, delta: -1 | 1) => void;
  onRemoveSite: (siteId: string) => void;
  onClearTrip: () => void;
  onClose: () => void;
}

export function TripDrawer({
  tripIds,
  lang,
  onSelectSite,
  onMoveSite,
  onRemoveSite,
  onClearTrip,
  onClose,
}: TripDrawerProps) {
  const t = UI_STRINGS[lang];
  const [copied, setCopied] = useState(false);

  const sites = useMemo(
    () => tripIds.map((id) => SITE_BY_ID.get(id)).filter((s): s is AtlasSite => Boolean(s)),
    [tripIds],
  );

  const legDistances = useMemo(() => {
    const legs: number[] = [];
    for (let i = 1; i < sites.length; i++) {
      legs.push(haversineKm(sites[i - 1].lat, sites[i - 1].lng, sites[i].lat, sites[i].lng));
    }
    return legs;
  }, [sites]);

  const totalKm = useMemo(() => legDistances.reduce((a, b) => a + b, 0), [legDistances]);

  const handleCopyTripLink = async () => {
    const url = `https://lanka-atlas.web.app/?trip=${encodeURIComponent(tripIds.join(','))}${
      lang !== 'si' ? `&lang=${lang}` : ''
    }`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="district-drawer" role="region" aria-label={t.tripTitle}>
      <div className="drawer-header">
        <h2>
          {t.tripTitle} ({sites.length})
        </h2>
        <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
          <X size={16} />
        </button>
      </div>

      <div className="reconciliation-box">
        {sites.length === 0 ? (
          <p className="recon-note" style={{ marginTop: 0 }}>
            {t.tripEmptyNote}
          </p>
        ) : (
          <>
            <div className="aranya-meta-strip">
              <span className="aranya-scope-badge">
                {sites.length} {pickText(lang, 'ස්ථාන', 'stops', 'இடங்கள்')} ·{' '}
                {Math.round(totalKm)} km
              </span>
              <button type="button" className="text-link-btn" onClick={onClearTrip}>
                {pickText(lang, 'සියල්ල මකන්න', 'Clear all', 'அனைத்தையும் அழி')}
              </button>
            </div>
            <div className="trip-export-row">
              <button
                type="button"
                className="step-btn is-primary"
                onClick={() =>
                  triggerFileDownload(
                    buildGpx(sites),
                    'lanka-atlas-trip.gpx',
                    'application/gpx+xml',
                  )
                }
              >
                <Download size={12} /> GPX
              </button>
              <button
                type="button"
                className="step-btn"
                onClick={() =>
                  triggerFileDownload(
                    buildKml(sites),
                    'lanka-atlas-trip.kml',
                    'application/vnd.google-earth.kml+xml',
                  )
                }
              >
                <Download size={12} /> KML
              </button>
              <button type="button" className="step-btn" onClick={handleCopyTripLink}>
                {copied ? <Check size={12} /> : <Link2 size={12} />}
                <span>{copied ? t.copiedLink : t.shareLink}</span>
              </button>
              <button type="button" className="step-btn" onClick={() => window.print()}>
                <Printer size={12} />
              </button>
            </div>
          </>
        )}
      </div>

      <div className="district-list">
        {sites.map((site, idx) => (
          <div key={site.id} className="aranya-entry trip-stop-row">
            <button
              type="button"
              className="trip-stop-main"
              onClick={() => onSelectSite(site)}
            >
              <span className="precinct-count" style={{ width: 18, height: 18, fontSize: 10 }}>
                {idx + 1}
              </span>
              <div style={{ minWidth: 0 }}>
                <strong>{pickSiteName(lang, site)}</strong>
                {idx > 0 && (
                  <div className="aranya-tags">
                    <span>
                      +{legDistances[idx - 1] < 10
                        ? legDistances[idx - 1].toFixed(1)
                        : Math.round(legDistances[idx - 1])}{' '}
                      km
                    </span>
                  </div>
                )}
              </div>
            </button>
            <div className="trip-stop-actions">
              <button
                type="button"
                className="monograph-close"
                disabled={idx === 0}
                onClick={() => onMoveSite(idx, -1)}
                aria-label="Move up"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                className="monograph-close"
                disabled={idx === sites.length - 1}
                onClick={() => onMoveSite(idx, 1)}
                aria-label="Move down"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                className="monograph-close"
                onClick={() => onRemoveSite(site.id)}
                aria-label="Remove stop"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
