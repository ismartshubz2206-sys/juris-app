/**
 * Deployment invariants for the Vercel + Neon PostgreSQL target:
 *   - Postgres schema with pooled + direct URLs and a safe baseline migration
 *   - Vercel-compatible build scripts (no Unix-only commands)
 *   - serverless-safe route limits and rate limiting wired into AI routes
 *   - secrets excluded from Git, example file committed with placeholders only
 *   - helper scripts for data migration and pointing the APK at production
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => readFileSync(path.join(ROOT, ...p), "utf8");

test("Prisma targets PostgreSQL (Neon) with pooled + direct URLs", () => {
  const schema = read("prisma/schema.prisma");
  assert.match(schema, /provider\s*=\s*"postgresql"/, "datasource must be postgresql");
  assert.match(schema, /url\s*=\s*env\("DATABASE_URL"\)/, "runtime uses DATABASE_URL");
  assert.match(schema, /directUrl\s*=\s*env\("DIRECT_URL"\)/, "migrations use DIRECT_URL");
  assert.match(schema, /binaryTargets\s*=\s*\["native"\]/,
    "native target only — Vercel regenerates for its own runtime during build");

  const lock = read("prisma/migrations/migration_lock.toml");
  assert.match(lock, /provider\s*=\s*"postgresql"/, "migration lock is postgres");
});

test("a safe, explicit baseline migration exists for initial deployment", () => {
  const dir = "prisma/migrations/20261021000000_init";
  assert.ok(existsSync(path.join(ROOT, dir, "migration.sql")), "baseline migration exists");
  const sql = read(dir, "migration.sql");
  for (const table of [
    "Conversation", "Message", "SubjectSelection", "TopicProgress",
    "QuizResult", "Note", "AppSetting",
  ]) {
    assert.ok(sql.includes(`CREATE TABLE "${table}"`), `${table} is created`);
  }
  assert.ok(!/DROP TABLE/i.test(sql), "baseline must not contain destructive statements");
});

test("build scripts are portable and Vercel-compatible", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.scripts.build, "prisma generate && next build",
    "`vercel build` must regenerate the client then build — no Unix-only cp commands");
  assert.equal(pkg.scripts.postinstall, "prisma generate", "postinstall generates the Prisma client");
  assert.ok(pkg.scripts["build:standalone"], "self-hosting has its own standalone build");
  assert.ok(!pkg.scripts.build.includes("cp -r"), "no Unix-only copy in the main build");
  assert.ok(!pkg.scripts["db:push"].includes("--accept-data-loss"),
    "db:push must not auto-accept destructive schema changes");
});

test("next.config only produces standalone output for self-hosting", () => {
  const cfg = read("next.config.ts");
  assert.match(cfg, /process\.env\.VERCEL/, "standalone output must be skipped on Vercel");
});

test("AI routes fit serverless limits and are rate-limited", () => {
  const chat = read("src/app/api/chat/route.ts");
  const quiz = read("src/app/api/quiz/route.ts");
  for (const [name, src] of [["chat", chat], ["quiz", quiz]]) {
    assert.match(src, /maxDuration = 60/, `${name}: fits the Vercel Hobby 60 s cap`);
    assert.match(src, /checkRateLimit\(/, `${name}: rate limiter is wired in`);
    assert.match(src, /Retry-After/, `${name}: denials include a Retry-After header`);
  }
});

test("production logging never prints private query contents", () => {
  const db = read("src/lib/db.ts");
  assert.match(
    db,
    /NODE_ENV === 'production' \? \['error'\]/,
    "only errors are logged in production — no query logging"
  );
});

test(".env.example documents all four required variables with placeholders only", () => {
  const example = read(".env.example");
  for (const key of ["DATABASE_URL=", "DIRECT_URL=", "GEMINI_API_KEY=", "GEMINI_MODEL="]) {
    assert.ok(example.includes(key), `${key} documented`);
  }
  assert.ok(!example.includes("AQ."), "no real key material in the example file");
  assert.match(example, /pgbouncer=true/, "pooled URL guidance mentions pgbouncer");
});

test("Git keeps secrets out but commits the example file", () => {
  const gi = read(".gitignore");
  assert.match(gi, /^\.env\*$/m, ".env files are ignored");
  assert.match(gi, /^!\.env\.example$/m, ".env.example is committed");
  assert.match(gi, /^\/\.build-info\/$/m, "local build toolchain is ignored");
  assert.match(gi, /^\/db\/$/m, "SQLite databases/backups are ignored");
  assert.match(gi, /^\/android-output\/$/m, "APK binaries are ignored");
  assert.match(gi, /^node_modules$/m, "dependencies are ignored");
  assert.match(gi, /^\.vercel$/m, "Vercel local directory is ignored");
});

test("deployment helper scripts exist", () => {
  assert.ok(existsSync(path.join(ROOT, "scripts/migrate-sqlite-to-postgres.mjs")));
  assert.ok(existsSync(path.join(ROOT, "scripts/point-apk-at-production.mjs")));
  assert.ok(existsSync(path.join(ROOT, "scripts/copy-standalone.mjs")));
  assert.ok(existsSync(path.join(ROOT, "DEPLOYMENT.md")), "step-by-step guide is committed");
});
