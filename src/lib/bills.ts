import { randomUUID } from "crypto";
import { getDb, readyDb } from "./db";
import type { BillMeta } from "./types";

export const MAX_BILL_BYTES = 5 * 1024 * 1024; // 5 MB per bill

export const ALLOWED_BILL_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
  "application/pdf",
]);

type BillMetaRow = {
  id: string;
  entry_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_by_id: string;
  created_by_name: string;
  created_at: string;
};

type BillFullRow = BillMetaRow & {
  data_base64: string;
};

function metaFromRow(row: BillMetaRow): BillMeta {
  return {
    id: row.id,
    entryId: row.entry_id,
    fileName: row.file_name,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes) || 0,
    createdById: row.created_by_id,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
  };
}

export async function listBillsMap(): Promise<Map<string, BillMeta[]>> {
  await readyDb();
  const result = await getDb().execute(
    "SELECT id, entry_id, file_name, mime_type, size_bytes, created_by_id, created_by_name, created_at FROM bills ORDER BY created_at ASC",
  );
  const map = new Map<string, BillMeta[]>();
  for (const raw of result.rows) {
    const meta = metaFromRow(raw as unknown as BillMetaRow);
    const list = map.get(meta.entryId) ?? [];
    list.push(meta);
    map.set(meta.entryId, list);
  }
  return map;
}

export async function listBillsForEntry(entryId: string): Promise<BillMeta[]> {
  await readyDb();
  const result = await getDb().execute({
    sql: "SELECT id, entry_id, file_name, mime_type, size_bytes, created_by_id, created_by_name, created_at FROM bills WHERE entry_id = ? ORDER BY created_at ASC",
    args: [entryId],
  });
  return result.rows.map((row) => metaFromRow(row as unknown as BillMetaRow));
}

export async function getBillWithData(id: string): Promise<(BillMeta & { data: Buffer }) | null> {
  await readyDb();
  const result = await getDb().execute({
    sql: "SELECT * FROM bills WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0] as unknown as BillFullRow | undefined;
  if (!row) return null;
  return {
    ...metaFromRow(row),
    data: Buffer.from(row.data_base64, "base64"),
  };
}

export async function getBillMeta(id: string): Promise<BillMeta | null> {
  await readyDb();
  const result = await getDb().execute({
    sql: "SELECT id, entry_id, file_name, mime_type, size_bytes, created_by_id, created_by_name, created_at FROM bills WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0] as unknown as BillMetaRow | undefined;
  return row ? metaFromRow(row) : null;
}

function sanitizeFileName(name: string) {
  const base = name.replace(/[/\\?%*:|"<>]/g, "_").trim();
  return base.slice(0, 140) || "bill";
}

export async function createBill(
  input: {
    entryId: string;
    fileName: string;
    mimeType: string;
    data: Buffer;
  },
  actor?: { id: string; name: string },
): Promise<BillMeta> {
  await readyDb();
  const id = randomUUID();
  const now = new Date().toISOString();
  const fileName = sanitizeFileName(input.fileName);
  const mimeType = input.mimeType || "application/octet-stream";
  const sizeBytes = input.data.byteLength;
  const createdById = actor?.id ?? "system";
  const createdByName = actor?.name ?? "System";

  await getDb().execute({
    sql: `
      INSERT INTO bills (
        id, entry_id, file_name, mime_type, size_bytes, data_base64,
        created_by_id, created_by_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      id,
      input.entryId,
      fileName,
      mimeType,
      sizeBytes,
      input.data.toString("base64"),
      createdById,
      createdByName,
      now,
    ],
  });

  return {
    id,
    entryId: input.entryId,
    fileName,
    mimeType,
    sizeBytes,
    createdById,
    createdByName,
    createdAt: now,
  };
}

export async function deleteBill(id: string): Promise<boolean> {
  await readyDb();
  const result = await getDb().execute({
    sql: "DELETE FROM bills WHERE id = ?",
    args: [id],
  });
  return (result.rowsAffected ?? 0) > 0;
}

export async function deleteBillsForEntry(entryId: string): Promise<void> {
  await readyDb();
  await getDb().execute({
    sql: "DELETE FROM bills WHERE entry_id = ?",
    args: [entryId],
  });
}

