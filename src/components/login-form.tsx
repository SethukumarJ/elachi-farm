"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Sprout } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not sign in");
        return;
      }
      await refresh();
      router.push(searchParams.get("next") || "/");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-dvh grid place-items-center px-4 py-8">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="size-11 rounded-xl bg-olive-deep text-[#f4efe4] grid place-items-center">
            <Sprout className="size-5" />
          </div>
          <div>
            <p className="display text-2xl leading-tight">Elachi Farm</p>
            <p className="text-sm text-muted">Sign in to manage the ledger</p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Username
            </span>
            <input
              autoFocus
              className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-olive focus:ring-2 focus:ring-olive/15"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
              Password
            </span>
            <input
              type="password"
              className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-olive focus:ring-2 focus:ring-olive/15"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-olive py-2.5 text-sm font-medium text-white hover:bg-olive-deep disabled:opacity-60"
          >
            {saving ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
