import { randomUUID } from "crypto";
import type { ChangeAction, ChangeLogEntry, FieldChange } from "./changelog-types";
import { getDb, readyDb } from "./db";
import type { LedgerEntry, LedgerInput } from "./types";

export type { ChangeAction, ChangeLogEntry, FieldChange } from "./changelog-types";

const MAX_LOGS = 800;

const LEDGER_LABELS: Record<keyof LedgerInput, string> = {
  date: "Date",
  propertyRent: "Property rent/brokerages",
  propertyPaymentDescription: "Property description",
  fertilizerCost: "Fertilizer cost",
  fertilizerRemarks: "Fertilizer remarks",
  totalLabourCost: "Labour cost",
  numberOfLabours: "Number of labours",
  labourDescription: "Labour description",
  transportationCost: "Transportation cost",
  transportationDescription: "Transportation description",
  equipmentCost: "Equipment cost",
  equipmentDescription: "Equipment description",
  spicesQuantityKg: "Spices quantity (kg)",
  spicesType: "Spices type",
  spicesPrice: "Spices price",
};

type LogRow = {
  id: string;
  at: string;
  actor_id: string;
  actor_name: string;
  actor_role: "admin" | "partner";
  action: ChangeAction;
  entity: "ledger" | "user";
  entity_id: string;
  summary: string;
  changes: string;
};

function fromRow(row: LogRow): ChangeLogEntry {
  let changes: FieldChange[] = [];
  try {
    changes = JSON.parse(row.changes || "[]") as FieldChange[];
  } catch {
    changes = [];
  }
  return {
    id: row.id,
    at: row.at,
    actorId: row.actor_id,
    actorName: row.actor_name,
    actorRole: row.actor_role,
    action: row.action,
    entity: row.entity,
    entityId: row.entity_id,
    summary: row.summary,
    changes,
  };
}

export async function listChangelog() {
  await readyDb();
  const result = await getDb().execute({
    sql: "SELECT * FROM changelog ORDER BY at DESC LIMIT ?",
    args: [MAX_LOGS],
  });
  return result.rows.map((row) => fromRow(row as unknown as LogRow));
}

export async function recordChange(input: Omit<ChangeLogEntry, "id" | "at">) {
  await readyDb();
  const db = getDb();
  await db.execute({
    sql: `
      INSERT INTO changelog (
        id, at, actor_id, actor_name, actor_role, action, entity, entity_id, summary, changes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      randomUUID(),
      new Date().toISOString(),
      input.actorId,
      input.actorName,
      input.actorRole,
      input.action,
      input.entity,
      input.entityId,
      input.summary,
      JSON.stringify(input.changes),
    ],
  });
  const extra = await db.execute({
    sql: "SELECT id FROM changelog ORDER BY at DESC LIMIT -1 OFFSET ?",
    args: [MAX_LOGS],
  });
  const ids = extra.rows.map((row) => String(row.id));
  if (ids.length > 0) {
    const placeholders = ids.map(() => "?").join(",");
    await db.execute({
      sql: `DELETE FROM changelog WHERE id IN (${placeholders})`,
      args: ids,
    });
  }
}

function display(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

export function ledgerDiff(before: LedgerEntry | null, after: LedgerInput): FieldChange[] {
  const keys = Object.keys(LEDGER_LABELS) as (keyof LedgerInput)[];
  return keys
    .map((key) => {
      const from = before ? display(before[key]) : "—";
      const to = display(after[key]);
      if (from === to) return null;
      return { field: LEDGER_LABELS[key], from, to };
    })
    .filter((item): item is FieldChange => item !== null);
}

export function ledgerSummary(action: ChangeAction, date: string) {
  if (action === "created") return `Created ledger entry for ${date}`;
  if (action === "updated") return `Updated ledger entry for ${date}`;
  return `Deleted ledger entry for ${date}`;
}
