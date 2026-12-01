import { NextResponse } from "next/server";
import { getSession } from "./session";
import type { Role, SessionUser } from "./auth-types";

export async function withUser(roles?: Role[]) {
  const user = await getSession();
  if (!user) {
    return { user: null as SessionUser | null, error: NextResponse.json({ error: "Sign in required" }, { status: 401 }) };
  }
  if (roles && !roles.includes(user.role)) {
    return {
      user,
      error: NextResponse.json({ error: "You do not have access to this action" }, { status: 403 }),
    };
  }
  return { user, error: null };
}
