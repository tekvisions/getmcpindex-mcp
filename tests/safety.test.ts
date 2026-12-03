import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const srcDir = fileURLToPath(new URL("../src", import.meta.url));
const files = readdirSync(srcDir).filter((f) => f.endsWith(".ts"));
const read = (f: string) => readFileSync(join(srcDir, f), "utf8");

describe("static read-only guarantees", () => {
  it("has source files", () => expect(files.length).toBeGreaterThan(5));

  it("never writes to the filesystem or spawns processes", () => {
    const banned = /\b(writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|mkdir|mkdirSync|rmSync|unlink|unlinkSync|renameSync|copyFile|truncate|chmod|execSync|execFile|spawn|spawnSync|fork)\s*\(|child_process|node:fs\/promises|from "node:fs"|from 'node:fs'|require\(["']fs/;
    for (const f of files) expect(read(f), f).not.toMatch(banned);
  });

  it("only http.ts calls fetch and only against the fixed origin", () => {
    for (const f of files) {
      const src = read(f);
      if (f === "http.ts") continue;
      expect(src, f).not.toMatch(/\bfetch\s*\(/);
      expect(src, f).not.toMatch(/XMLHttpRequest|from "undici"|axios|node:https"/);
      if (f !== "http-server.ts") expect(src, f).not.toMatch(/node:http"/);
    }
    expect(read("constants.ts")).toContain('"https://getmcpindex.com"');
    const origins = new Set(files.flatMap((f) => read(f).match(/https?:\/\/[a-z0-9.-]+/gi) ?? []).map((u) => u.toLowerCase()));
    // only the site itself, plus doc/example hosts that are never fetched
    for (const o of origins) {
      expect(["https://getmcpindex.com", "https://github.com", "https://mcp.getmcpindex.com", "http://127.0.0.1", "https://x.example", "http://localhost", "https://registry.npmjs.org"].some((ok) => o.startsWith(ok)), o).toBe(true);
    }
  });

  it("does not read environment variables that could redirect the origin", () => {
    for (const f of files) expect(read(f), f).not.toMatch(/process\.env\.(GETMCPINDEX_(BASE|URL|ORIGIN|HOST)|BASE_URL)/);
  });
});
