/**
 * Stateless Read-Only Streamable HTTP MCP Endpoint for Lanka Atlas (Cloudflare Worker)
 * Deploy: cd worker && npx wrangler deploy
 */
import sitesData from '../data/atlas-sites.json';
import routesData from '../data/atlas-routes.json';
import districtsData from '../data/districts-summary.json';
import aranyaData from '../data/aranya-directory.json';
import profilesData from '../data/regional-profiles.json';
import labData from '../data/evidence-lab.json';
import timelineData from '../data/historical-timeline.json';
import canalsData from '../data/hydraulic-canals.json';
import manifest from '../data/manifest.json';

const SITE_BY_ID = new Map(sitesData.sites.map((s) => [s.id, s]));
const DISTRICT_BY_ID = new Map(districtsData.districts.map((d) => [d.id, d]));

const TOOLS = [
  {
    name: 'atlas_overview',
    description: 'Return verified Lanka Atlas v4.0 counts, SHA-256 manifest, open-data download URLs, and scope boundaries.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'search_sites',
    description: 'Search all 100 verified Sri Lankan sites by query (Sinhala/Tamil/English), era, evidence tier, category, or district.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        era: { type: 'string' },
        tier: { type: 'string' },
        category: { type: 'string' },
        district_id: { type: 'string' },
        limit: { type: 'integer' },
      },
    },
  },
  {
    name: 'get_site_dossier',
    description: 'Return full dossier, epigraphy excerpt, coordinate precision, claims, and citations for a site_id.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: { type: 'object', required: ['site_id'], properties: { site_id: { type: 'string' } } },
  },
  {
    name: 'trace_route',
    description: 'List all 7 primary-source historical routes or inspect a specific route_id.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: { type: 'object', properties: { route_id: { type: 'string' } } },
  },
  {
    name: 'search_aranya_and_profiles',
    description: 'Search 617 Arañña Senāsana or 61 Regional Temple Profiles.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        dataset: { type: 'string', enum: ['aranya', 'profiles'] },
        query: { type: 'string' },
        district_id: { type: 'string' },
        topic: { type: 'string' },
        limit: { type: 'integer' },
      },
    },
  },
  {
    name: 'list_evidence_audits',
    description: 'Return the 6 Evidence Lab comparative audits and 8 historical reign timeline snapshots.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: { type: 'object', properties: { include_timeline: { type: 'boolean' } } },
  },
  {
    name: 'list_epigraphy_and_canals',
    description: 'Return the 18 primary epigraphy & manuscript specimens and 3 verified ancient hydraulic feeder cascades.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: { script_query: { type: 'string' }, include_canals: { type: 'boolean' } },
    },
  },
];

function callTool(name, args = {}) {
  if (name === 'atlas_overview') {
    return {
      live_url: 'https://lanka-atlas.web.app/',
      repository: 'https://github.com/chamarairesh1982/lanka-atlas',
      verified: manifest.verified,
      counts: manifest.counts,
      reconciliation: districtsData.reconciliation,
    };
  }
  if (name === 'search_sites') {
    const q = (args.query || '').trim().toLowerCase();
    const matches = sitesData.sites.filter((s) => {
      if (args.era && args.era !== 'all' && !s.eras.includes(args.era)) return false;
      if (args.tier && args.tier !== 'all' && s.primary_tier !== args.tier && !s.claims.some((c) => c.tier === args.tier)) return false;
      if (args.category && args.category !== 'all' && s.category !== args.category) return false;
      if (args.district_id && args.district_id !== 'all' && s.district_id !== args.district_id) return false;
      if (!q) return true;
      return `${s.id} ${s.name_si} ${s.name_en} ${s.name_ta ?? ''} ${s.aliases.join(' ')} ${s.summary_en} ${s.summary_ta ?? ''}`.toLowerCase().includes(q);
    });
    return { total_matches: matches.length, results: matches.slice(0, Math.min(100, Number(args.limit) || 25)) };
  }
  if (name === 'get_site_dossier') {
    const site = SITE_BY_ID.get(args.site_id);
    return site
      ? { found: true, site, district: DISTRICT_BY_ID.get(site.district_id) ?? null, share_url: `https://lanka-atlas.web.app/?site=${encodeURIComponent(site.id)}` }
      : { found: false };
  }
  if (name === 'trace_route') {
    if (!args.route_id) return { routes: routesData.routes.map((r) => ({ id: r.id, name_en: r.name_en, name_si: r.name_si, stops: r.stops.length })) };
    const route = routesData.routes.find((r) => r.id === args.route_id);
    return route ? { found: true, route } : { found: false };
  }
  if (name === 'search_aranya_and_profiles') {
    const q = (args.query || '').trim().toLowerCase();
    const limit = Math.min(50, Number(args.limit) || 20);
    if (args.dataset === 'profiles') {
      const m = profilesData.profiles.filter((p) => (!args.topic || p.topics.includes(args.topic)) && (!q || p.name.toLowerCase().includes(q)));
      return { total_matches: m.length, results: m.slice(0, limit) };
    }
    const m = aranyaData.entries.filter((e) => (!args.district_id || args.district_id === 'all' || e.district_id === args.district_id) && (!q || `${e.name} ${e.address} ${e.ds}`.toLowerCase().includes(q)));
    return { total_matches: m.length, results: m.slice(0, limit) };
  }
  if (name === 'list_evidence_audits') {
    return {
      audits: labData.audits,
      ...(args.include_timeline ? { timeline: timelineData } : {}),
    };
  }
  if (name === 'list_epigraphy_and_canals') {
    const sq = (args.script_query || '').trim().toLowerCase();
    const specimens = sitesData.sites
      .filter((s) => Boolean(s.epigraphy_excerpt))
      .filter((s) => !sq || `${s.epigraphy_excerpt.script_en} ${s.epigraphy_excerpt.phrase} ${s.name_en}`.toLowerCase().includes(sq))
      .map((s) => ({ site_id: s.id, name_en: s.name_en, name_ta: s.name_ta, epigraphy_excerpt: s.epigraphy_excerpt }));
    return {
      specimens_count: specimens.length,
      specimens,
      ...(args.include_canals !== false ? { hydraulic_canals: canalsData.canals } : {}),
    };
  }
  throw new Error(`Unknown tool: ${name}`);
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      return Response.json({ service: 'lanka-atlas-mcp', status: 'ok', counts: manifest.counts }, { headers: CORS });
    }
    if (request.method !== 'POST') {
      return Response.json({ error: 'Use POST JSON-RPC 2.0 to /api/mcp' }, { status: 405, headers: CORS });
    }
    try {
      const req = await request.json();
      const { id, method, params } = req;
      if (method === 'initialize') {
        return Response.json({ jsonrpc: '2.0', id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'lanka-atlas-mcp-http', version: '4.0.0' } } }, { headers: CORS });
      }
      if (method === 'tools/list') {
        return Response.json({ jsonrpc: '2.0', id, result: { tools: TOOLS } }, { headers: CORS });
      }
      if (method === 'tools/call') {
        const data = callTool(params?.name, params?.arguments);
        return Response.json({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] } }, { headers: CORS });
      }
      return Response.json({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } }, { headers: CORS });
    } catch (err) {
      return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: String(err) } }, { status: 400, headers: CORS });
    }
  },
};
