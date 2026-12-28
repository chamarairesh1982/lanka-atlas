#!/usr/bin/env node
/**
 * Lanka Atlas Read-Only MCP Server (Zero Dependencies, Node 22+)
 * Speaks standard Model Context Protocol JSON-RPC 2.0 over stdio (newline-delimited).
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', 'data');

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8'));
}

const sitesData = loadJson('atlas-sites.json');
const routesData = loadJson('atlas-routes.json');
const districtsData = loadJson('districts-summary.json');
const aranyaData = loadJson('aranya-directory.json');
const profilesData = loadJson('regional-profiles.json');
const labData = loadJson('evidence-lab.json');
const canalsData = loadJson('hydraulic-canals.json');
const manifest = loadJson('manifest.json');

const SITE_BY_ID = new Map(sitesData.sites.map((s) => [s.id, s]));
const DISTRICT_BY_ID = new Map(districtsData.districts.map((d) => [d.id, d]));

const TOOLS = [
  {
    name: 'atlas_overview',
    description:
      'Return verified Lanka Atlas inventory counts, SHA-256 manifest, live URL, and explicit scope boundaries.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'search_sites',
    description:
      'Search verified Sri Lankan historical, archaeological, hydraulic, and heritage sites by query, era, evidence tier, category, or district.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional Sinhala, Tamil, English, or alias substring' },
        era: {
          type: 'string',
          enum: [
            'all',
            'prehistory',
            'chronicle_visits',
            'early_anuradhapura',
            'classic_kingdoms',
            'medieval_to_living',
          ],
        },
        tier: { type: 'string', enum: ['all', 'epigraphy', 'chronicle', 'ritual', 'folklore'] },
        category: {
          type: 'string',
          enum: [
            'all',
            'sacred_site',
            'capital',
            'monument',
            'inscription',
            'forest_monastery',
            'prehistory',
            'hydraulic',
          ],
        },
        district_id: { type: 'string', description: 'Optional district ASCII id (e.g. anuradhapura, kandy)' },
        limit: { type: 'integer', minimum: 1, maximum: 100 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_site_dossier',
    description:
      'Return the full bilingual dossier for a site ID, including coordinate precision, separated evidence-tier claims, and primary citations.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      required: ['site_id'],
      properties: {
        site_id: { type: 'string', description: 'ASCII site ID (e.g. lk_mihintale, lk_rajagala)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'trace_route',
    description:
      'List all verified Sri Lankan historical routes or return full ordered stops and citations for a specific route_id.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        route_id: {
          type: 'string',
          description: 'Optional route ID (omit to list all available routes)',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_aranya_and_profiles',
    description:
      'Search the 617 Arañña Senāsana directory (district/DS-level, with open coordinates where verified) or the 61 regional temple profiles.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        dataset: { type: 'string', enum: ['aranya', 'profiles'] },
        query: { type: 'string' },
        district_id: { type: 'string' },
        topic: { type: 'string', description: 'Topic filter for regional profiles (e.g. දහම් පාසල්)' },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'list_evidence_audits',
    description:
      'Return comparative Evidence Lab audits comparing modern Sri Lankan geography claims against epigraphy, chronicles, and primary texts.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        audit_id: { type: 'string', description: 'Optional audit ID to inspect a single audit' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'list_epigraphy_and_canals',
    description:
      'Return the 18 primary epigraphy & manuscript specimens (optionally filtered by script) and Sri Lanka’s 3 verified ancient hydraulic feeder cascades.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        script_query: {
          type: 'string',
          description: 'Optional script filter substring (e.g. Brahmi, Tamil, Sanskrit, Copper-Plate)',
        },
        include_canals: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
];

function handleToolCall(name, args = {}) {
  switch (name) {
    case 'atlas_overview':
      return {
        live_url: 'https://lanka-atlas.web.app/',
        repository: 'https://github.com/chamarairesh1982/lanka-atlas',
        verified: manifest.verified,
        counts: manifest.counts,
        reconciliation: districtsData.reconciliation,
        files_sha256: manifest.files,
        scope_note:
          'Curated primary-cited Sri Lankan heritage atlas separating epigraphy, chronicles, living rituals, and folklore. District/DS Arañña rows without coord_source do not assert verified GPS coordinates.',
      };

    case 'search_sites': {
      const q = (args.query || '').trim().toLowerCase();
      const era = args.era || 'all';
      const tier = args.tier || 'all';
      const category = args.category || 'all';
      const distId = args.district_id || 'all';
      const limit = Math.min(100, Math.max(1, Number(args.limit) || 25));

      const matches = sitesData.sites.filter((s) => {
        if (era !== 'all' && !s.eras.includes(era)) return false;
        if (tier !== 'all' && s.primary_tier !== tier && !s.claims.some((c) => c.tier === tier)) {
          return false;
        }
        if (category !== 'all' && s.category !== category) return false;
        if (distId !== 'all' && s.district_id !== distId) return false;
        if (!q) return true;
        const d = DISTRICT_BY_ID.get(s.district_id);
        return `${s.id} ${s.name_si} ${s.name_en} ${s.name_ta ?? ''} ${s.aliases.join(' ')} ${s.summary_si} ${s.summary_en} ${d?.name_si ?? ''} ${d?.name_en ?? ''}`
          .toLowerCase()
          .includes(q);
      });

      return {
        total_matches: matches.length,
        indexed_sites: sitesData.sites.length,
        results: matches.slice(0, limit).map((s) => ({
          id: s.id,
          name_si: s.name_si,
          name_en: s.name_en,
          ...(s.name_ta ? { name_ta: s.name_ta } : {}),
          district_id: s.district_id,
          category: s.category,
          primary_tier: s.primary_tier,
          coord_precision: s.coord_precision,
          lat: s.lat,
          lng: s.lng,
          eras: s.eras,
          claims_count: s.claims.length,
        })),
      };
    }

    case 'get_site_dossier': {
      const site = SITE_BY_ID.get(args.site_id);
      if (!site) {
        return {
          found: false,
          message: `Site '${args.site_id}' is not in the indexed ${sitesData.sites.length}-site Lanka Atlas corpus.`,
        };
      }
      return {
        found: true,
        site,
        district: DISTRICT_BY_ID.get(site.district_id) ?? null,
        share_url: `https://lanka-atlas.web.app/?site=${encodeURIComponent(site.id)}`,
      };
    }

    case 'trace_route': {
      if (!args.route_id) {
        return {
          routes: routesData.routes.map((r) => ({
            id: r.id,
            name_si: r.name_si,
            name_en: r.name_en,
            era: r.era,
            evidence_tier: r.evidence_tier,
            stops_count: r.stops.length,
            summary_en: r.summary_en,
          })),
        };
      }
      const route = routesData.routes.find((r) => r.id === args.route_id);
      if (!route) {
        return {
          found: false,
          available_route_ids: routesData.routes.map((r) => r.id),
        };
      }
      return {
        found: true,
        route,
        share_url: `https://lanka-atlas.web.app/?route=${encodeURIComponent(route.id)}`,
      };
    }

    case 'search_aranya_and_profiles': {
      const dataset = args.dataset || 'aranya';
      const q = (args.query || '').trim().toLowerCase();
      const limit = Math.min(50, Math.max(1, Number(args.limit) || 20));

      if (dataset === 'profiles') {
        const topic = (args.topic || '').trim();
        const matches = profilesData.profiles.filter((p) => {
          if (topic && !p.topics.includes(topic)) return false;
          if (!q) return true;
          return `${p.name} ${p.topics.join(' ')} ${p.resident_note ?? ''}`.toLowerCase().includes(q);
        });
        return {
          dataset: 'regional_profiles',
          snapshot_date: profilesData.snapshot_date,
          total_matches: matches.length,
          results: matches.slice(0, limit),
        };
      }

      const distId = args.district_id || 'all';
      const matches = aranyaData.entries.filter((e) => {
        if (distId !== 'all' && e.district_id !== distId) return false;
        if (!q) return true;
        return `${e.name} ${e.address} ${e.ds} ${e.balamandala}`.toLowerCase().includes(q);
      });
      return {
        dataset: 'aranya_directory',
        snapshot_date: aranyaData.snapshot_date,
        coord_status: aranyaData.coord_status,
        total_matches: matches.length,
        results: matches.slice(0, limit),
      };
    }

    case 'list_evidence_audits': {
      if (args.audit_id) {
        const audit = labData.audits.find((a) => a.id === args.audit_id);
        return audit ? { found: true, audit } : { found: false, available_ids: labData.audits.map((a) => a.id) };
      }
      return {
        intro_en: labData.intro_en,
        count: labData.audits.length,
        audits: labData.audits,
      };
    }

    case 'list_epigraphy_and_canals': {
      const sq = (args.script_query || '').trim().toLowerCase();
      const specimens = sitesData.sites
        .filter((s) => Boolean(s.epigraphy_excerpt))
        .filter((s) => !sq || `${s.epigraphy_excerpt.script_en} ${s.epigraphy_excerpt.phrase} ${s.name_en}`.toLowerCase().includes(sq))
        .map((s) => ({
          site_id: s.id,
          name_en: s.name_en,
          name_si: s.name_si,
          name_ta: s.name_ta,
          district_id: s.district_id,
          epigraphy_excerpt: s.epigraphy_excerpt,
        }));
      return {
        specimens_count: specimens.length,
        specimens,
        ...(args.include_canals !== false ? { hydraulic_canals: canalsData.canals } : {}),
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  if (method === 'notifications/initialized') return;

  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'lanka-atlas-mcp', version: '5.0.0' },
        },
      });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const payload = handleToolCall(params?.name, params?.arguments);
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        },
      });
    } else if (id !== undefined) {
      send({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: '2.0',
        id,
        error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
      });
    }
  }
});
