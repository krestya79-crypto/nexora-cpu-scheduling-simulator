import { cp, mkdir, rm, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname);
const output = resolve(root, "dist");
execFileSync(process.execPath, ["--check", resolve(root, "static/app.js")], { stdio: "inherit" });
const apiBase = (process.env.NEXORA_API_BASE || "").trim().replace(/\/$/, "");
const basePathInput = (process.env.NEXORA_BASE_PATH || "").trim();
const basePath = basePathInput ? `/${basePathInput.replace(/^\/+|\/+$/g, "")}/` : "/";
const pagesMode = process.env.NEXORA_PAGES_MODE === "true";
if (apiBase && !/^https?:\/\//i.test(apiBase)) {
  throw new Error("NEXORA_API_BASE must be an absolute http(s) URL.");
}
if (basePathInput.includes("..")) throw new Error("NEXORA_BASE_PATH must not contain '..'.");
await rm(output, { recursive: true, force: true });
await mkdir(resolve(output, "static"), { recursive: true });
await cp(resolve(root, "index.html"), resolve(output, "index.html"));
await cp(resolve(root, "static/app.js"), resolve(output, "static/app.js"));
const builtScript = resolve(output, "static/app.js");
const appSource = await readFile(builtScript, "utf8");
const configuredScript = appSource
  .replace('window.NEXORA_API_BASE || ""', JSON.stringify(apiBase))
  .replace('window.NEXORA_PAGES_MODE === true', String(pagesMode));
await writeFile(builtScript, configuredScript);
const builtPage = resolve(output, "index.html");
const pageSource = await readFile(builtPage, "utf8");
await writeFile(builtPage, pageSource.replace('src="/static/app.js"', `src="${basePath}static/app.js"`));
await writeFile(resolve(output, ".nojekyll"), "");
console.log("NEXORA frontend build complete: dist/index.html and dist/static/app.js");
