import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Code2,
  GitCompareArrows,
  Link2,
  Navigation,
  PenLine,
  Printer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AtlasSite, Lang, SiteMediaItem } from './types';
import { ATLAS_SITES, DISTRICT_BY_ID } from './data';
import { loadSiteMedia } from './lazyData';
import { googleMapsDirectionsUrl, haversineKm, osmDirectionsUrl } from './geoUtils';
import { isSpeechSupported, speakText, stopSpeech } from './speech';
import {
  CATEGORY_LABELS,
  CONCEPT_LABELS,
  PRECISION_LABELS,
  TIER_META,
  UI_STRINGS,
  pickSiteName,
  pickText,
} from './strings';

interface SiteInspectorProps {
  site: AtlasSite | null;
  lang: Lang;
  isInTrip?: boolean;
  onToggleTrip?: (siteId: string) => void;
  onSelectSite?: (site: AtlasSite) => void;
  onCompareSite?: (siteId: string) => void;
  onOpenContribute?: (site: AtlasSite) => void;
  onClose: () => void;
}

const BIRTHPLACE_ATLAS_SITE_MAP: Record<string, string> = {
  lk_bambaragala: 'lk_bambaragala',
  lk_rajagala: 'lk_rajagala',
  lk_anuradhapura: 'lk_anuradhapura',
  lk_ruwanwelisaya: 'lk_anuradhapura',
  lk_jetavana: 'lk_anuradhapura',
  lk_tiriyaya: 'lk_tiriyaya',
  lk_sri_pada: 'lk_sri_pada',
  lk_ambagamuwa: 'lk_sri_pada',
  lk_situlpahuwa: 'lk_situlpahuwa_dekundara',
  lk_dimbulagala: 'lk_dimbulagala',
  lk_beligala: 'lk_beligala',
};

