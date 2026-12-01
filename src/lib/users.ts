import { randomUUID } from "crypto";
import { hashPassword, verifyPassword } from "./passwords";
import type { Role, StoredUser } from "./auth-types";
import { getDb, readyDb } from "./db";

type UserRow = {
  id: string;
  username: string;
  name: string;
  role: Role;
  password_hash: string;
  created_at: string;
};

function fromRow(row: UserRow): StoredUser {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    role: row.role === "admin" ? "admin" : "partner",
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  };
}

export function publicUser(user: StoredUser) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  };
}

async function ensureUsers() {
  await readyDb();
  const db = getDb();
  const count = await db.execute("SELECT COUNT(*) AS n FROM users");
  if (Number(count.rows[0]?.n ?? 0) > 0) return;
  const now = new Date().toISOString();
  await db.batch(
    [
      {
        sql: "INSERT INTO users (id, username, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        args: [
          randomUUID(),
          "admin",
          "Farm Admin",
          "admin",
          hashPassword("elachi-admin"),
          now,
        ],
      },
      {
        sql: "INSERT INTO users (id, username, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        args: [
          randomUUID(),
          "partner",
          "Farm Partner",
          "partner",
          hashPassword("elachi-partner"),
          now,
        ],
      },
    ],
    "write",
  );
}

async function readUsers(): Promise<StoredUser[]> {
  await ensureUsers();
  const result = await getDb().execute(
    "SELECT * FROM users ORDER BY created_at ASC",
  );
  return result.rows.map((row) => fromRow(row as unknown as UserRow));
}

export async function listUsers() {
  const users = await readUsers();
  return users.map(publicUser);
}

export async function findByUsername(username: string) {
  await ensureUsers();
  const result = await getDb().execute({
    sql: "SELECT * FROM users WHERE lower(username) = lower(?)",
    args: [username],
  });
  const row = result.rows[0];
  return row ? fromRow(row as unknown as UserRow) : null;
}

export async function findById(id: string) {
  await ensureUsers();
  const result = await getDb().execute({
    sql: "SELECT * FROM users WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0];
  return row ? fromRow(row as unknown as UserRow) : null;
}

export async function authenticate(username: string, password: string) {
  const user = await findByUsername(username);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return publicUser(user);
}

export async function createUser(input: {
  username: string;
  name: string;
  password: string;
  role: Role;
}) {
  const username = input.username.trim().toLowerCase();
  const name = input.name.trim();
  if (!username || !name || !input.password) {
    throw new Error("Name, username, and password are required");
  }
  if (input.password.length < 6) {
    throw new Error("Password must be at least 6 characters");
  }
  if (input.role !== "admin" && input.role !== "partner") {
    throw new Error("Role must be admin or partner");
  }
  const existing = await findByUsername(username);
  if (existing) throw new Error("Username already exists");
  const user: StoredUser = {
    id: randomUUID(),
    username,
    name,
    role: input.role,
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
  };
  await getDb().execute({
    sql: "INSERT INTO users (id, username, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    args: [
      user.id,
      user.username,
      user.name,
      user.role,
      user.passwordHash,
      user.createdAt,
    ],
  });
  return publicUser(user);
}

export async function updateUser(
  id: string,
  input: { name?: string; role?: Role; password?: string },
) {
  const user = await findById(id);
  if (!user) return null;
  if (input.name) user.name = input.name.trim();
  if (input.role) {
    if (user.role === "admin" && input.role !== "admin") {
      const users = await readUsers();
      const admins = users.filter((item) => item.role === "admin");
      if (admins.length <= 1) {
        throw new Error("Keep at least one admin account");
      }
    }
    user.role = input.role;
  }
  if (input.password) {
    if (input.password.length < 6) {
      throw new Error("Password must be at least 6 characters");
    }
    user.passwordHash = hashPassword(input.password);
  }
  await getDb().execute({
    sql: "UPDATE users SET name = ?, role = ?, password_hash = ? WHERE id = ?",
    args: [user.name, user.role, user.passwordHash, id],
  });
  return publicUser(user);
}

export async function deleteUser(id: string) {
  const target = await findById(id);
  if (!target) return false;
  if (target.role === "admin") {
    const users = await readUsers();
    const admins = users.filter((user) => user.role === "admin");
    if (admins.length <= 1) {
      throw new Error("Keep at least one admin account");
    }
  }
  const result = await getDb().execute({
    sql: "DELETE FROM users WHERE id = ?",
    args: [id],
  });
  return (result.rowsAffected ?? 0) > 0;
}
