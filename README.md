# getmcpindex-mcp

[![npm](https://img.shields.io/npm/v/getmcpindex-mcp)](https://www.npmjs.com/package/getmcpindex-mcp)
[![license](https://img.shields.io/npm/l/getmcpindex-mcp)](LICENSE)
[![tekvisions/getmcpindex-mcp MCP server](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp/badges/score.svg)](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/tekvisions/getmcpindex-mcp)
[![M8ven Score](https://m8ven.ai/badge/mcp/tekvisions-getmcpindex-mcp-wed889?v=4d9843e77144ba03c9f73a768e632eeb)](https://m8ven.ai/mcp/tekvisions-getmcpindex-mcp-wed889?s=readme)

**Ask your AI assistant to find and install MCP servers.** `getmcpindex-mcp` is a small, strictly read-only
[Model Context Protocol](https://modelcontextprotocol.io) server that searches the live catalog at
[**getmcpindex.com**](https://getmcpindex.com) — 35,000+ servers from the official MCP registry that were
updated in the last 30 days — and returns ready-to-paste install commands for your AI app.

More on the site: [best MCP servers](https://getmcpindex.com/best-mcp-servers/) · [MCP config JSON guide](https://getmcpindex.com/guides/mcp-config-json/)

> "Find me a Postgres MCP server and give me the Cursor config."  →  `search_mcp_servers` → `get_install_command`

## Install

Pick your app. Each is a single command (needs Node.js 20+).

| App | One-liner |
| --- | --- |
| **Claude Code** | `claude mcp add --transport stdio getmcpindex -- npx -y getmcpindex-mcp` |
| **Codex** | `codex mcp add getmcpindex -- npx -y getmcpindex-mcp` |
| **Gemini CLI** | `gemini mcp add getmcpindex npx -y getmcpindex-mcp` |
| **Cursor** | add to `.cursor/mcp.json` (or `~/.cursor/mcp.json`), see below |
| **Claude Desktop** | add to `claude_desktop_config.json`, see below |

**Cursor / Claude Desktop** (`mcpServers` JSON):

```json
{
  "mcpServers": {
    "getmcpindex": {
      "command": "npx",
      "args": ["-y", "getmcpindex-mcp"]
    }
  }
}
```

**Codex** (`~/.codex/config.toml`) if you prefer a file:

```toml
[mcp_servers.getmcpindex]
command = "npx"
args = ["-y", "getmcpindex-mcp"]
```

**ChatGPT** and other web clients need a hosted URL. Use the Streamable HTTP entry point (below) behind your own domain.

## Tools

All three tools are read-only (`readOnlyHint: true`), idempotent, and validated with strict schemas.

| Tool | Arguments | Returns |
| --- | --- | --- |
| `search_mcp_servers` | `query` (required), `client?`, `transport?` (`local`\|`remote`), `category?`, `limit?` (1–25, default 10) | Ranked matches: slug, title, description, category, transport, package registries, GitHub stars, canonical URL |
| `get_mcp_server` | `slug` | Full metadata: description, version, repo, website, license, stars/forks, weekly npm installs, declared auth needs, remote endpoint, canonical URL `https://getmcpindex.com/s/<slug>/` |
| `get_install_command` | `slug`, `client` (`claude-code`\|`cursor`\|`codex`\|`chatgpt`\|`claude-desktop`\|`gemini`) | Ready-to-paste CLI command or `mcp.json` / TOML snippet for that app |

Example session:

```text
search_mcp_servers { "query": "playwright", "limit": 3 }
get_install_command { "slug": "io-github-microsoft-playwright-mcp", "client": "claude-code" }
→ claude mcp add --transport stdio playwright-mcp -- npx -y @playwright/mcp
```

Install snippets are the ones published on each server's page at getmcpindex.com. They come from the publisher's
registry entry and have **not** been run or tested; check required secrets and permissions before using them.

## Remote (Streamable HTTP) mode

```bash
npx -y -p getmcpindex-mcp getmcpindex-mcp-http      # POST http://127.0.0.1:3000/mcp
PORT=8080 HOST=0.0.0.0 npx -y -p getmcpindex-mcp getmcpindex-mcp-http
```

Stateless (no sessions), JSON responses, `GET /healthz`, 1 MB request cap, CORS `*`. Deploy anywhere that runs Node
(see the `Dockerfile`) and put it behind your platform's TLS and rate limiting. Remote directories such as
`awesome-remote-mcp-servers` list the public `https://<your-host>/mcp` URL.

## How it works and what it will never do

- Data source: `https://getmcpindex.com/api/search` when live, otherwise the public catalog
  `https://getmcpindex.com/data.json` (downloaded once, cached in memory for 15 minutes) and the per-server pages
  `https://getmcpindex.com/s/<slug>`.
- **Only `https://getmcpindex.com/*` is ever contacted.** The origin is a constant, not configurable. Requests are `GET`
  only, no cookies, same-origin redirects only, 10 s timeouts (45 s for the catalog), and size caps.
- **No filesystem writes, no child processes, no secrets.** Slugs are validated before use, and install snippets are only
  generated from allow-listed package identifiers.
- Facts are publisher declarations from the official registry, not a safety review.

## Glama listing

Browse the server's tools, check its quality score and try it online with [MCP Inspector](https://glama.ai/mcp/inspector) on its
[Glama page](https://glama.ai/mcp/servers/tekvisions/getmcpindex-mcp).

## Develop

```bash
npm install
npm test            # unit tests, offline
npm run build
npm run test:e2e    # spawns dist/cli.js and speaks real MCP over stdio
npm run test:live   # same, but calls the live getmcpindex.com
npm run smoke       # prints live initialize / tools/list / tools/call output
```

## License

MIT © Kymata Labs. Data © its publishers via the official MCP registry; attribution to
[getmcpindex.com](https://getmcpindex.com) appreciated.