export function SiteInspector({
  site,
  lang,
  isInTrip = false,
  onToggleTrip,
  onSelectSite,
  onCompareSite,
  onOpenContribute,
  onClose,
}: SiteInspectorProps) {
  const [copied, setCopied] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [mediaMap, setMediaMap] = useState<Record<string, SiteMediaItem> | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    stopSpeech();
    setSpeaking(false);
    setImgFailed(false);
    return () => stopSpeech();
  }, [site?.id, lang]);

  useEffect(() => {
    if (site && !mediaMap) {
      loadSiteMedia()
        .then((d) => setMediaMap(d.media))
        .catch(() => {});
    }
  }, [site, mediaMap]);

  const nearbySites = useMemo(() => {
    if (!site) return [];
    return ATLAS_SITES.filter((s) => s.id !== site.id)
      .map((s) => ({ s, km: haversineKm(site.lat, site.lng, s.lat, s.lng) }))
      .filter((x) => x.km <= 30)
      .sort((a, b) => a.km - b.km)
      .slice(0, 5);
  }, [site]);

  if (!site) return null;

  const t = UI_STRINGS[lang];
  const district = DISTRICT_BY_ID.get(site.district_id);
  const primaryMeta = TIER_META[site.primary_tier];

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  const handleCopyEmbed = async () => {
    const embedUrl = `https://lanka-atlas.web.app/?embed=1&site=${encodeURIComponent(site.id)}&lang=${lang}`;
    const snippet = `<iframe src="${embedUrl}" title="${site.name_en} — Lanka Atlas" width="100%" height="560" style="border:1px solid #d5cab6;border-radius:8px;" loading="lazy"></iframe>`;
    try {
      await navigator.clipboard.writeText(snippet);
      setEmbedCopied(true);
      window.setTimeout(() => setEmbedCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleToggleSpeech = () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      return;
    }
    const text = `${pickSiteName(lang, site)}. ${pickText(lang, site.summary_si, site.summary_en, site.summary_ta)}`;
    if (speakText(text, lang, () => setSpeaking(false))) {
      setSpeaking(true);
    }
  };

  return (
    <aside className="monograph-sheet" aria-label={pickSiteName(lang, site)}>
      <div className="monograph-scroll">
        <div className="monograph-top-row">
          <span className="monograph-kicker" style={{ color: primaryMeta.color }}>
            <span
              className={`tier-glyph${site.category === 'inscription' ? ' is-diamond' : ''}`}
              style={{ background: primaryMeta.color }}
            />
            {pickText(
              lang,
              CATEGORY_LABELS[site.category].si,
              CATEGORY_LABELS[site.category].en,
              CATEGORY_LABELS[site.category].ta,
            )}
            {site.solosmasthana && <span className="solos-tag">· {t.solosmasthanaBadge}</span>}
          </span>
          <div className="monograph-top-actions no-print">
            {onToggleTrip && (
              <button
                type="button"
                className={`monograph-close${isInTrip ? ' is-speaking' : ''}`}
                onClick={() => onToggleTrip(site.id)}
                aria-label={isInTrip ? t.savedInTrip : t.saveToTrip}
                title={isInTrip ? t.savedInTrip : t.saveToTrip}
              >
                {isInTrip ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
              </button>
            )}
            {isSpeechSupported() && (
              <button
                type="button"
                className={`monograph-close${speaking ? ' is-speaking' : ''}`}
                onClick={handleToggleSpeech}
                aria-label={speaking ? t.stopAudioBtn : t.listenBtn}
                title={speaking ? t.stopAudioBtn : t.listenBtn}
              >
                {speaking ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
            )}
            {onCompareSite && (
              <button
                type="button"
                className="monograph-close"
                onClick={() => onCompareSite(site.id)}
                aria-label={t.compareBtn}
                title={t.compareBtn}
              >
                <GitCompareArrows size={15} />
              </button>
            )}
            <button
              type="button"
              className="monograph-close"
              onClick={handleCopyEmbed}
              aria-label={embedCopied ? t.embedCopied : t.embedBtn}
              title={embedCopied ? t.embedCopied : t.embedBtn}
            >
              {embedCopied ? <Check size={15} /> : <Code2 size={15} />}
            </button>
            <button
              type="button"
              className="monograph-close"
              onClick={() => window.print()}
              aria-label={t.printSheet}
              title={t.printSheet}
            >
              <Printer size={15} />
            </button>
            <button
              type="button"
              className="monograph-close"
              onClick={handleCopyShare}
              aria-label={copied ? t.copiedLink : t.shareLink}
              title={copied ? t.copiedLink : t.shareLink}
            >
              {copied ? <Check size={15} /> : <Link2 size={15} />}
            </button>
            <button
              type="button"
              className="monograph-close"
              onClick={onClose}
              aria-label={t.closePanel}
              title={t.closePanel}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <h2 className="monograph-title">{pickSiteName(lang, site)}</h2>
        <p className="monograph-alt-name">
          {lang === 'ta'
            ? `${site.name_en} · ${site.name_si}`
            : pickText(lang, site.name_en, site.name_si)}
        </p>
        <p className="monograph-lead">
          {pickText(lang, site.summary_si, site.summary_en, site.summary_ta)}
        </p>

        {mediaMap?.[site.id] && !imgFailed && (
          <figure className="monograph-plate">
            <img
              src={mediaMap[site.id].image_url}
              alt={mediaMap[site.id].caption_en}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
            />
            <figcaption className="plate-caption">
              <span>{mediaMap[site.id].caption_en}</span>
              <a
                href={mediaMap[site.id].commons_url}
                target="_blank"
                rel="noopener noreferrer"
                className="plate-credit"
              >
                {mediaMap[site.id].author} · {mediaMap[site.id].license} ↗
              </a>
            </figcaption>
          </figure>
        )}

        <div className="monograph-meta-strip">
          <div>
            <span className="meta-item-label">{t.districtLabel}</span>
            <span className="meta-item-value">
              {district
                ? `${pickText(lang, district.name_si, district.name_en)} · ${pickText(
                    lang,
                    district.province_si,
                    district.province_en,
                  )}`
                : site.district_id}
            </span>
          </div>
          <div>
            <span className="meta-item-label">{t.precisionLabel}</span>
            <span className="meta-item-value">
              {pickText(
                lang,
                PRECISION_LABELS[site.coord_precision].si,
                PRECISION_LABELS[site.coord_precision].en,
                PRECISION_LABELS[site.coord_precision].ta,
              )}
            </span>
            <span className="meta-coords">
              {site.lat.toFixed(4)}°N, {site.lng.toFixed(4)}°E
            </span>
          </div>
        </div>

        {site.epigraphy_excerpt && (
          <section className="epigraphy-specimen">
            <div className="specimen-head">
              <span className="specimen-script">
                ◆ {pickText(lang, site.epigraphy_excerpt.script_si, site.epigraphy_excerpt.script_en)}
              </span>
              <span className="specimen-id">{site.epigraphy_excerpt.source_id}</span>
            </div>
            <blockquote className="specimen-phrase">“{site.epigraphy_excerpt.phrase}”</blockquote>
            <p className="specimen-gloss">
              {pickText(lang, site.epigraphy_excerpt.gloss_si, site.epigraphy_excerpt.gloss_en)}
            </p>
          </section>
        )}

        <section>
          <h3 className="ledger-heading">{t.evidenceReceipts}</h3>
          <div className="ledger-list">
            {(() => {
              let refCounter = 0;
              return site.claims.map((claim, idx) => {
                const cMeta = TIER_META[claim.tier];
                return (
                  <article key={idx} className="ledger-entry">
                    <div className="ledger-tier-line" style={{ color: cMeta.color }}>
                      <span
                        className={`tier-glyph${claim.tier === 'epigraphy' ? ' is-diamond' : ''}`}
                        style={{ background: cMeta.color }}
                      />
                      <span>{pickText(lang, cMeta.si, cMeta.en, cMeta.ta)}</span>
                    </div>
                    <p className="ledger-body">
                      {pickText(lang, claim.text_si, claim.text_en, claim.text_ta)}
                    </p>
                    <div className="footnote-links">
                      {claim.citations.map((cit, cIdx) => {
                        refCounter += 1;
                        return (
                          <a
                            key={cIdx}
                            href={cit.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="footnote-link"
                          >
                            <span>
                              [{refCounter}] {cit.work} · {cit.locator}
                            </span>
                            <ArrowUpRight size={12} />
                          </a>
                        );
                      })}
                    </div>
                  </article>
                );
              });
            })()}
          </div>
        </section>

        {site.ontology_concepts.length > 0 && (
          <section className="monograph-footer-block">
            <h3 className="ledger-heading">{t.dhammaConcepts}</h3>
            <div className="inline-concept-list">
              {site.ontology_concepts.map((cid) => {
                const info = CONCEPT_LABELS[cid];
                const label = info ? `${pickText(lang, info.si, info.en)} (${info.pi})` : cid;
                return (
                  <a
                    key={cid}
                    href={`https://dhamma-atlas-tipitaka.web.app/?node=${encodeURIComponent(cid)}&lang=${lang}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-concept"
                  >
                    <span>{label}</span>
                    <ArrowUpRight size={11} />
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {nearbySites.length > 0 && onSelectSite && (
          <section className="monograph-footer-block no-print">
            <h3 className="ledger-heading">{t.nearbyInMonograph}</h3>
            <div className="nearby-chip-list">
              {nearbySites.map(({ s, km }) => (
                <button
                  key={s.id}
                  type="button"
                  className="nearby-chip-btn"
                  onClick={() => onSelectSite(s)}
                >
                  <span>{pickSiteName(lang, s)}</span>
                  <small>{km < 10 ? km.toFixed(1) : Math.round(km)} km</small>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="monograph-footer-block monograph-links-col">
          {site.coord_precision !== 'approximate_zone' && (
            <div className="directions-row">
              <span className="directions-label">
                <Navigation size={12} /> {t.directionsLabel}:
              </span>
              <a
                href={osmDirectionsUrl(site.lat, site.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="footnote-link"
              >
                OpenStreetMap <ArrowUpRight size={11} />
              </a>
              <a
                href={googleMapsDirectionsUrl(site.lat, site.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="footnote-link"
              >
                Google Maps <ArrowUpRight size={11} />
              </a>
            </div>
          )}
          {BIRTHPLACE_ATLAS_SITE_MAP[site.id] && (
            <a
              href={`https://buddha-birthplace-atlas.web.app/?site=${encodeURIComponent(BIRTHPLACE_ATLAS_SITE_MAP[site.id])}&lang=${lang}`}
              target="_blank"
              rel="noopener noreferrer"
              className="related-link-row"
            >
              <span>
                {pickText(
                  lang,
                  'බුදු උපන් බිම සාක්ෂි සිතියමේ විමසුම බලන්න',
                  'Inspect in Buddha Birthplace Evidence Atlas',
                )}
              </span>
              <ArrowUpRight size={14} />
            </a>
          )}
          {site.mahavamsa_id && (
            <a
              href={`https://chamarairesh1982.github.io/mahavamsa-graph/#${encodeURIComponent(site.mahavamsa_id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="related-link-row"
            >
              <span>{t.openMahavamsa}</span>
              <ArrowUpRight size={14} />
            </a>
          )}
          {onOpenContribute && (
            <button
              type="button"
              className="contribute-link-row contribute-btn-reset no-print"
              onClick={() => onOpenContribute(site)}
            >
              <PenLine size={13} />
              <span>{t.contributeBtn}</span>
              <ArrowUpRight size={13} />
            </button>
          )}
        </section>
      </div>
    </aside>
  );
}
