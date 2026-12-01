"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  History,
  LayoutDashboard,
  LogOut,
  Plus,
  Sprout,
  Table2,
  Users,
} from "lucide-react";
import { useAuth } from "./auth-provider";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/ledger", label: "Ledger", icon: Table2 },
  { href: "/insights", label: "Insights", icon: BarChart3 },
  { href: "/changelog", label: "Change log", icon: History },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  if (pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <div className="min-h-full grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-olive-deep text-[#f4efe4] px-5 py-6 flex flex-col gap-8">
        <div className="flex items-center gap-3 px-2">
          <div className="size-10 rounded-xl bg-[#4d6f3c] grid place-items-center">
            <Sprout className="size-5" />
          </div>
          <div>
            <p className="display text-lg leading-tight">Elachi Farm</p>
            <p className="text-xs text-[#c9c2b3]">Management</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-[#4d6f3c] text-white"
                    : "text-[#d6d0c4] hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
          {isAdmin ? (
            <Link
              href="/users"
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                pathname.startsWith("/users")
                  ? "bg-[#4d6f3c] text-white"
                  : "text-[#d6d0c4] hover:bg-white/10 hover:text-white"
              }`}
            >
              <Users className="size-4" />
              People
            </Link>
          ) : null}
        </nav>
        <Link
          href="/ledger?new=1"
          className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-[#e8c07a] px-3 py-2.5 text-sm font-medium text-[#2c2416] hover:bg-[#f0cf93]"
        >
          <Plus className="size-4" />
          New entry
        </Link>
      </aside>
      <div className="min-h-screen">
        <header className="border-b border-line bg-surface/80 backdrop-blur px-6 py-4 flex items-center justify-between sticky top-0 z-10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-muted">
              Elachi Farm Management
            </p>
            <h1 className="display text-2xl">Spice operations ledger</h1>
          </div>
          {user ? (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs capitalize text-muted">{user.role}</p>
              </div>
              <button
                onClick={logout}
                className="size-9 rounded-full border border-line grid place-items-center hover:bg-white"
                aria-label="Sign out"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          ) : null}
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
