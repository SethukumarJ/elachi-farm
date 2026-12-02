import { NextResponse } from "next/server";
import { withUser } from "@/lib/api-auth";
import { deleteBill, getBillMeta, getBillWithData } from "@/lib/bills";
import { ledgerSummary, recordChange } from "@/lib/changelog";
import { getEntry } from "@/lib/store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await withUser(["admin", "partner"]);
  if (error) return error;

  const { id } = await params;
  const bill = await getBillWithData(id);
  if (!bill) {
    return NextResponse.json({ error: "Bill not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(bill.data), {
    status: 200,
    headers: {
      "Content-Type": bill.mimeType,
      "Content-Length": String(bill.data.byteLength),
      "Content-Disposition": `inline; filename="${bill.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, error } = await withUser(["admin", "partner"]);
  if (error) return error;
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { id } = await params;
  const meta = await getBillMeta(id);
  if (!meta) {
    return NextResponse.json({ error: "Bill not found" }, { status: 404 });
  }

  const ok = await deleteBill(id);
  if (!ok) {
    return NextResponse.json({ error: "Bill not found" }, { status: 404 });
  }

  const entry = await getEntry(meta.entryId);
  if (entry) {
    await recordChange({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "updated",
      entity: "ledger",
      entityId: entry.id,
      summary: ledgerSummary("updated", entry.date),
      changes: [
        {
          field: "Bill removed",
          from: meta.fileName,
          to: "—",
        },
      ],
    });
  }

  return NextResponse.json({ ok: true });
}

