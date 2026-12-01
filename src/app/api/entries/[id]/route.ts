import { NextResponse } from "next/server";
import { withUser } from "@/lib/api-auth";
import { computeEntry } from "@/lib/calculations";
import { ledgerDiff, ledgerSummary, recordChange } from "@/lib/changelog";
import { deleteEntry, getEntry, updateEntry } from "@/lib/store";
import type { LedgerInput } from "@/lib/types";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await withUser(["admin", "partner"]);
  if (error) return error;
  const { id } = await params;
  const entry = await getEntry(id);
  if (!entry) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(computeEntry(entry));
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, error } = await withUser(["admin", "partner"]);
  if (error) return error;
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const existing = await getEntry(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const body = (await request.json()) as LedgerInput;
  if (!body?.date) {
    return NextResponse.json({ error: "Date is required" }, { status: 400 });
  }
  const entry = await updateEntry(id, body, { id: user.id, name: user.name });
  if (!entry) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await recordChange({
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: "updated",
    entity: "ledger",
    entityId: entry.id,
    summary: ledgerSummary("updated", entry.date),
    changes: ledgerDiff(existing, body),
  });
  return NextResponse.json(computeEntry(entry));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, error } = await withUser(["admin"]);
  if (error) return error;
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const existing = await getEntry(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const ok = await deleteEntry(id);
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await recordChange({
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: "deleted",
    entity: "ledger",
    entityId: id,
    summary: ledgerSummary("deleted", existing.date),
    changes: [],
  });
  return NextResponse.json({ ok: true });
}
