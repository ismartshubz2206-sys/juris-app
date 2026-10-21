// Copies the static assets into the standalone build so it can be served
// locally (self-hosting). Used by `npm run build:standalone` — Vercel does its
// own deployment output and never runs this script.
import { cpSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

const jobs = [
  [path.join(root, ".next", "static"), path.join(standalone, ".next", "static")],
  [path.join(root, "public"), path.join(standalone, "public")],
];

for (const [src, dest] of jobs) {
  if (!existsSync(src)) {
    console.error("Missing source (run `next build` first):", src);
    process.exit(1);
  }
  mkdirSync(path.dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log("Copied", path.relative(root, src), "->", path.relative(root, dest));
}
console.log("Standalone build assembled at", standalone);
