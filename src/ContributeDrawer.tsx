import { useState } from 'react';
import { ArrowUpRight, Crosshair, X } from 'lucide-react';
import type { AtlasSite, EvidenceTier, Lang } from './types';
import { ATLAS_DISTRICTS } from './data';
import { TIER_META, UI_STRINGS, pickSiteName, pickText } from './strings';

interface ContributeDrawerProps {
  initialSite: AtlasSite | null;
  pickedCoord: { lat: number; lng: number } | null;
  isPickingCoord: boolean;
  lang: Lang;
  onTogglePick: () => void;
  onClose: () => void;
}

export function ContributeDrawer({
  initialSite,
  pickedCoord,
  isPickingCoord,
  lang,
  onTogglePick,
  onClose,
}: ContributeDrawerProps) {
  const t = UI_STRINGS[lang];
  const [siteName, setSiteName] = useState(
    initialSite ? `${initialSite.name_en} (${initialSite.id})` : '',
  );
  const [districtId, setDistrictId] = useState(initialSite?.district_id ?? 'anuradhapura');
  const [tier, setTier] = useState<EvidenceTier>('epigraphy');
  const [sourceUrl, setSourceUrl] = useState('');
  const [notes, setNotes] = useState('');

  const lat = pickedCoord?.lat ?? initialSite?.lat ?? null;
  const lng = pickedCoord?.lng ?? initialSite?.lng ?? null;

  const issueUrl = (() => {
    const params = new URLSearchParams();
    params.set('template', 'source_or_story.yml');
    params.set(
      'title',
      siteName.trim()
        ? `[Source/Story] ${siteName.trim()}`
        : '[Source/Story] New Sri Lankan site or village record',
    );
    const bodyParts = [
      `Site: ${siteName.trim() || 'New site'}`,
      `District: ${districtId}`,
      `Evidence Tier: ${tier}`,
      lat !== null && lng !== null ? `Coordinates: ${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E` : 'Coordinates: Unverified',
      sourceUrl.trim() ? `Primary Source URL: ${sourceUrl.trim()}` : '',
      notes.trim() ? `\nNotes:\n${notes.trim()}` : '',
    ].filter(Boolean);
    params.set('site_id', siteName.trim() || 'new_site');
    params.set('body', bodyParts.join('\n'));
    return `https://github.com/chamarairesh1982/lanka-atlas/issues/new?${params.toString()}`;
  })();

  return (
    <div className="district-drawer" role="region" aria-label={t.submitDrawerTitle}>
      <div className="drawer-header">
        <h2>{t.submitDrawerTitle}</h2>
        <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
          <X size={16} />
        </button>
      </div>

      <div className="contribute-form">
        {initialSite && (
          <p className="recon-note" style={{ marginTop: 0 }}>
            {pickText(lang, 'සම්බන්ධ ස්ථානය:', 'Linked site:', 'இணைந்த தலம்:')}{' '}
            <strong>{pickSiteName(lang, initialSite)}</strong>
          </p>
        )}

        <label className="form-field">
          <span>{pickText(lang, 'ස්ථානයේ නම', 'Site or village name', 'இடம் அல்லது கிராமத்தின் பெயர்')}</span>
          <input
            type="text"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            placeholder="e.g. Dimbulagala Namal Pokuna"
          />
        </label>

        <div className="aranya-selects">
          <label className="form-field">
            <span>{t.districtLabel}</span>
            <select value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
              {ATLAS_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {pickText(lang, d.name_si, d.name_en)}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>{t.tiersTitle}</span>
            <select value={tier} onChange={(e) => setTier(e.target.value as EvidenceTier)}>
              {(Object.keys(TIER_META) as EvidenceTier[]).map((k) => (
                <option key={k} value={k}>
                  {pickText(lang, TIER_META[k].si, TIER_META[k].en, TIER_META[k].ta)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="coord-picker-box">
          <button
            type="button"
            className={`step-btn${isPickingCoord ? ' is-primary' : ''}`}
            onClick={onTogglePick}
          >
            <Crosshair size={13} />
            <span>{t.pickOnMapBtn}</span>
          </button>
          <span className="meta-coords">
            {lat !== null && lng !== null
              ? `${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E`
              : pickText(lang, 'තෝරා නැත', 'Not picked', 'தேர்வு இல்லை')}
          </span>
        </div>
        {isPickingCoord && <p className="recon-note">{t.pickingHint}</p>}

        <label className="form-field">
          <span>{pickText(lang, 'මූලාශ්‍ර සබැඳිය (EZ / IC / Archive / DOI)', 'Primary Source URL', 'முதன்மை ஆதார இணைப்பு')}</span>
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://archive.org/..."
          />
        </label>

        <label className="form-field">
          <span>{pickText(lang, 'සාක්ෂි සටහන හෝ ගමේ ඉතිහාසය', 'Evidence summary or local record', 'ஆதாரச் சுருக்கம் அல்லது ஊர் வரலாறு')}</span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={pickText(
              lang,
              'ශිලා ලේඛන යොමුව, වංසකථා පරිච්ඡේදය හෝ ප්‍රාදේශීය වාර්තාව…',
              'Citation locator, inscription text, or attributed regional record…',
              'கல்வெட்டு குறிப்பு, வரலாற்று நூல் அல்லது வட்டாரப் பதிவு…',
            )}
          />
        </label>

        <a
          href={issueUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="step-btn is-primary contribute-submit-btn"
        >
          <span>{t.openIssueBtn}</span>
          <ArrowUpRight size={14} />
        </a>
      </div>
    </div>
  );
}
