#!/usr/bin/env node
/**
 * Citation Link-Health Auditor for Lanka Atlas
 * Checks all unique external primary citation URLs across sites, routes, canals, and lab audits.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', 'data');

const load = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));

const sites = load('atlas-sites.json').sites;
const routes = load('atlas-routes.json').routes;
const canals = load('hydraulic-canals.json').canals;
const lab = load('evidence-lab.json').audits;

const urlRefs = new Map();
const addUrl = (url, ref) => {
  if (!urlRefs.has(url)) urlRefs.set(url, []);
  urlRefs.get(url).push(ref);
};

for (const s of sites) {
  for (const cl of s.claims) {
    for (const ci of cl.citations) addUrl(ci.url, s.id);
  }
}
for (const r of routes) {
  for (const st of r.stops) addUrl(st.citation.url, `${r.id}:${st.site_id}`);
}
for (const c of canals) addUrl(c.citation.url, c.id);
for (const a of lab) {
  for (const ci of a.citations) addUrl(ci.url, a.id);
}

const urls = Array.from(urlRefs.keys());
console.log(`Checking ${urls.length} unique primary citation URLs...`);

const UA = 'LankaAtlasLinkAuditor/6.0 (https://lanka-atlas.web.app/; open heritage research)';

async function checkOne(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,*/*' },
    });
    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: ctrl.signal,
        headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,*/*' },
      });
    }
    return { url, status: res.status, ok: res.status >= 200 && res.status < 400, refs: urlRefs.get(url) };
  } catch (err) {
    return { url, status: 0, ok: false, error: err?.message || String(err), refs: urlRefs.get(url) };
  } finally {
    clearTimeout(timer);
  }
}

const results = [];
const CONCURRENCY = 6;
for (let i = 0; i < urls.length; i += CONCURRENCY) {
  const batch = await Promise.all(urls.slice(i, i + CONCURRENCY).map(checkOne));
  results.push(...batch);
}

const okCount = results.filter((r) => r.ok).length;
const broken = results.filter((r) => !r.ok);

console.log(`Checked ${results.length} unique URLs: ${okCount} OK, ${broken.length} flagged.`);
for (const b of broken) {
  console.log(`  [${b.status || 'ERR'}] ${b.url} (${b.error || 'HTTP error'}) -> ${b.refs.slice(0, 3).join(', ')}`);
}

if (process.argv.includes('--strict') && broken.some((b) => b.status === 404 || b.status === 410)) {
  process.exit(1);
}
