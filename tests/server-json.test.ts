import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import AjvModule from "ajv";
import addFormatsModule from "ajv-formats";

const Ajv = ((AjvModule as any).default ?? AjvModule) as typeof AjvModule.default;
const addFormats = ((addFormatsModule as any).default ?? addFormatsModule) as typeof addFormatsModule.default;
import { fixture } from "./helpers.js";

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const server = JSON.parse(readFileSync(root("server.json"), "utf8"));
const pkg = JSON.parse(readFileSync(root("package.json"), "utf8"));

describe("registry metadata", () => {
  it("server.json validates against the official MCP Registry schema", () => {
    const ajv = new Ajv({ strict: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(fixture("server.schema.json")));
    const ok = validate(server);
    expect(validate.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });

  it("server.json matches package.json (name, version, npm identifier, mcpName)", () => {
    expect(server.name).toBe(pkg.mcpName);
    expect(server.name).toMatch(/^io\.github\.tekvisions\//);
    expect(server.version).toBe(pkg.version);
    const npm = server.packages.find((p: any) => p.registryType === "npm");
    expect(npm.identifier).toBe(pkg.name);
    expect(npm.version).toBe(pkg.version);
    expect(npm.transport.type).toBe("stdio");
    expect(server.description.length).toBeLessThanOrEqual(100);
    expect(server.repository.url).toBe("https://github.com/tekvisions/getmcpindex-mcp");
  });

  it("package.json is publish-ready", () => {
    expect(pkg.bin["getmcpindex-mcp"]).toBe("./dist/cli.js");
    expect(pkg.license).toBe("MIT");
    expect(pkg.repository.url).toContain("github.com/tekvisions/getmcpindex-mcp");
    expect(pkg.keywords).toEqual(expect.arrayContaining(["mcp", "model-context-protocol"]));
    expect(pkg.files).toContain("dist");
  });

  it("README documents every client and the badge placeholder", () => {
    const readme = readFileSync(root("README.md"), "utf8");
    for (const s of ["claude mcp add", "cursor", "codex mcp add", "claude_desktop_config.json", "glama.ai", "npx -y getmcpindex-mcp"]) expect(readme.toLowerCase()).toContain(s.toLowerCase());
  });

  it("AWESOME-PRS.md covers all six lists", () => {
    const t = readFileSync(root("AWESOME-PRS.md"), "utf8");
    for (const r of ["punkpeye/awesome-mcp-servers", "punkpeye/awesome-remote-mcp-servers", "TensorBlock/awesome-mcp-servers", "YuzeHao2023/Awesome-MCP-Servers", "MobinX/awesome-mcp-list", "jaw9c/awesome-remote-mcp-servers"]) expect(t).toContain(r);
  });
});
