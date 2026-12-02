import { randomUUID } from "crypto";
import { deleteBillsForEntry, listBillsForEntry, listBillsMap } from "./bills";
import { getDb, readyDb } from "./db";
import type { LedgerEntry, LedgerInput } from "./types";

const seed: LedgerEntry = {
  id: "seed-2026-11-30",
  date: "2026-11-30",
  propertyRent: 604000,
  propertyPaymentDescription:
    "Property Rent - 5,60,000\nBrokerage - 42,000\nSoman - 2,000",
  fertilizerCost: 0,
  fertilizerRemarks: "",
  totalLabourCost: 7500,
  numberOfLabours: 1,
  labourDescription: "Appu - 7,500",
  transportationCost: 0,
  transportationDescription: "",
  equipmentCost: 0,
  equipmentDescription: "",
  spicesQuantityKg: 0,
  spicesType: "",
  spicesPrice: 0,
  createdById: "system",
  createdByName: "Imported sheet",
  updatedById: "system",
  updatedByName: "Imported sheet",
  createdAt: "2026-11-30T00:00:00.000Z",
  updatedAt: "2026-11-30T00:00:00.000Z",
};

type LedgerRow = {
  id: string;
  date: string;
  property_rent: number;
  property_payment_description: string;
  fertilizer_cost: number;
  fertilizer_remarks: string;
  total_labour_cost: number;
  number_of_labours: number;
  labour_description: string;
  transportation_cost: number;
  transportation_description: string;
  equipment_cost: number;
  equipment_description: string;
  spices_quantity_kg: number;
  spices_type: string;
  spices_price: number;
  created_by_id: string;
  created_by_name: string;
  updated_by_id: string;
  updated_by_name: string;
  created_at: string;
  updated_at: string;
};

