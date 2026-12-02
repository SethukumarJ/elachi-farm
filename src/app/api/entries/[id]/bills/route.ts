import { NextResponse } from "next/server";
import { withUser } from "@/lib/api-auth";
import { ALLOWED_BILL_MIME_TYPES, createBill, MAX_BILL_BYTES } from "@/lib/bills";
import { ledgerSummary, recordChange } from "@/lib/changelog";
import { getEntry } from "@/lib/store";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, error } = await withUser(["admin", "partner"]);
  if (error) return error;
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { id } = await params;
  const entry = await getEntry(id);
  if (!entry) {
    return NextResponse.json({ error: "Ledger entry not found" }, { status: 404 });
  }

  const formData = await request.formData();
  const files = formData
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size > 0);

  if (files.length === 0) {
    return NextResponse.json({ error: "Select at least one bill file" }, { status: 400 });
  }

  for (const file of files) {
    const mime = (file.type || "").toLowerCase();
    const isAllowedMime =
      ALLOWED_BILL_MIME_TYPES.has(mime) ||
      mime.startsWith("image/") ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isAllowedMime) {
      return NextResponse.json(
        { error: `Unsupported file type for "${file.name}". Upload images or PDFs.` },
        { status: 400 },
      );
    }
    if (file.size > MAX_BILL_BYTES) {
      return NextResponse.json(
        { error: `"${file.name}" exceeds the 5 MB limit.` },
        { status: 400 },
      );
    }
  }

  const created = [];
  for (const file of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const mimeType =
      file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");
    const bill = await createBill(
      {
        entryId: id,
        fileName: file.name,
        mimeType,
        data: buffer,
      },
      { id: user.id, name: user.name },
    );
    created.push(bill);
  }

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
        field: "Bills attached",
        from: "—",
        to: created.map((b) => b.fileName).join(", "),
      },
    ],
  });

  return NextResponse.json(created, { status: 201 });
}

