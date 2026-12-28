# Lanka Atlas MCP Server (`lanka-atlas-mcp`)

A zero-dependency, read-only **Model Context Protocol (MCP)** server — available both as a **live public HTTPS Cloudflare Worker** and as a **local stdio server** — exposing verified Lanka Atlas geographic, epigraphic, chronicle, hydraulic, prehistory, and directory datasets with primary citations.

- **Live Public HTTPS MCP Endpoint:** `https://lanka-atlas-mcp.chamara-iresh.workers.dev/api/mcp`
- **Health Check:** https://lanka-atlas-mcp.chamara-iresh.workers.dev/health

## Supported Read-Only Tools (7)

| Tool | Purpose |
| --- | --- |
| `atlas_overview` | Returns verified counts, SHA-256 manifest, live URL, and explicit scope boundaries. |
| `search_sites` | Trilingual (Sinhala/Tamil/English) search across all 100 verified Sri Lankan sites by query, era, evidence tier, category, or district. |
| `get_site_dossier` | Full site metadata, coordinate precision, claims separated by tier, and primary citations. |
| `trace_route` | Inspect all 9 primary-source historical routes (62 stops) and per-stop receipts. |
| `search_aranya_and_profiles` | Search the 617 Arañña Senāsana directory (district/DS-level) or the 61 regional temple profiles. |
| `list_evidence_audits` | Retrieve the 6 comparative Evidence Lab audits with primary sources and confirmation criteria. |
| `list_epigraphy_and_canals` | Retrieve the 18 primary epigraphy/manuscript specimens (filterable by script) and 3 ancient hydraulic feeder cascades. |

## Connect to Live Public HTTPS Endpoint (No Local Install)

```sh
claude mcp add --transport http lanka-atlas https://lanka-atlas-mcp.chamara-iresh.workers.dev/api/mcp
```

## Or Connect Locally via Stdio (Node 22+, Zero Dependencies)

```sh
claude mcp add --transport stdio --scope user lanka-atlas -- node "/absolute/path/to/lanka-atlas/mcp/server.mjs"
codex mcp add lanka-atlas -- node "/absolute/path/to/lanka-atlas/mcp/server.mjs"
```
