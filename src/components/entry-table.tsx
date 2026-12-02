"use client";

import { useState } from "react";
import { Paperclip, Pencil, Trash2 } from "lucide-react";
import { formatDate, formatDateTime, formatINR, formatKg, formatNumber, signedINR } from "@/lib/format";
import type { LedgerComputed } from "@/lib/types";
import { BillPreviewModal, type PreviewBillItem } from "./bill-preview-modal";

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
  const [previewBill, setPreviewBill] = useState<PreviewBillItem | null>(null);

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white/70 px-6 py-16 text-center">
        <p className="display text-2xl">No ledger rows yet</p>
        <p className="text-muted mt-2">Add a daily entry to start tracking costs and profit.</p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile card list */}
      <div className="space-y-3 md:hidden">
        {entries.map((entry) => {
          const costs = [
            {
              label: "Property",
              amount: entry.propertyRent,
              note: entry.propertyPaymentDescription,
            },
            {
              label: "Fertilizer",
              amount: entry.fertilizerCost,
              note: entry.fertilizerRemarks,
            },
            {
              label:
                entry.numberOfLabours > 0
                  ? `Labour (${formatNumber(entry.numberOfLabours)} hands)`
                  : "Labour",
              amount: entry.totalLabourCost,
              note: entry.labourDescription,
            },
            {
              label: "Transport",
              amount: entry.transportationCost,
              note: entry.transportationDescription,
            },
            {
              label: "Equipment",
              amount: entry.equipmentCost,
              note: entry.equipmentDescription,
            },
          ].filter((item) => item.amount > 0 || item.note.trim().length > 0);

          const bills = entry.bills ?? [];

          return (
            <article
              key={entry.id}
              className="rounded-2xl border border-line bg-white p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-sm">{formatDate(entry.date)}</p>
                    {entry.spicesType ? (
                      <span className="rounded-full bg-[#f7f3ea] px-2.5 py-0.5 text-xs text-muted">
                        {entry.spicesType}
                      </span>
                    ) : null}
                  </div>
                  <p
                    className={`display text-lg tabular-nums mt-0.5 ${
                      entry.profitLoss >= 0 ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {signedINR(entry.profitLoss)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    className="size-9 rounded-xl border border-line grid place-items-center hover:bg-[#fbf8f1]"
                    aria-label={`Edit entry for ${entry.date}`}
                  >
                    <Pencil className="size-4" />
                  </button>
                  {canDelete ? (
                    <button
                      type="button"
                      onClick={() => onDelete(entry)}
                      className="size-9 rounded-xl border border-line grid place-items-center hover:bg-red-50 text-red-700"
                      aria-label={`Delete entry for ${entry.date}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#f7f3ea] p-2.5 text-xs">
                <div className="min-w-0">
                  <p className="text-muted">Total cost</p>
                  <p className="font-medium tabular-nums truncate">{formatINR(entry.totalCost)}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-muted">Sold</p>
                  <p className="font-medium tabular-nums truncate">{formatKg(entry.spicesQuantityKg)}</p>
                  <p className="text-[11px] text-muted tabular-nums truncate">
                    @ {formatINR(entry.spicesPrice, 2)}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-muted">Revenue</p>
                  <p className="font-medium tabular-nums truncate">{formatINR(entry.revenue)}</p>
                </div>
              </div>

              {costs.length > 0 ? (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {costs.map((item) => (
                    <div key={item.label} className="rounded-xl border border-line/80 px-3 py-2 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <dt className="text-muted">{item.label}</dt>
                        <dd className="font-medium tabular-nums shrink-0">{formatINR(item.amount)}</dd>
                      </div>
                      {item.note ? (
                        <p className="mt-1 text-muted whitespace-pre-line break-words">{item.note}</p>
                      ) : null}
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-xs text-muted">No operating costs logged.</p>
              )}

              {bills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {bills.map((bill) => (
                    <button
                      key={bill.id}
                      type="button"
                      onClick={() =>
                        setPreviewBill({
                          fileName: bill.fileName,
                          mimeType: bill.mimeType,
                          sizeBytes: bill.sizeBytes,
                          url: `/api/bills/${bill.id}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-[#fbf8f1] px-2.5 py-1 text-xs hover:bg-[#f1eadc] max-w-full"
                    >
                      <Paperclip className="size-3 text-olive shrink-0" />
                      <span className="truncate max-w-[180px]">{bill.fileName}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="border-t border-line pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>Updated by {entry.updatedByName || "—"}</span>
                <span>{formatDateTime(entry.updatedAt)}</span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Tablet & desktop table */}
      <div className="hidden md:block w-full max-w-full overflow-x-auto rounded-2xl border border-line bg-white">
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
                "Bills",
                "Last update",
                "Actions",
              ].map((h) => (
                <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">
                  {h === "Actions" ? <span className="sr-only">Actions</span> : h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const bills = entry.bills ?? [];
              return (
                <tr key={entry.id} className="border-t border-line align-top hover:bg-[#fbf8f1]">
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(entry.date)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium tabular-nums">{formatINR(entry.propertyRent)}</p>
                    <p className="text-xs text-muted whitespace-pre-line max-w-[220px]">
                      {entry.propertyPaymentDescription || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium tabular-nums">{formatINR(entry.fertilizerCost)}</p>
                    <p className="text-xs text-muted max-w-[160px]">{entry.fertilizerRemarks || "—"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium tabular-nums">{formatINR(entry.totalLabourCost)}</p>
                    <p className="text-xs text-muted max-w-[160px]">{entry.labourDescription || "—"}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{formatNumber(entry.numberOfLabours)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium tabular-nums">{formatINR(entry.transportationCost)}</p>
                    <p className="text-xs text-muted max-w-[140px]">
                      {entry.transportationDescription || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium tabular-nums">{formatINR(entry.equipmentCost)}</p>
                    <p className="text-xs text-muted max-w-[140px]">{entry.equipmentDescription || "—"}</p>
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums whitespace-nowrap">
                    {formatINR(entry.totalCost)}
                  </td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                    {formatKg(entry.spicesQuantityKg)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{entry.spicesType || "—"}</td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                    {formatINR(entry.spicesPrice, 2)}
                  </td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{formatINR(entry.earnings)}</td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{formatINR(entry.revenue)}</td>
                  <td
                    className={`px-4 py-3 font-medium tabular-nums whitespace-nowrap ${
                      entry.profitLoss >= 0 ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {signedINR(entry.profitLoss)}
                  </td>
                  <td className="px-4 py-3">
                    {bills.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {bills.map((bill) => (
                          <button
                            key={bill.id}
                            type="button"
                            onClick={() =>
                              setPreviewBill({
                                fileName: bill.fileName,
                                mimeType: bill.mimeType,
                                sizeBytes: bill.sizeBytes,
                                url: `/api/bills/${bill.id}`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-[#fbf8f1] px-2 py-1 text-xs hover:bg-[#f1eadc] max-w-[150px]"
                          >
                            <Paperclip className="size-3 text-olive shrink-0" />
                            <span className="truncate">{bill.fileName}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-medium">{entry.updatedByName || "—"}</p>
                    <p className="text-xs text-muted">{formatDateTime(entry.updatedAt)}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(entry)}
                        className="size-8 rounded-lg border border-line grid place-items-center hover:bg-white"
                        aria-label="Edit"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      {canDelete ? (
                        <button
                          type="button"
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
              );
            })}
          </tbody>
        </table>
      </div>

      <BillPreviewModal bill={previewBill} onClose={() => setPreviewBill(null)} />
    </>
  );
}
