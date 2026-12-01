import { NextResponse } from "next/server";
import { withUser } from "@/lib/api-auth";
import type { Role } from "@/lib/auth-types";
import { recordChange } from "@/lib/changelog";
import { deleteUser, findById, updateUser } from "@/lib/users";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user: actor, error } = await withUser(["admin"]);
  if (error) return error;
  if (!actor) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const before = await findById(id);
  const body = (await request.json()) as {
    name?: string;
    role?: Role;
    password?: string;
  };
  try {
    const user = await updateUser(id, body);
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const changes = [];
    if (before && before.role !== user.role) {
      changes.push({ field: "Role", from: before.role, to: user.role });
    }
    if (before && body.name && before.name !== user.name) {
      changes.push({ field: "Name", from: before.name, to: user.name });
    }
    if (body.password) {
      changes.push({ field: "Password", from: "••••", to: "Reset" });
    }
    await recordChange({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: "updated",
      entity: "user",
      entityId: user.id,
      summary: `Updated account ${user.username}`,
      changes,
    });
    return NextResponse.json(user);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update user" },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, error } = await withUser(["admin"]);
  if (error) return error;
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  if (user.id === id) {
    return NextResponse.json({ error: "You cannot delete your own account" }, { status: 400 });
  }
  try {
    const existing = await findById(id);
    const ok = await deleteUser(id);
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await recordChange({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "deleted",
      entity: "user",
      entityId: id,
      summary: `Removed account ${existing?.username ?? id}`,
      changes: [],
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not delete user" },
      { status: 400 },
    );
  }
}
