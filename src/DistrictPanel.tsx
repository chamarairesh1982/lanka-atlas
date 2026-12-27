import { ArrowUpRight, X } from 'lucide-react';
import type { DistrictReconciliation, DistrictSummary, Lang } from './types';
import { UI_STRINGS, pickText } from './strings';

interface DistrictPanelProps {
  districts: DistrictSummary[];
  reconciliation: DistrictReconciliation;
  selectedDistrictId: string | 'all';
  lang: Lang;
  onSelectDistrict: (districtId: string | 'all') => void;
  onClose: () => void;
}

export function DistrictPanel({
  districts,
  reconciliation,
  selectedDistrictId,
  lang,
  onSelectDistrict,
  onClose,
}: DistrictPanelProps) {
  const t = UI_STRINGS[lang];
  const sorted = [...districts].sort((a, b) => b.temple_directory_rows - a.temple_directory_rows);
  const maxRows = sorted[0]?.temple_directory_rows ?? 1;

  return (
    <div className="district-drawer" role="region" aria-label={t.districtDrawerTitle}>
      <div className="drawer-header">
        <h2>{t.districtDrawerTitle}</h2>
        <button type="button" className="monograph-close" onClick={onClose} aria-label={t.closePanel}>
          <X size={16} />
        </button>
      </div>

      <div className="reconciliation-box">
        <div className="recon-strip">
          <a
            href={reconciliation.parliament_source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="recon-cell"
          >
            <span className="recon-num">
              {reconciliation.parliament_registered_viharas.toLocaleString()}
            </span>
            <span className="recon-label">
              {t.parliamentLabel} <ArrowUpRight size={10} />
            </span>
          </a>
          <a
            href={reconciliation.dba_source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="recon-cell"
          >
            <span className="recon-num">
              {reconciliation.dba_dashboard_viharaya_records.toLocaleString()}
            </span>
            <span className="recon-label">
              {t.dbaLabel} <ArrowUpRight size={10} />
            </span>
          </a>
          <a
            href={reconciliation.directory_source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="recon-cell"
          >
            <span className="recon-num">
              {reconciliation.directory_district_rows_total.toLocaleString()}
            </span>
            <span className="recon-label">
              {t.directoryLabel} <ArrowUpRight size={10} />
            </span>
          </a>
          <div className="recon-cell">
            <span className="recon-num">
              {reconciliation.directory_aranya_rows_total.toLocaleString()}
            </span>
            <span className="recon-label">{t.aranyaLabel}</span>
          </div>
        </div>
        <p className="recon-note">
          {pickText(lang, reconciliation.note_si, reconciliation.note_en)}
        </p>
      </div>

      <div className="district-list">
        {selectedDistrictId !== 'all' && (
          <div style={{ padding: '4px 8px 8px' }}>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => onSelectDistrict('all')}
            >
              {t.resetFilters}
            </button>
          </div>
        )}
        {sorted.map((d) => {
          const pct = Math.max(2, (d.temple_directory_rows / maxRows) * 100);
          const isActive = selectedDistrictId === d.id;
          return (
            <button
              key={d.id}
              type="button"
              className={`district-row${isActive ? ' is-active' : ''}`}
              onClick={() => onSelectDistrict(isActive ? 'all' : d.id)}
            >
              <div className="district-row-top">
                <span>{pickText(lang, d.name_si, d.name_en)}</span>
                <span className="district-counts">
                  <strong>{d.temple_directory_rows.toLocaleString()}</strong>
                  <span className="aranya-tag">
                    {d.aranya_rows} {t.aranyaRowsCol}
                  </span>
                </span>
              </div>
              <div className="district-bar-track">
                <div className="district-bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
