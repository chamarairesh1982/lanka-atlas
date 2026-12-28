import type { AtlasSite } from './types';

function xmlEsc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildGpx(sites: AtlasSite[], tripTitle = 'Lanka Atlas Field Trip'): string {
  const now = new Date().toISOString();
  const wpts = sites
    .map(
      (s, i) =>
        `  <wpt lat="${s.lat.toFixed(6)}" lon="${s.lng.toFixed(6)}">\n    <name>${xmlEsc(
          `${i + 1}. ${s.name_en}`,
        )}</name>\n    <desc>${xmlEsc(s.summary_en)}</desc>\n    <link href="https://lanka-atlas.web.app/?site=${encodeURIComponent(
          s.id,
        )}"/>\n  </wpt>`,
    )
    .join('\n');

  const rtepts = sites
    .map(
      (s, i) =>
        `    <rtept lat="${s.lat.toFixed(6)}" lon="${s.lng.toFixed(6)}"><name>${xmlEsc(
          `${i + 1}. ${s.name_en}`,
        )}</name></rtept>`,
    )
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Lanka Atlas (https://lanka-atlas.web.app)" xmlns="http://www.topografix.com/GPX/1/1">',
    `  <metadata><name>${xmlEsc(tripTitle)}</name><time>${now}</time></metadata>`,
    wpts,
    `  <rte>\n    <name>${xmlEsc(tripTitle)}</name>\n${rtepts}\n  </rte>`,
    '</gpx>',
    '',
  ].join('\n');
}

export function buildKml(sites: AtlasSite[], tripTitle = 'Lanka Atlas Field Trip'): string {
  const placemarks = sites
    .map(
      (s, i) =>
        `    <Placemark>\n      <name>${xmlEsc(`${i + 1}. ${s.name_en}`)}</name>\n      <description>${xmlEsc(
          `${s.name_si} — ${s.summary_en} (https://lanka-atlas.web.app/?site=${s.id})`,
        )}</description>\n      <Point><coordinates>${s.lng.toFixed(6)},${s.lat.toFixed(
          6,
        )},0</coordinates></Point>\n    </Placemark>`,
    )
    .join('\n');

  const lineCoords = sites.map((s) => `${s.lng.toFixed(6)},${s.lat.toFixed(6)},0`).join(' ');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<kml xmlns="http://www.opengis.net/kml/2.2">',
    '  <Document>',
    `    <name>${xmlEsc(tripTitle)}</name>`,
    placemarks,
    sites.length >= 2
      ? `    <Placemark>\n      <name>${xmlEsc(
          `${tripTitle} — Route`,
        )}</name>\n      <LineString><tessellate>1</tessellate><coordinates>${lineCoords}</coordinates></LineString>\n    </Placemark>`
      : '',
    '  </Document>',
    '</kml>',
    '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function triggerFileDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
