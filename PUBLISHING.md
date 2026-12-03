# Publishing checklist (do not run until Niko says go)

Everything below is **not done yet**. Names: npm `getmcpindex-mcp` (verified available on 2026-12-03),
MCP Registry `io.github.tekvisions/getmcpindex-mcp`.

## One-time prerequisites

1. Create the empty public repo `tekvisions/getmcpindex-mcp` on GitHub.
2. `npm login` as the account that will own `getmcpindex-mcp` (2FA on).
3. Install the registry CLI: `brew install mcp-publisher` (or download from <https://github.com/modelcontextprotocol/registry/releases>).

## Release in six commands

```bash
cd /workspace/getmcpindex-mcp
npm ci && npm run typecheck && npm test && npm run test:live      # gate: all green
git remote add origin git@github.com:tekvisions/getmcpindex-mcp.git
git add -A && git commit -m "getmcpindex-mcp 0.1.0" && git push -u origin HEAD
npm publish --access public                                       # runs prepublishOnly (typecheck + tests + build)
mcp-publisher login github && mcp-publisher publish               # reads ./server.json; package.json already has mcpName
```

Then add the server at <https://glama.ai/mcp/servers> (claim `tekvisions/getmcpindex-mcp`), wait for the badge to resolve,
and open the awesome-list PRs from `AWESOME-PRS.md` in the order listed there.

## Remote (Streamable HTTP) build

```bash
docker build -t getmcpindex-mcp . && docker run --rm -p 8080:8080 getmcpindex-mcp   # POST http://localhost:8080/mcp
```

Deploy the image to any host (Fly.io, Railway, Cloud Run) at `mcp.getmcpindex.com`, add edge rate limiting, then list it as a
Glama connector. To also advertise it in the registry add this to `server.json` after it is live:

```json
"remotes": [{ "type": "streamable-http", "url": "https://mcp.getmcpindex.com/mcp" }]
```

## Version bumps

Keep `package.json` `version`, `server.json` `version` (both places) and `src/constants.ts` `VERSION` identical; `npm test` fails if they drift.
