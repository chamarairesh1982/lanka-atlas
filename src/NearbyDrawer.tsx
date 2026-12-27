import { useMemo, useState } from 'react';
import { LocateFixed, Navigation, X } from 'lucide-react';
import type { AtlasSite, Lang } from './types';
import { DISTRICT_BY_ID } from './data';
import { haversineKm } from './geoUtils';
import { TIER_META, UI_STRINGS, pickSiteName, pickText } from './strings';

interface NearbyDrawerProps {
  sites: AtlasSite[];
  lang: Lang;
  onSelectSite: (site: AtlasSite) => void;
  onClose: () => void;
}

const REFERENCE_HUBS = [
  { id: 'colombo', si: 'කොළඹ', ta: 'கொழும்பு', en: 'Colombo', lat: 6.9271, lng: 79.8612 },
  { id: 'kandy', si: 'මහනුවර', ta: 'கண்டி', en: 'Kandy', lat: 7.2906, lng: 80.6337 },
  { id: 'anuradhapura', si: 'අනුරාධපුරය', ta: 'அனுராதபுரம்', en: 'Anurādhapura', lat: 8.3114, lng: 80.4037 },
  { id: 'galle', si: 'ගාල්ල', ta: 'காலி', en: 'Galle', lat: 6.0535, lng: 80.2210 },
  { id: 'jaffna', si: 'යාපනය', ta: 'யாழ்ப்பாணம்', en: 'Jaffna', lat: 9.6615, lng: 80.0255 },
  { id: 'trincomalee', si: 'ත්‍රිකුණාමලය', ta: 'திருகோணமலை', en: 'Trincomalee', lat: 8.5874, lng: 81.2152 },
  { id: 'badulla', si: 'බදුල්ල', ta: 'பதுளை', en: 'Badulla', lat: 6.9934, lng: 81.0550 },
  { id: 'kurunegala', si: 'කුරුණෑගල', ta: 'குருநாகல்', en: 'Kurunegala', lat: 7.4863, lng: 80.3647 },
];

export function NearbyDrawer({ sites, lang, onSelectSite, onClose }: NearbyDrawerProps) {
  const t = UI_STRINGS[lang];
  const [origin, setOrigin] = useState<{ lat: number; lng: number; label: string }>({
    lat: REFERENCE_HUBS[1].lat,
    lng: REFERENCE_HUBS[1].lng,
    label: pickText(lang, REFERENCE_HUBS[1].si, REFERENCE_HUBS[1].en, REFERENCE_HUBS[1].ta),
  });
  const [geoStatus, setGeoStatus] = useState<'idle' | 'locating' | 'denied'>('idle');

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('denied');
      return;
    }
    setGeoStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus('idle');
        setOrigin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: pickText(lang, 'ඔබේ GPS පිහිටීම', 'Your GPS Location'),
        });
      },
      () => {
        setGeoStatus('denied');
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const ranked = useMemo(() => {
    return sites
      .map((site) => ({
        site,
        km: haversineKm(origin.lat, origin.lng, site.lat, site.lng),
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 18);
  }, [sites, origin]);

  return (
    <div className="district-drawer" role="region" aria-label={t.nearbyTitle}>
      <div className="drawer-header">
        <h2>{t.nearbyTitle}</h2>
        <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
          <X size={16} />
        </button>
      </div>

      <div className="reconciliation-box">
        <div className="nearby-origin-row">
          <button type="button" className="step-btn is-primary" onClick={handleUseGps}>
            <LocateFixed size={13} />
            <span>{geoStatus === 'locating' ? t.locating : t.useMyGps}</span>
          </button>
          <select
            className="nearby-hub-select"
            aria-label={t.orPickCity}
            onChange={(e) => {
              const hub = REFERENCE_HUBS.find((h) => h.id === e.target.value);
              if (hub) {
                setGeoStatus('idle');
                setOrigin({
                  lat: hub.lat,
                  lng: hub.lng,
                  label: pickText(lang, hub.si, hub.en, hub.ta),
                });
              }
            }}
            defaultValue="kandy"
          >
            {REFERENCE_HUBS.map((h) => (
              <option key={h.id} value={h.id}>
                {pickText(lang, h.si, h.en, h.ta)}
              </option>
            ))}
          </select>
        </div>
        {geoStatus === 'denied' && (
          <p className="recon-note">{t.gpsUnavailableNote}</p>
        )}
        <p className="recon-note">
          {pickText(lang, 'ආරම්භක ලක්ෂ්‍යය:', 'Distance from:')}{' '}
          <strong>{origin.label}</strong> ({origin.lat.toFixed(3)}°N, {origin.lng.toFixed(3)}°E)
        </p>
      </div>

      <div className="district-list">
        {ranked.map(({ site, km }) => {
          const dist = DISTRICT_BY_ID.get(site.district_id);
          const meta = TIER_META[site.primary_tier];
          return (
            <button
              key={site.id}
              type="button"
              className="district-row nearby-site-row"
              onClick={() => onSelectSite(site)}
            >
              <div className="district-row-top">
                <span className="nearby-site-name">
                  <span
                    className={`tier-glyph${site.category === 'inscription' ? ' is-diamond' : ''}`}
                    style={{ background: meta.color }}
                  />
                  <span>{pickSiteName(lang, site)}</span>
                </span>
                <span className="district-counts">
                  <Navigation size={10} /> {km < 10 ? km.toFixed(1) : Math.round(km)} km
                </span>
              </div>
              <div className="aranya-tags">
                <span>{dist ? pickText(lang, dist.name_si, dist.name_en) : site.district_id}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
