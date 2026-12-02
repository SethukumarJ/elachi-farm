import { mkdirSync } from "fs";
import path from "path";
import { createClient, type Client } from "@libsql/client";

declare global {
  var __elachiDb: Client | undefined;
  var __elachiSchema: Promise<void> | undefined;
}

function databaseUrl() {
  return (
    process.env.TURSO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    "file:data/farm.db"
  );
}

function createDb() {
  let url = databaseUrl();
  if (process.env.VERCEL) {
    if (url.startsWith("file:")) url = "file:/tmp/farm.db";
  } else if (url.startsWith("file:")) {
    mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  }
  return createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
}

export function getDb() {
  if (!globalThis.__elachiDb) {
    globalThis.__elachiDb = createDb();
  }
  return globalThis.__elachiDb;
}

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ledger (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    property_rent REAL NOT NULL DEFAULT 0,
    property_payment_description TEXT NOT NULL DEFAULT '',
    fertilizer_cost REAL NOT NULL DEFAULT 0,
    fertilizer_remarks TEXT NOT NULL DEFAULT '',
    total_labour_cost REAL NOT NULL DEFAULT 0,
    number_of_labours REAL NOT NULL DEFAULT 0,
    labour_description TEXT NOT NULL DEFAULT '',
    transportation_cost REAL NOT NULL DEFAULT 0,
    transportation_description TEXT NOT NULL DEFAULT '',
    equipment_cost REAL NOT NULL DEFAULT 0,
    equipment_description TEXT NOT NULL DEFAULT '',
    spices_quantity_kg REAL NOT NULL DEFAULT 0,
    spices_type TEXT NOT NULL DEFAULT '',
    spices_price REAL NOT NULL DEFAULT 0,
    created_by_id TEXT NOT NULL DEFAULT 'system',
    created_by_name TEXT NOT NULL DEFAULT 'System',
    updated_by_id TEXT NOT NULL DEFAULT 'system',
    updated_by_name TEXT NOT NULL DEFAULT 'System',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS changelog (
    id TEXT PRIMARY KEY,
    at TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    summary TEXT NOT NULL,
    changes TEXT NOT NULL DEFAULT '[]'
  )`,
  `CREATE TABLE IF NOT EXISTS bills (
    id TEXT PRIMARY KEY,
    entry_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL DEFAULT 0,
    data_base64 TEXT NOT NULL,
    created_by_id TEXT NOT NULL DEFAULT 'system',
    created_by_name TEXT NOT NULL DEFAULT 'System',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ledger_date ON ledger (date)`,
  `CREATE INDEX IF NOT EXISTS idx_changelog_at ON changelog (at)`,
  `CREATE INDEX IF NOT EXISTS idx_bills_entry_id ON bills (entry_id)`,
];

export async function readyDb() {
  if (!globalThis.__elachiSchema) {
    globalThis.__elachiSchema = (async () => {
      const db = getDb();
      for (const sql of STATEMENTS) {
        await db.execute(sql);
      }
    })().catch((error) => {
      globalThis.__elachiSchema = undefined;
      throw error;
    });
  }
  await globalThis.__elachiSchema;
}
