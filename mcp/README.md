# Lanka Atlas MCP Server (`lanka-atlas-mcp`)

A zero-dependency, read-only **Model Context Protocol (MCP)** stdio server exposing verified Lanka Atlas geographic, epigraphic, chronicle, hydraulic, prehistory, and directory datasets with primary citations.

## Supported Read-Only Tools

| Tool | Purpose |
| --- | --- |
| `atlas_overview` | Returns verified counts, SHA-256 manifest, live URL, and explicit scope boundaries. |
| `search_sites` | Bilingual search across all 60 verified Sri Lankan sites by query, era, evidence tier, category, or district. |
| `get_site_dossier` | Full site metadata, coordinate precision, claims separated by tier, and primary citations. |
| `trace_route` | Inspect all 6 primary-source historical routes (37 stops) and per-stop receipts. |
| `search_aranya_and_profiles` | Search the 617 Arañña Senāsana directory (district/DS-level) or the 61 regional temple profiles. |
| `list_evidence_audits` | Retrieve the 6 comparative Evidence Lab audits with primary sources and confirmation criteria. |

## Connect Locally (Node 22+, Zero Dependencies)

```sh
claude mcp add --transport stdio --scope user lanka-atlas -- node "/absolute/path/to/lanka-atlas/mcp/server.mjs"
codex mcp add lanka-atlas -- node "/absolute/path/to/lanka-atlas/mcp/server.mjs"
```
