import type { BillMeta, LedgerComputed, LedgerInput } from "./types";

export async function fetchEntries(): Promise<LedgerComputed[]> {
  const res = await fetch("/api/entries", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load entries");
  return res.json();
}

export async function saveEntry(input: LedgerInput, id?: string) {
  const res = await fetch(id ? `/api/entries/${id}` : "/api/entries", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Failed to save entry");
  }
  return res.json() as Promise<LedgerComputed>;
}

export async function uploadEntryBills(entryId: string, files: File[]): Promise<BillMeta[]> {
  if (files.length === 0) return [];
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  const res = await fetch(`/api/entries/${entryId}/bills`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Failed to upload bills");
  }
  return res.json();
}

export async function removeBill(billId: string) {
  const res = await fetch(`/api/bills/${billId}`, { method: "DELETE" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Failed to remove bill");
  }
}

export async function removeEntry(id: string) {
  const res = await fetch(`/api/entries/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete entry");
}
