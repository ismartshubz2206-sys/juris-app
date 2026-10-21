/**
 * JURIS — one-time data migration: local SQLite → Neon PostgreSQL.
 *
 * Safe by design:
 *   - Read-only against the SQLite file (db/custom.db by default).
 *   - Idempotent against PostgreSQL: every row is an upsert by primary key,
 *     so re-running never duplicates data or overwrites existing rows.
 *   - Never deletes anything on either side.
 *   - Never logs query contents (private conversations stay private).
 *
 * Prerequisites (see DEPLOYMENT.md):
 *   1. .env contains DATABASE_URL (Neon pooled) and DIRECT_URL (Neon direct).
 *   2. The schema exists on Neon: `npx prisma migrate deploy`.
 *   3. The Prisma client is generated: `npx prisma generate`.
 *
 * Usage:  node scripts/migrate-sqlite-to-postgres.mjs [--sqlite=path/to/custom.db]
 */

import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argIdx = process.argv.findIndex((a) => a.startsWith("--sqlite="));
const sqlitePath = path.resolve(
  root,
  argIdx === -1
    ? path.join("db", "custom.db")
    : process.argv[argIdx].slice("--sqlite=".length)
);

if (!existsSync(sqlitePath)) {
  console.error(`SQLite database not found: ${sqlitePath}`);
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error(
    "DATABASE_URL is not set. Fill .env with your Neon pooled connection first (see DEPLOYMENT.md)."
  );
  process.exit(1);
}

// Prisma's SQLite connector stored DateTime values as epoch-milliseconds.
function toDate(value) {
  if (value == null) return null;
  if (value instanceof Date) return value;
  if (typeof value === "number") return new Date(value);
  const s = String(value);
  return new Date(/^\d+$/.test(s) ? Number(s) : s);
}

const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
const prisma = new PrismaClient({ log: ["error"] });

const rows = (table) => sqlite.prepare(`SELECT * FROM "${table}"`).all();
const summary = {};

async function migrateCount(table, label, upsert) {
  let count = 0;
  for (const row of rows(table)) {
    await upsert(row);
    count++;
  }
  summary[label] = `${count} row${count === 1 ? "" : "s"} upserted`;
}

try {
  // Parents first (messages reference conversations).
  await migrateCount("Conversation", "Conversation", async (r) => {
    await prisma.conversation.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        title: r.title,
        mode: r.mode,
        subject: r.subject ?? null,
        marks: r.marks ?? null,
        createdAt: toDate(r.createdAt) ?? new Date(),
        updatedAt: toDate(r.updatedAt) ?? new Date(),
      },
      update: {},
    });
  });

  await migrateCount("Message", "Message", async (r) => {
    await prisma.message.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        conversationId: r.conversationId,
        role: r.role,
        content: r.content,
        isDemo: Boolean(r.isDemo),
        createdAt: toDate(r.createdAt) ?? new Date(),
      },
      update: {},
    });
  });

  await migrateCount("SubjectSelection", "SubjectSelection", async (r) => {
    await prisma.subjectSelection.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        subject: r.subject,
        selectedAt: toDate(r.selectedAt) ?? new Date(),
      },
      update: {},
    });
  });

  await migrateCount("TopicProgress", "TopicProgress", async (r) => {
    await prisma.topicProgress.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        subject: r.subject,
        title: r.title,
        status: r.status ?? "learning",
        createdAt: toDate(r.createdAt) ?? new Date(),
        updatedAt: toDate(r.updatedAt) ?? new Date(),
      },
      update: {},
    });
  });

  await migrateCount("QuizResult", "QuizResult", async (r) => {
    await prisma.quizResult.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        subject: r.subject ?? null,
        topic: r.topic ?? null,
        total: r.total,
        correct: r.correct,
        createdAt: toDate(r.createdAt) ?? new Date(),
      },
      update: {},
    });
  });

  await migrateCount("Note", "Note", async (r) => {
    await prisma.note.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        title: r.title,
        content: r.content,
        kind: r.kind ?? "saved",
        createdAt: toDate(r.createdAt) ?? new Date(),
      },
      update: {},
    });
  });

  await migrateCount("AppSetting", "AppSetting", async (r) => {
    await prisma.appSetting.upsert({
      where: { key: r.key },
      create: { key: r.key, value: r.value },
      update: {},
    });
  });

  console.log("Migration complete — summary:");
  for (const [label, result] of Object.entries(summary)) {
    console.log(`  ${label.padEnd(18)} ${result}`);
  }
  console.log("The SQLite file was only read; the backup copy in db\\ is untouched.");
} catch (err) {
  console.error("Migration failed (no data was deleted):", err?.message ?? err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
  sqlite.close();
}
