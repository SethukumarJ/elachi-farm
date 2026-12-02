"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { fetchEntries, removeBill, removeEntry, saveEntry, uploadEntryBills } from "@/lib/api";
import { COST_CATEGORIES, sumBy } from "@/lib/calculations";
import { formatINR, formatKg, formatNumber, signedINR } from "@/lib/format";
import type { LedgerComputed, LedgerInput } from "@/lib/types";
import { CategoryBars, CostMixChart, SpiceMixChart, SpendTrendChart } from "./charts";
import { EntryForm, type BillFormChanges } from "./entry-form";
import { EntryTable } from "./entry-table";

function Kpi({
  label,
  value,
  hint,
  tone,
  className = "",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "good" | "bad" | "neutral";
  className?: string;
}) {
  const color =
    tone === "good"
      ? "text-emerald-800"
      : tone === "bad"
        ? "text-red-800"
        : "text-ink";
  return (
    <div className={`min-w-0 rounded-2xl border border-line bg-white p-3.5 sm:p-4 ${className}`}>
      <p className="text-[11px] sm:text-xs uppercase tracking-[0.1em] sm:tracking-[0.14em] text-muted leading-snug">
        {label}
      </p>
      <p className={`display mt-1 text-lg sm:text-2xl tabular-nums break-words ${color}`}>
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function LedgerApp({ view }: { view: "overview" | "ledger" | "insights" }) {
  const [entries, setEntries] = useState<LedgerComputed[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LedgerComputed | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const canDelete = user?.role === "admin";

  async function load() {
    setLoading(true);
    try {
      setEntries(await fetchEntries());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditing(null);
      setFormOpen(true);
    }
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) =>
      [
        e.date,
        e.propertyPaymentDescription,
        e.fertilizerRemarks,
        e.labourDescription,
        e.transportationDescription,
        e.equipmentDescription,
        e.spicesType,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [entries, query]);

  const totals = useMemo(() => {
    const cost = sumBy(entries, (e) => e.totalCost);
    const revenue = sumBy(entries, (e) => e.revenue);
    const earnings = sumBy(entries, (e) => e.earnings);
    const kg = sumBy(entries, (e) => e.spicesQuantityKg);
    const labourers = sumBy(entries, (e) => e.numberOfLabours);
    const profit = revenue - cost;
    return { cost, revenue, earnings, kg, labourers, profit, count: entries.length };
  }, [entries]);

  async function onSave(input: LedgerInput, id?: string, billChanges?: BillFormChanges) {
    const saved = await saveEntry(input, id);
    try {
      if (billChanges?.removedBillIds.length) {
        await Promise.all(billChanges.removedBillIds.map((billId) => removeBill(billId)));
      }
      if (billChanges?.files.length) {
        await uploadEntryBills(saved.id, billChanges.files);
      }
    } finally {
      await load();
    }
  }

  async function onDelete(entry: LedgerComputed) {
    if (!canDelete) return;
    if (!confirm(`Delete the entry for ${entry.date}? This cannot be undone.`)) return;
    await removeEntry(entry.id);
    await load();
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    if (searchParams.get("new") === "1") {
      router.replace(pathname);
    }
  }

  return (
    <div className="space-y-6 min-w-0">
      {view === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
            <Kpi label="Total cost" value={formatINR(totals.cost)} hint={`${totals.count} ledger days`} />
            <Kpi label="Spices sold" value={formatKg(totals.kg)} />
            <Kpi label="Earnings" value={formatINR(totals.earnings)} hint="Quantity × price" />
            <Kpi label="Revenue" value={formatINR(totals.revenue)} />
            <Kpi
              label="Profit / loss"
              value={signedINR(totals.profit)}
              tone={totals.profit >= 0 ? "good" : "bad"}
            />
            <Kpi label="Labour days" value={formatNumber(totals.labourers)} hint="Sum of workers logged" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <section className="min-w-0 rounded-2xl border border-line bg-white p-4">
              <h2 className="display text-xl">Cost mix</h2>
              <p className="text-sm text-muted mb-2">Where money is going across categories</p>
              <CostMixChart entries={entries} />
            </section>
            <section className="min-w-0 rounded-2xl border border-line bg-white p-4">
              <h2 className="display text-xl">Spice earnings</h2>
              <p className="text-sm text-muted mb-2">Sales mix by spice type</p>
              <SpiceMixChart entries={entries} />
            </section>
            <section className="min-w-0 rounded-2xl border border-line bg-white p-4 md:col-span-2 xl:col-span-1">
              <h2 className="display text-xl">Spend vs earnings</h2>
              <p className="text-sm text-muted mb-2">Whether spice sales cover operations</p>
              <SpendTrendChart entries={entries} />
            </section>
          </div>
          <section className="min-w-0">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <h2 className="display text-xl">Latest entries</h2>
                <p className="text-sm text-muted">Most recent farm activity</p>
              </div>
            </div>
            <EntryTable
              entries={entries.slice(0, 8)}
              canDelete={canDelete}
              onEdit={(entry) => {
                setEditing(entry);
                setFormOpen(true);
              }}
              onDelete={onDelete}
            />
          </section>
        </>
      )}

      {view === "ledger" && (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="display text-2xl sm:text-3xl">Ledger</h2>
              <p className="text-sm text-muted">
                {canDelete
                  ? "Create, update, and delete daily costs and spice sales"
                  : "Create and update daily costs and spice sales. Only admins can delete."}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row w-full lg:max-w-xl items-stretch sm:items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="size-4 absolute left-3 top-3 text-muted" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search descriptions, names, dates"
                  className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-olive/20"
                />
              </div>
              <button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white hover:bg-olive-deep whitespace-nowrap"
              >
                <Plus className="size-4" />
                Add entry
              </button>
            </div>
          </div>
          {loading ? (
            <p className="text-sm text-muted">Loading ledger…</p>
          ) : (
            <EntryTable
              entries={filtered}
              canDelete={canDelete}
              onEdit={(entry) => {
                setEditing(entry);
                setFormOpen(true);
              }}
              onDelete={onDelete}
            />
          )}
        </>
      )}

      {view === "insights" && (
        <>
          <div>
            <h2 className="display text-2xl sm:text-3xl">Insights</h2>
            <p className="text-sm text-muted">Spend, spice volume, and operating health</p>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Spices sold" value={formatKg(totals.kg)} />
            <Kpi label="Earnings" value={formatINR(totals.earnings)} hint="Quantity × price" />
            <Kpi label="Avg price / kg" value={formatINR(totals.kg ? totals.earnings / totals.kg : 0, 2)} />
            <Kpi
              label="Profit / loss"
              value={signedINR(totals.profit)}
              tone={totals.profit >= 0 ? "good" : "bad"}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {COST_CATEGORIES.map((cat) => (
              <Kpi
                key={cat.key}
                label={cat.label}
                value={formatINR(sumBy(entries, (e) => e[cat.key]))}
                className="last:col-span-2 sm:last:col-span-1"
              />
            ))}
          </div>
          <section className="min-w-0 rounded-2xl border border-line bg-white p-4">
            <h3 className="display text-xl">Category spend</h3>
            <CategoryBars entries={entries} />
          </section>
          <div className="grid gap-4 md:grid-cols-2">
            <section className="min-w-0 rounded-2xl border border-line bg-white p-4">
              <h3 className="display text-xl">Spice mix</h3>
              <SpiceMixChart entries={entries} />
            </section>
            <section className="min-w-0 rounded-2xl border border-line bg-white p-4">
              <h3 className="display text-xl">Earnings coverage</h3>
              <SpendTrendChart entries={entries} />
            </section>
          </div>
        </>
      )}

      <EntryForm open={formOpen} initial={editing} onClose={closeForm} onSave={onSave} />
    </div>
  );
}