function fromRow(row: LedgerRow): LedgerEntry {
  return {
    id: row.id,
    date: row.date,
    propertyRent: Number(row.property_rent) || 0,
    propertyPaymentDescription: row.property_payment_description ?? "",
    fertilizerCost: Number(row.fertilizer_cost) || 0,
    fertilizerRemarks: row.fertilizer_remarks ?? "",
    totalLabourCost: Number(row.total_labour_cost) || 0,
    numberOfLabours: Number(row.number_of_labours) || 0,
    labourDescription: row.labour_description ?? "",
    transportationCost: Number(row.transportation_cost) || 0,
    transportationDescription: row.transportation_description ?? "",
    equipmentCost: Number(row.equipment_cost) || 0,
    equipmentDescription: row.equipment_description ?? "",
    spicesQuantityKg: Number(row.spices_quantity_kg) || 0,
    spicesType: row.spices_type ?? "",
    spicesPrice: Number(row.spices_price) || 0,
    createdById: row.created_by_id,
    createdByName: row.created_by_name,
    updatedById: row.updated_by_id,
    updatedByName: row.updated_by_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sanitize(input: LedgerInput): LedgerInput {
  const n = (v: unknown) => {
    const num = typeof v === "number" ? v : Number(v);
    return Number.isFinite(num) ? num : 0;
  };
  const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  return {
    date: s(input.date),
    propertyRent: n(input.propertyRent),
    propertyPaymentDescription: s(input.propertyPaymentDescription),
    fertilizerCost: n(input.fertilizerCost),
    fertilizerRemarks: s(input.fertilizerRemarks),
    totalLabourCost: n(input.totalLabourCost),
    numberOfLabours: n(input.numberOfLabours),
    labourDescription: s(input.labourDescription),
    transportationCost: n(input.transportationCost),
    transportationDescription: s(input.transportationDescription),
    equipmentCost: n(input.equipmentCost),
    equipmentDescription: s(input.equipmentDescription),
    spicesQuantityKg: n(input.spicesQuantityKg),
    spicesType: s(input.spicesType),
    spicesPrice: n(input.spicesPrice),
  };
}

const INSERT_SQL = `
INSERT INTO ledger (
  id, date, property_rent, property_payment_description, fertilizer_cost, fertilizer_remarks,
  total_labour_cost, number_of_labours, labour_description, transportation_cost,
  transportation_description, equipment_cost, equipment_description, spices_quantity_kg,
  spices_type, spices_price, created_by_id, created_by_name, updated_by_id, updated_by_name,
  created_at, updated_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`;

function argsFrom(entry: LedgerEntry) {
  return [
    entry.id,
    entry.date,
    entry.propertyRent,
    entry.propertyPaymentDescription,
    entry.fertilizerCost,
    entry.fertilizerRemarks,
    entry.totalLabourCost,
    entry.numberOfLabours,
    entry.labourDescription,
    entry.transportationCost,
    entry.transportationDescription,
    entry.equipmentCost,
    entry.equipmentDescription,
    entry.spicesQuantityKg,
    entry.spicesType,
    entry.spicesPrice,
    entry.createdById,
    entry.createdByName,
    entry.updatedById,
    entry.updatedByName,
    entry.createdAt,
    entry.updatedAt,
  ];
}

async function ensureSeed() {
  await readyDb();
  const db = getDb();
  const count = await db.execute("SELECT COUNT(*) AS n FROM ledger");
  if (Number(count.rows[0]?.n ?? 0) > 0) return;
  await db.execute({ sql: INSERT_SQL, args: argsFrom(seed) });
}

export async function listEntries() {
  await ensureSeed();
  const [result, billsMap] = await Promise.all([
    getDb().execute("SELECT * FROM ledger ORDER BY date DESC, created_at DESC"),
    listBillsMap(),
  ]);
  return result.rows.map((row) => {
    const entry = fromRow(row as unknown as LedgerRow);
    return { ...entry, bills: billsMap.get(entry.id) ?? [] };
  });
}

export async function getEntry(id: string) {
  await ensureSeed();
  const [result, bills] = await Promise.all([
    getDb().execute({
      sql: "SELECT * FROM ledger WHERE id = ?",
      args: [id],
    }),
    listBillsForEntry(id),
  ]);
  const row = result.rows[0];
  return row ? { ...fromRow(row as unknown as LedgerRow), bills } : null;
}

export async function createEntry(
  input: LedgerInput,
  actor?: { id: string; name: string },
) {
  await ensureSeed();
  const now = new Date().toISOString();
  const actorId = actor?.id ?? "system";
  const actorName = actor?.name ?? "System";
  const entry: LedgerEntry = {
    id: randomUUID(),
    ...sanitize(input),
    createdById: actorId,
    createdByName: actorName,
    updatedById: actorId,
    updatedByName: actorName,
    createdAt: now,
    updatedAt: now,
    bills: [],
  };
  await getDb().execute({ sql: INSERT_SQL, args: argsFrom(entry) });
  return entry;
}

export async function updateEntry(
  id: string,
  input: LedgerInput,
  actor?: { id: string; name: string },
) {
  await ensureSeed();
  const existing = await getEntry(id);
  if (!existing) return null;
  const data = sanitize(input);
  const updated: LedgerEntry = {
    ...existing,
    ...data,
    id,
    createdById: existing.createdById,
    createdByName: existing.createdByName,
    updatedById: actor?.id ?? existing.updatedById,
    updatedByName: actor?.name ?? existing.updatedByName,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  await getDb().execute({
    sql: `
      UPDATE ledger SET
        date = ?, property_rent = ?, property_payment_description = ?,
        fertilizer_cost = ?, fertilizer_remarks = ?, total_labour_cost = ?,
        number_of_labours = ?, labour_description = ?, transportation_cost = ?,
        transportation_description = ?, equipment_cost = ?, equipment_description = ?,
        spices_quantity_kg = ?, spices_type = ?, spices_price = ?,
        updated_by_id = ?, updated_by_name = ?, updated_at = ?
      WHERE id = ?
    `,
    args: [
      updated.date,
      updated.propertyRent,
      updated.propertyPaymentDescription,
      updated.fertilizerCost,
      updated.fertilizerRemarks,
      updated.totalLabourCost,
      updated.numberOfLabours,
      updated.labourDescription,
      updated.transportationCost,
      updated.transportationDescription,
      updated.equipmentCost,
      updated.equipmentDescription,
      updated.spicesQuantityKg,
      updated.spicesType,
      updated.spicesPrice,
      updated.updatedById,
      updated.updatedByName,
      updated.updatedAt,
      id,
    ],
  });
  return updated;
}

export async function deleteEntry(id: string) {
  await ensureSeed();
  const result = await getDb().execute({
    sql: "DELETE FROM ledger WHERE id = ?",
    args: [id],
  });
  if ((result.rowsAffected ?? 0) > 0) {
    await deleteBillsForEntry(id);
    return true;
  }
  return false;
}
