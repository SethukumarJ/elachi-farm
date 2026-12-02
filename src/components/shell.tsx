"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Sprout,
  Table2,
  Users,
  X,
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
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileNavOpen = openForPath === pathname;

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenForPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const navContent = (
    <>
      <nav className="flex flex-col gap-1" aria-label="Primary navigation">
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
              onClick={() => setOpenForPath(null)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                active
                  ? "bg-[#4d6f3c] text-white"
                  : "text-[#d6d0c4] hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        {isAdmin ? (
          <Link
            href="/users"
            onClick={() => setOpenForPath(null)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
              pathname.startsWith("/users")
                ? "bg-[#4d6f3c] text-white"
                : "text-[#d6d0c4] hover:bg-white/10 hover:text-white"
            }`}
          >
            <Users className="size-4 shrink-0" />
            <span>People</span>
          </Link>
        ) : null}
      </nav>
      <Link
        href="/ledger?new=1"
        onClick={() => setOpenForPath(null)}
        className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-[#e8c07a] px-3 py-2.5 text-sm font-medium text-[#2c2416] hover:bg-[#f0cf93]"
      >
        <Plus className="size-4 shrink-0" />
        <span>New entry</span>
      </Link>
    </>
  );

  return (
    <div className="min-h-dvh grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex bg-olive-deep text-[#f4efe4] px-5 py-6 flex-col gap-8 sticky top-0 h-dvh overflow-y-auto">
        <div className="flex items-center gap-3 px-2">
          <div className="size-10 rounded-xl bg-[#4d6f3c] grid place-items-center shrink-0">
            <Sprout className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="display text-lg leading-tight truncate">Elachi Farm</p>
            <p className="text-xs text-[#c9c2b3] truncate">Management</p>
          </div>
        </div>
        {navContent}
      </aside>

      {/* Mobile & tablet slide-over drawer */}
      {mobileNavOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setOpenForPath(null)}
            aria-label="Close navigation menu"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-olive-deep text-[#f4efe4] px-5 py-5 flex flex-col gap-6 h-dvh overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-[#4d6f3c] grid place-items-center shrink-0">
                  <Sprout className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="display text-lg leading-tight truncate">Elachi Farm</p>
                  <p className="text-xs text-[#c9c2b3] truncate">Management</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenForPath(null)}
                className="size-9 rounded-xl bg-white/10 grid place-items-center text-white hover:bg-white/20 shrink-0"
                aria-label="Close navigation menu"
              >
                <X className="size-4" />
              </button>
            </div>

            {navContent}

            {user ? (
              <div className="border-t border-white/15 pt-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{user.name}</p>
                  <p className="text-xs capitalize text-[#c9c2b3] truncate">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="size-9 rounded-xl bg-white/10 grid place-items-center text-white hover:bg-white/20 shrink-0"
                  aria-label="Sign out"
                >
                  <LogOut className="size-4" />
                </button>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}

      <div className="min-w-0 min-h-dvh flex flex-col">
        <header className="border-b border-line bg-surface/85 backdrop-blur px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setOpenForPath(pathname)}
              className="lg:hidden size-10 rounded-xl border border-line bg-white grid place-items-center hover:bg-surface shrink-0"
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
            >
              <Menu className="size-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.16em] sm:tracking-[0.18em] text-muted truncate">
                Elachi Farm Management
              </p>
              <h1 className="display text-lg sm:text-2xl leading-tight truncate">
                Spice operations ledger
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/ledger?new=1"
              className="lg:hidden inline-flex items-center gap-1.5 rounded-xl bg-olive px-3 py-2 text-xs sm:text-sm font-medium text-white hover:bg-olive-deep whitespace-nowrap"
            >
              <Plus className="size-4 shrink-0" />
              <span className="hidden sm:inline">New entry</span>
              <span className="sm:hidden">New</span>
            </Link>
            {user ? (
              <>
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs capitalize text-muted">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="size-9 sm:size-9 rounded-full border border-line bg-white/60 grid place-items-center hover:bg-white shrink-0"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="size-4" />
                </button>
              </>
            ) : null}
          </div>
        </header>
        <main className="flex-1 min-w-0 p-4 sm:p-6 pb-8">{children}</main>
      </div>
    </div>
  );
}
