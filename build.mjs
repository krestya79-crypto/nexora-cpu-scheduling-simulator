import { cp, mkdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname);
const output = resolve(root, "dist");
execFileSync(process.execPath, ["--check", resolve(root, "static/app.js")], { stdio: "inherit" });
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(resolve(root, "index.html"), resolve(output, "index.html"));
await cp(resolve(root, "static"), resolve(output, "static"), { recursive: true });
console.log("NEXORA frontend build complete: dist/index.html and dist/static/app.js");
