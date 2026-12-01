import { NextResponse } from "next/server";
import { withUser } from "@/lib/api-auth";
import type { Role } from "@/lib/auth-types";
import { recordChange } from "@/lib/changelog";
import { createUser, listUsers } from "@/lib/users";

export async function GET() {
  const { error } = await withUser(["admin"]);
  if (error) return error;
  return NextResponse.json(await listUsers());
}

export async function POST(request: Request) {
  const { user: actor, error } = await withUser(["admin"]);
  if (error) return error;
  if (!actor) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json()) as {
    username?: string;
    name?: string;
    password?: string;
    role?: Role;
  };
  try {
    const user = await createUser({
      username: body.username ?? "",
      name: body.name ?? "",
      password: body.password ?? "",
      role: body.role ?? "partner",
    });
    await recordChange({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: "created",
      entity: "user",
      entityId: user.id,
      summary: `Created ${user.role} account ${user.username}`,
      changes: [
        { field: "Username", from: "—", to: user.username },
        { field: "Role", from: "—", to: user.role },
      ],
    });
    return NextResponse.json(user, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create user" },
      { status: 400 },
    );
  }
}
