import { NextResponse } from "next/server";
import { sessionCookie, signSession } from "@/lib/session";
import { authenticate } from "@/lib/users";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: string; password?: string };
    const username = body.username?.trim() ?? "";
    const password = body.password ?? "";
    if (!username || !password) {
      return NextResponse.json({ error: "Enter username and password" }, { status: 400 });
    }
    const user = await authenticate(username, password);
    if (!user) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }
    const token = await signSession(user);
    const response = NextResponse.json(user);
    response.cookies.set(sessionCookie(token));
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sign in failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
