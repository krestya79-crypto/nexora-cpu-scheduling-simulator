import { cp, mkdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { readFile, writeFile } from "node:fs/promises";

const root = resolve(import.meta.dirname);
const output = resolve(root, "dist");
execFileSync(process.execPath, ["--check", resolve(root, "static/app.js")], { stdio: "inherit" });
const apiBase = (process.env.NEXORA_API_BASE || "").trim().replace(/\/$/, "");
if (apiBase && !/^https?:\/\//i.test(apiBase)) {
  throw new Error("NEXORA_API_BASE must be an absolute http(s) URL.");
}
await rm(output, { recursive: true, force: true });
await mkdir(resolve(output, "static"), { recursive: true });
await cp(resolve(root, "index.html"), resolve(output, "index.html"));
await cp(resolve(root, "static/app.js"), resolve(output, "static/app.js"));
const builtScript = resolve(output, "static/app.js");
const appSource = await readFile(builtScript, "utf8");
await writeFile(builtScript, appSource.replace('window.NEXORA_API_BASE || ""', JSON.stringify(apiBase)));
console.log("NEXORA frontend build complete: dist/index.html and dist/static/app.js");
