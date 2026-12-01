export type Role = "admin" | "partner";

export type SessionUser = {
  id: string;
  username: string;
  name: string;
  role: Role;
};

export type StoredUser = SessionUser & {
  passwordHash: string;
  createdAt: string;
};

export const COOKIE_NAME = process.env.SESSION_COOKIE || "elachi_session";
