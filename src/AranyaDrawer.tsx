import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import type { AranyaDirectoryData, DistrictSummary, Lang } from './types';
import { DISTRICT_BY_ID } from './data';
import { UI_STRINGS, pickText } from './strings';

interface AranyaDrawerProps {
  directory: AranyaDirectoryData;
  districts: DistrictSummary[];
  initialDistrictId: string | 'all';
  lang: Lang;
  onClose: () => void;
}

const PAGE_SIZE = 60;

export function AranyaDrawer({
  directory,
  districts,
  initialDistrictId,
  lang,
  onClose,
}: AranyaDrawerProps) {
  const t = UI_STRINGS[lang];
  const [districtId, setDistrictId] = useState<string | 'all'>(initialDistrictId);
  const [dsFilter, setDsFilter] = useState<string>('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const dsOptions = useMemo(() => {
    const set = new Set<string>();
    for (const e of directory.entries) {
      if (districtId !== 'all' && e.district_id !== districtId) continue;
      if (e.ds) set.add(e.ds);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [directory.entries, districtId]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return directory.entries.filter((e) => {
      if (districtId !== 'all' && e.district_id !== districtId) return false;
      if (dsFilter !== 'all' && e.ds !== dsFilter) return false;
      if (!query) return true;
      return `${e.name} ${e.address} ${e.ds} ${e.balamandala}`.toLowerCase().includes(query);
    });
  }, [directory.entries, districtId, dsFilter, q]);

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
          {filtered.length.toLocaleString()} / {directory.count}
        </span>
      </div>

      <div className="district-list">
        {filtered.slice(0, limit).map((e) => {
          const d = DISTRICT_BY_ID.get(e.district_id);
          return (
            <div key={e.id} className="aranya-entry">
              <strong>{e.name}</strong>
              {e.address && <div className="aranya-addr">{e.address}</div>}
              <div className="aranya-tags">
                <span>{d ? pickText(lang, d.name_si, d.name_en) : e.district_id}</span>
                {e.ds && <span>· {e.ds}</span>}
              </div>
            </div>
          );
        })}
        {filtered.length > limit && (
          <div style={{ padding: '10px 6px', textAlign: 'center' }}>
            <button
              type="button"
              className="step-btn"
              onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
            >
              {pickText(
                lang,
                `තව පෙන්වන්න (${filtered.length - limit} ඉතිරියි)`,
                `Show more (${filtered.length - limit} remaining)`,
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
