import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.resolve(__dirname, '..', 'mcp', 'server.mjs');

function callMcp(requests: object[]): Promise<Record<string, unknown>[]> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] });
    const responses: Record<string, unknown>[] = [];
    let buffer = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.trim()) responses.push(JSON.parse(line));
      }
      if (responses.length >= requests.length) {
        child.stdin.end();
      }
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0 && responses.length < requests.length) {
        reject(new Error(`MCP exited ${code}: ${stderr}`));
      } else {
        resolve(responses);
      }
    });

    for (const req of requests) {
      child.stdin.write(JSON.stringify(req) + '\n');
    }
  });
}

describe('Lanka Atlas read-only MCP stdio server', () => {
  it('initializes, lists 7 read-only tools, and returns grounded JSON payloads', async () => {
    const res = await callMcp([
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'atlas_overview', arguments: {} } },
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'search_sites', arguments: { era: 'prehistory' } },
      },
      {
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: { name: 'get_site_dossier', arguments: { site_id: 'lk_rajagala' } },
      },
      {
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: { name: 'trace_route', arguments: { route_id: 'route_hydraulic_civilization' } },
      },
      {
        jsonrpc: '2.0',
        id: 7,
        method: 'tools/call',
        params: { name: 'search_aranya_and_profiles', arguments: { dataset: 'profiles', limit: 5 } },
      },
      {
        jsonrpc: '2.0',
        id: 8,
        method: 'tools/call',
        params: { name: 'list_evidence_audits', arguments: {} },
      },
      {
        jsonrpc: '2.0',
        id: 9,
        method: 'tools/call',
        params: { name: 'list_epigraphy_and_canals', arguments: {} },
      },
    ]);

    assert.equal(res.length, 9);
    const listResult = res[1].result as { tools: Array<{ name: string; annotations: { readOnlyHint: boolean } }> };
    assert.equal(listResult.tools.length, 7);
    assert.ok(listResult.tools.every((t) => t.annotations.readOnlyHint === true));

    const parseTool = (idx: number) =>
      JSON.parse(((res[idx].result as { content: Array<{ text: string }> }).content[0]).text);

    const overview = parseTool(2);
    assert.equal(overview.counts.sites, 100);
    assert.equal(overview.counts.routes, 9);
    assert.equal(overview.counts.epigraphy_specimens, 18);
    assert.equal(overview.counts.hydraulic_canals, 3);

    const prehistory = parseTool(3);
    assert.equal(prehistory.total_matches, 7);

    const dossier = parseTool(4);
    assert.equal(dossier.found, true);
    assert.equal(dossier.site.id, 'lk_rajagala');

    const route = parseTool(5);
    assert.equal(route.found, true);
    assert.equal(route.route.stops.length, 8);

    const profiles = parseTool(6);
    assert.equal(profiles.total_matches, 61);
    assert.equal(profiles.results.length, 5);

    const audits = parseTool(7);
    assert.equal(audits.count, 6);

    const epiCanals = parseTool(8);
    assert.equal(epiCanals.specimens_count, 18);
    assert.equal(epiCanals.hydraulic_canals.length, 3);
  });

  it('verifies Cloudflare Worker HTTP MCP fetch handler responds to health and tools/list', async () => {
    const workerSpec = '../worker/mcp-worker.mjs';
    const workerMod = (await import(workerSpec)) as {
      default: { fetch: (req: Request) => Promise<Response> };
    };
    const worker = workerMod.default;
    const healthRes = await worker.fetch(new Request('https://mcp.lanka-atlas.test/health'));
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string; counts: { sites: number; routes: number } };
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.counts.sites, 100);
    assert.equal(healthJson.counts.routes, 9);

    const listRes = await worker.fetch(
      new Request('https://mcp.lanka-atlas.test/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
      }),
    );
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as { result: { tools: Array<{ name: string }> } };
    assert.equal(listJson.result.tools.length, 7);
  });
});
