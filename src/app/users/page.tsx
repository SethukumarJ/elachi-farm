"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Role, SessionUser } from "@/lib/auth-types";
import { useAuth } from "@/components/auth-provider";

type FormState = {
  name: string;
  username: string;
  password: string;
  role: Role;
};

const empty: FormState = {
  name: "",
  username: "",
  password: "",
  role: "partner",
};

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<SessionUser[]>([]);
  const [form, setForm] = useState<FormState>(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/users");
    if (res.ok) setUsers(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create user");
        return;
      }
      setForm(empty);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function changeRole(user: SessionUser, role: Role) {
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Could not update role");
      return;
    }
    await load();
  }

  async function resetPassword(user: SessionUser) {
    const password = prompt(`New password for ${user.username}`);
    if (!password) return;
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Could not reset password");
      return;
    }
    alert("Password updated");
  }

  async function remove(user: SessionUser) {
    if (!confirm(`Remove ${user.username}?`)) return;
    const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Could not delete user");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="display text-2xl sm:text-3xl">People & roles</h2>
        <p className="text-sm text-muted">
          Admins manage the farm. Partners can add and edit ledger rows, but cannot delete them or manage accounts.
        </p>
      </div>

      <section className="rounded-2xl border border-line bg-white p-4">
        <h3 className="font-medium mb-3">Add person</h3>
        <form onSubmit={onCreate} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <input
            required
            placeholder="Full name"
            className="rounded-xl border border-line px-3 py-2.5 text-sm min-w-0"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <input
            required
            placeholder="Username"
            className="rounded-xl border border-line px-3 py-2.5 text-sm min-w-0"
            value={form.username}
            onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
          />
          <input
            required
            type="password"
            placeholder="Password"
            className="rounded-xl border border-line px-3 py-2.5 text-sm min-w-0"
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          />
          <select
            className="rounded-xl border border-line px-3 py-2.5 text-sm min-w-0 bg-white"
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}
          >
            <option value="partner">Partner</option>
            <option value="admin">Admin</option>
          </select>
          <button
            disabled={saving}
            className="sm:col-span-2 xl:col-span-1 rounded-xl bg-olive px-3 py-2.5 text-sm font-medium text-white hover:bg-olive-deep disabled:opacity-60"
          >
            {saving ? "Saving..." : "Create"}
          </button>
        </form>
        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      </section>

      {/* Mobile user cards */}
      <div className="space-y-3 md:hidden">
        {users.map((user) => (
          <div key={user.id} className="rounded-2xl border border-line bg-white p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium truncate">{user.name}</p>
                <p className="text-sm text-muted truncate">@{user.username}</p>
              </div>
              <select
                aria-label={`Role for ${user.name}`}
                className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm shrink-0"
                value={user.role}
                onChange={(e) => changeRole(user, e.target.value as Role)}
              >
                <option value="admin">Admin</option>
                <option value="partner">Partner</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => resetPassword(user)}
                className="flex-1 rounded-xl border border-line px-3 py-2 text-sm hover:bg-[#fbf8f1] whitespace-nowrap"
              >
                Reset password
              </button>
              {me?.id !== user.id ? (
                <button
                  type="button"
                  onClick={() => remove(user)}
                  className="rounded-xl border border-line px-3 py-2 text-sm text-red-700 hover:bg-red-50 whitespace-nowrap"
                >
                  Remove
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop & tablet user table */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-sm">
          <thead className="bg-[#f7f3ea] text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Username</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-line">
                <td className="px-4 py-3 font-medium">{user.name}</td>
                <td className="px-4 py-3">{user.username}</td>
                <td className="px-4 py-3">
                  <select
                    className="rounded-lg border border-line px-2 py-1 text-sm bg-white"
                    value={user.role}
                    onChange={(e) => changeRole(user, e.target.value as Role)}
                  >
                    <option value="admin">Admin</option>
                    <option value="partner">Partner</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    onClick={() => resetPassword(user)}
                    className="rounded-lg border border-line px-3 py-1.5 hover:bg-[#fbf8f1]"
                  >
                    Reset password
                  </button>
                  {me?.id !== user.id ? (
                    <button
                      type="button"
                      onClick={() => remove(user)}
                      className="rounded-lg border border-line px-3 py-1.5 text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
