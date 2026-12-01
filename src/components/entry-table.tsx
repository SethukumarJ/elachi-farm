"use client";

import { Pencil, Trash2 } from "lucide-react";
import { formatDate, formatDateTime, formatINR, formatKg, formatNumber, signedINR } from "@/lib/format";
import type { LedgerComputed } from "@/lib/types";

export function EntryTable({
  entries,
  onEdit,
  onDelete,
  canDelete = true,
}: {
  entries: LedgerComputed[];
  onEdit: (entry: LedgerComputed) => void;
  onDelete: (entry: LedgerComputed) => void;
  canDelete?: boolean;
}) {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white/70 px-6 py-16 text-center">
        <p className="display text-2xl">No ledger rows yet</p>
        <p className="text-muted mt-2">Add a daily entry to start tracking costs and profit.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="min-w-[1480px] w-full text-sm">
        <thead className="bg-[#f7f3ea] text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            {[
              "Date",
              "Property",
              "Fertilizer",
              "Labour",
              "Hands",
              "Transport",
              "Equipment",
              "Total cost",
              "Qty (kg)",
              "Spice type",
              "Spice price",
              "Earnings",
              "Revenue",
              "P/L",
              "Last update",
              "",
            ].map((h) => (
              <th key={h} className="px-4 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="border-t border-line align-top hover:bg-[#fbf8f1]">
              <td className="px-4 py-3 whitespace-nowrap">{formatDate(entry.date)}</td>
              <td className="px-4 py-3">
                <p className="font-medium">{formatINR(entry.propertyRent)}</p>
                <p className="text-xs text-muted whitespace-pre-line max-w-[220px]">
                  {entry.propertyPaymentDescription || "—"}
                </p>
              </td>
              <td className="px-4 py-3">
                <p className="font-medium">{formatINR(entry.fertilizerCost)}</p>
                <p className="text-xs text-muted max-w-[160px]">{entry.fertilizerRemarks || "—"}</p>
              </td>
              <td className="px-4 py-3">
                <p className="font-medium">{formatINR(entry.totalLabourCost)}</p>
                <p className="text-xs text-muted max-w-[160px]">{entry.labourDescription || "—"}</p>
              </td>
              <td className="px-4 py-3">{formatNumber(entry.numberOfLabours)}</td>
              <td className="px-4 py-3">
                <p className="font-medium">{formatINR(entry.transportationCost)}</p>
                <p className="text-xs text-muted max-w-[140px]">
                  {entry.transportationDescription || "—"}
                </p>
              </td>
              <td className="px-4 py-3">
                <p className="font-medium">{formatINR(entry.equipmentCost)}</p>
                <p className="text-xs text-muted max-w-[140px]">{entry.equipmentDescription || "—"}</p>
              </td>
              <td className="px-4 py-3 font-medium">{formatINR(entry.totalCost)}</td>
              <td className="px-4 py-3">{formatKg(entry.spicesQuantityKg)}</td>
              <td className="px-4 py-3">{entry.spicesType || "—"}</td>
              <td className="px-4 py-3">{formatINR(entry.spicesPrice, 2)}</td>
              <td className="px-4 py-3">{formatINR(entry.earnings)}</td>
              <td className="px-4 py-3">{formatINR(entry.revenue)}</td>
              <td
                className={`px-4 py-3 font-medium ${
                  entry.profitLoss >= 0 ? "text-emerald-700" : "text-red-700"
                }`}
              >
                {signedINR(entry.profitLoss)}
              </td>
              <td className="px-4 py-3">
                <p className="font-medium">{entry.updatedByName || "—"}</p>
                <p className="text-xs text-muted">{formatDateTime(entry.updatedAt)}</p>
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-1">
                  <button
                    onClick={() => onEdit(entry)}
                    className="size-8 rounded-lg border border-line grid place-items-center hover:bg-white"
                    aria-label="Edit"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  {canDelete ? (
                    <button
                      onClick={() => onDelete(entry)}
                      className="size-8 rounded-lg border border-line grid place-items-center hover:bg-red-50 text-red-700"
                      aria-label="Delete"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
