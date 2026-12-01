import { NextResponse } from "next/server";
import { withUser } from "@/lib/api-auth";
import { listChangelog } from "@/lib/changelog";

export async function GET() {
  const { error } = await withUser(["admin", "partner"]);
  if (error) return error;
  return NextResponse.json(await listChangelog());
}
