"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { COST_CATEGORIES } from "@/lib/calculations";
import { formatINR, formatKg } from "@/lib/format";
import type { LedgerComputed } from "@/lib/types";

function rupeeTooltip(props: Record<string, unknown>) {
  const active = Boolean(props.active);
  const label = props.label;
  const payload = (props.payload as
    | { name?: string; value?: number; color?: string }[]
    | undefined) ?? [];
  if (!active || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-sm">
      {label ? <p className="mb-1 font-medium">{String(label)}</p> : null}
      {payload.map((item) => (
        <p key={String(item.name)} style={{ color: item.color }}>
          {item.name}: {formatINR(Number(item.value) || 0)}
        </p>
      ))}
    </div>
  );
}

export function CostMixChart({ entries }: { entries: LedgerComputed[] }) {
  const data = COST_CATEGORIES.map((cat) => ({
    name: cat.label,
    value: entries.reduce((acc, entry) => acc + (entry[cat.key] || 0), 0),
    color: cat.color,
  })).filter((d) => d.value > 0);

  if (data.length === 0) {
    return <EmptyChart label="No costs to chart yet" />;
  }

  return (
    <div className="w-full min-w-0 h-[260px] sm:h-[280px]">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="46%"
            outerRadius="76%"
            paddingAngle={3}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip content={(props) => rupeeTooltip(props as Record<string, unknown>)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SpendTrendChart({ entries }: { entries: LedgerComputed[] }) {
  const byMonth = new Map<string, { cost: number; revenue: number }>();
  for (const entry of entries) {
    const key = entry.date.slice(0, 7) || "Unknown";
    const prev = byMonth.get(key) ?? { cost: 0, revenue: 0 };
    byMonth.set(key, {
      cost: prev.cost + entry.totalCost,
      revenue: prev.revenue + entry.revenue,
    });
  }
  const data = [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, values]) => ({ month, ...values }));

  if (data.length === 0) return <EmptyChart label="No monthly trend yet" />;

  return (
    <div className="w-full min-w-0 h-[260px] sm:h-[280px]">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#e4ddd0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} width={46} />
          <Tooltip content={(props) => rupeeTooltip(props as Record<string, unknown>)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="cost" name="Cost" fill="#3f5d32" radius={[6, 6, 0, 0]} />
          <Bar dataKey="revenue" name="Earnings / revenue" fill="#b45309" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBars({ entries }: { entries: LedgerComputed[] }) {
  const data = COST_CATEGORIES.map((cat) => ({
    name: cat.label,
    value: entries.reduce((acc, entry) => acc + (entry[cat.key] || 0), 0),
    fill: cat.color,
  }));

  return (
    <div className="w-full min-w-0 h-[280px] sm:h-[300px]">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e4ddd0" horizontal={false} />
          <XAxis type="number" tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
          <YAxis type="category" dataKey="name" width={112} tick={{ fontSize: 11 }} />
          <Tooltip content={(props) => rupeeTooltip(props as Record<string, unknown>)} />
          <Bar dataKey="value" name="Spend" radius={[0, 6, 6, 0]}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SpiceMixChart({ entries }: { entries: LedgerComputed[] }) {
  const byType = new Map<string, { kg: number; earnings: number }>();
  for (const entry of entries) {
    if (!entry.spicesQuantityKg && !entry.earnings) continue;
    const name = entry.spicesType.trim() || "Unspecified";
    const prev = byType.get(name) ?? { kg: 0, earnings: 0 };
    byType.set(name, {
      kg: prev.kg + entry.spicesQuantityKg,
      earnings: prev.earnings + entry.earnings,
    });
  }
  const data = [...byType.entries()].map(([name, values]) => ({
    name,
    value: values.earnings,
    kg: values.kg,
    color: name.toLowerCase().includes("elachi") || name.toLowerCase().includes("cardamom")
      ? "#3f5d32"
      : "#b45309",
  }));

  if (data.length === 0) return <EmptyChart label="No spice sales yet" />;

  return (
    <div className="w-full min-w-0 h-[260px] sm:h-[280px]">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="46%"
            outerRadius="76%"
            paddingAngle={3}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip
            content={(props) => {
              const payload = (props.payload ?? []) as unknown as {
                name?: string;
                value?: number;
                payload?: { kg?: number };
              }[];
              if (!props.active || payload.length === 0) return null;
              const item = payload[0];
              return (
                <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-sm">
                  <p className="font-medium">{item.name}</p>
                  <p>{formatKg(item.payload?.kg || 0)}</p>
                  <p>{formatINR(Number(item.value) || 0)}</p>
                </div>
              );
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="h-[260px] sm:h-[280px] grid place-items-center text-sm text-muted text-center px-4">
      {label}
    </div>
  );
}
