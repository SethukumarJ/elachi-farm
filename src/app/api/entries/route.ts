import { NextResponse } from "next/server";
import { withUser } from "@/lib/api-auth";
import { computeEntry } from "@/lib/calculations";
import { ledgerDiff, ledgerSummary, recordChange } from "@/lib/changelog";
import { createEntry, listEntries } from "@/lib/store";
import type { LedgerInput } from "@/lib/types";

export async function GET() {
  const { error } = await withUser(["admin", "partner"]);
  if (error) return error;
  const entries = await listEntries();
  return NextResponse.json(entries.map(computeEntry));
}

export async function POST(request: Request) {
  const { user, error } = await withUser(["admin", "partner"]);
  if (error) return error;
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json()) as LedgerInput;
  if (!body?.date) {
    return NextResponse.json({ error: "Date is required" }, { status: 400 });
  }
  const entry = await createEntry(body, { id: user.id, name: user.name });
  await recordChange({
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: "created",
    entity: "ledger",
    entityId: entry.id,
    summary: ledgerSummary("created", entry.date),
    changes: ledgerDiff(null, body),
  });
  return NextResponse.json(computeEntry(entry), { status: 201 });
}
