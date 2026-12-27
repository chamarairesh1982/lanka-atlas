import { useMemo, useState } from 'react';
import { ArrowUpRight, MapPin, Search, X } from 'lucide-react';
import type {
  AranyaDirectoryData,
  AranyaEntry,
  DistrictSummary,
  Lang,
  RegionalProfilesData,
} from './types';
import { DISTRICT_BY_ID } from './data';
import { UI_STRINGS, pickText } from './strings';

interface AranyaDrawerProps {
  directory: AranyaDirectoryData | null;
  profiles: RegionalProfilesData | null;
  districts: DistrictSummary[];
  initialDistrictId: string | 'all';
  lang: Lang;
  onFocusCoordinate: (entry: AranyaEntry) => void;
  onClose: () => void;
}

const PAGE_SIZE = 60;

export function AranyaDrawer({
  directory,
  profiles,
  districts,
  initialDistrictId,
  lang,
  onFocusCoordinate,
  onClose,
}: AranyaDrawerProps) {
  const t = UI_STRINGS[lang];
  const [tab, setTab] = useState<'aranya' | 'profiles'>('aranya');
  const [districtId, setDistrictId] = useState<string | 'all'>(initialDistrictId);
  const [dsFilter, setDsFilter] = useState<string>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const dsOptions = useMemo(() => {
    if (!directory) return [];
    const set = new Set<string>();
    for (const e of directory.entries) {
      if (districtId !== 'all' && e.district_id !== districtId) continue;
      if (e.ds) set.add(e.ds);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [directory, districtId]);

  const filteredAranyas = useMemo(() => {
    if (!directory) return [];
    const query = q.trim().toLowerCase();
    return directory.entries.filter((e) => {
      if (districtId !== 'all' && e.district_id !== districtId) return false;
      if (dsFilter !== 'all' && e.ds !== dsFilter) return false;
      if (!query) return true;
      return `${e.name} ${e.address} ${e.ds} ${e.balamandala}`.toLowerCase().includes(query);
    });
  }, [directory, districtId, dsFilter, q]);

  const topicOptions = useMemo(() => {
    if (!profiles) return [];
    const set = new Set<string>();
    for (const p of profiles.profiles) {
      for (const topic of p.topics) set.add(topic);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    if (!profiles) return [];
    const query = q.trim().toLowerCase();
    return profiles.profiles.filter((p) => {
      if (topicFilter !== 'all' && !p.topics.includes(topicFilter)) return false;
      if (!query) return true;
      return `${p.name} ${p.topics.join(' ')} ${p.resident_note ?? ''}`.toLowerCase().includes(query);
    });
  }, [profiles, topicFilter, q]);

  const districtsWithAranya = useMemo(
    () => districts.filter((d) => d.aranya_rows > 0).sort((a, b) => b.aranya_rows - a.aranya_rows),
    [districts],
  );

  return (
    <div className="district-drawer is-aranya" role="region" aria-label={t.aranyaDrawerTitle}>
      <div className="drawer-header">
        <h2>{t.aranyaDrawerTitle}</h2>
        <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
          <X size={16} />
        </button>
      </div>

      <div className="drawer-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'aranya'}
          className={`drawer-tab${tab === 'aranya' ? ' is-active' : ''}`}
          onClick={() => {
            setTab('aranya');
            setQ('');
            setLimit(PAGE_SIZE);
          }}
        >
          {t.aranyaTab}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'profiles'}
          className={`drawer-tab${tab === 'profiles' ? ' is-active' : ''}`}
          onClick={() => {
            setTab('profiles');
            setQ('');
          }}
        >
          {t.profilesTab}
        </button>
      </div>

      {tab === 'aranya' ? (
        !directory ? (
          <div className="reconciliation-box">{t.loadingData}</div>
        ) : (
          <>
            <div className="reconciliation-box">
              <div className="aranya-meta-strip">
                <span className="aranya-scope-badge">{t.coordUnverifiedBadge}</span>
                <a
                  href={directory.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footnote-link"
                >
                  {directory.snapshot_date} <ArrowUpRight size={11} />
                </a>
              </div>
              <p className="recon-note">{pickText(lang, directory.note_si, directory.note_en)}</p>

              <div className="aranya-controls">
                <div className="aranya-search">
                  <Search size={13} className="search-icon" />
                  <input
                    type="search"
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setLimit(PAGE_SIZE);
                    }}
                    placeholder={t.aranyaSearchPlaceholder}
                    aria-label={t.aranyaSearchPlaceholder}
                  />
                </div>
                <div className="aranya-selects">
                  <select
                    value={districtId}
                    onChange={(e) => {
                      setDistrictId(e.target.value);
                      setDsFilter('all');
                      setLimit(PAGE_SIZE);
                    }}
                    aria-label={t.districtLabel}
                  >
                    <option value="all">
                      {t.allDistricts} ({directory.count})
                    </option>
                    {districtsWithAranya.map((d) => (
                      <option key={d.id} value={d.id}>
                        {pickText(lang, d.name_si, d.name_en)} ({d.aranya_rows})
                      </option>
                    ))}
                  </select>

                  <select
                    value={dsFilter}
                    onChange={(e) => {
                      setDsFilter(e.target.value);
                      setLimit(PAGE_SIZE);
                    }}
                    aria-label={t.dsLabel}
                  >
                    <option value="all">{t.allDs}</option>
                    {dsOptions.map((ds) => (
                      <option key={ds} value={ds}>
                        {ds}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="aranya-count-bar">
              <span>
                {filteredAranyas.length.toLocaleString()} / {directory.count}
              </span>
            </div>

            <div className="district-list">
              {filteredAranyas.slice(0, limit).map((e) => {
                const d = DISTRICT_BY_ID.get(e.district_id);
                const hasGeo = typeof e.lat === 'number' && typeof e.lng === 'number';
                return (
                  <div key={e.id} className="aranya-entry">
                    <div className="aranya-entry-top">
                      <strong>{e.name}</strong>
                      {hasGeo && (
                        <button
                          type="button"
                          className="geo-jump-btn"
                          onClick={() => onFocusCoordinate(e)}
                          title={e.coord_source}
                        >
                          <MapPin size={11} /> {t.openGeocodedBadge}
                        </button>
                      )}
                    </div>
                    {e.address && <div className="aranya-addr">{e.address}</div>}
                    <div className="aranya-tags">
                      <span>{d ? pickText(lang, d.name_si, d.name_en) : e.district_id}</span>
                      {e.ds && <span>· {e.ds}</span>}
                    </div>
                  </div>
                );
              })}
              {filteredAranyas.length > limit && (
                <div style={{ padding: '10px 6px', textAlign: 'center' }}>
                  <button
                    type="button"
                    className="step-btn"
                    onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
                  >
                    {pickText(
                      lang,
                      `තව පෙන්වන්න (${filteredAranyas.length - limit} ඉතිරියි)`,
                      `Show more (${filteredAranyas.length - limit} remaining)`,
                    )}
                  </button>
                </div>
              )}
            </div>
          </>
        )
      ) : !profiles ? (
        <div className="reconciliation-box">{t.loadingData}</div>
      ) : (
        <>
          <div className="reconciliation-box">
            <p className="recon-note">{pickText(lang, profiles.note_si, profiles.note_en)}</p>
            <div className="aranya-controls">
              <div className="aranya-search">
                <Search size={13} className="search-icon" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t.profilesSearchPlaceholder}
                  aria-label={t.profilesSearchPlaceholder}
                />
              </div>
              <select
                className="full-select"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                aria-label={t.allTopics}
              >
                <option value="all">{t.allTopics}</option>
                {topicOptions.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="aranya-count-bar">
            <span>
              {filteredProfiles.length} / {profiles.count}
            </span>
          </div>
          <div className="district-list">
            {filteredProfiles.map((p) => (
              <div key={p.id} className="aranya-entry">
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="profile-link-title"
                >
                  <span>{p.name}</span>
                  <ArrowUpRight size={12} />
                </a>
                <div className="aranya-tags">
                  <span>{p.published_date}</span>
                  {p.topics.length > 0 && <span>· {p.topics.join(', ')}</span>}
                </div>
                {p.resident_note && (
                  <div className="aranya-addr">
                    {pickText(lang, 'නේවාසික සඳහන:', 'Resident note:')} {p.resident_note}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
