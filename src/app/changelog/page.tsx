"use client";

import { useEffect, useState } from "react";
import type { ChangeLogEntry } from "@/lib/changelog-types";
import { formatDateTime } from "@/lib/format";

export default function ChangelogPage() {
  const [logs, setLogs] = useState<ChangeLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/changelog")
      .then((res) => (res.ok ? res.json() : []))
      .then(setLogs)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="display text-2xl sm:text-3xl">Change log</h2>
        <p className="text-sm text-muted">
          Every create, update, and delete is recorded with who made the change.
        </p>
      </div>
      {loading ? (
        <p className="text-sm text-muted">Loading activity…</p>
      ) : logs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white/70 px-6 py-16 text-center">
          <p className="display text-2xl">No activity yet</p>
          <p className="text-muted mt-2">New and updated ledger rows will appear here.</p>
        </div>
      ) : (
        <ol className="space-y-3">
          {logs.map((log) => (
            <li key={log.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{log.summary}</p>
                  <p className="text-sm text-muted">
                    {log.actorName} · {log.actorRole} · {log.entity}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs capitalize ${
                    log.action === "created"
                      ? "bg-emerald-50 text-emerald-800"
                      : log.action === "deleted"
                        ? "bg-red-50 text-red-800"
                        : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {log.action}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">{formatDateTime(log.at)}</p>
              {log.changes.length > 0 ? (
                <>
                  {/* Mobile stacked diff */}
                  <div className="mt-3 space-y-2 sm:hidden">
                    {log.changes.map((change) => (
                      <div
                        key={`${log.id}-${change.field}-mobile`}
                        className="rounded-xl border border-line/80 bg-[#fbf8f1] p-2.5 text-xs space-y-1"
                      >
                        <p className="font-medium">{change.field}</p>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] text-muted">From</p>
                            <p className="whitespace-pre-wrap break-words text-muted">{change.from}</p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] text-muted">To</p>
                            <p className="whitespace-pre-wrap break-words">{change.to}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Tablet & desktop diff table */}
                  <div className="mt-3 hidden sm:block overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="text-left text-muted">
                        <tr>
                          <th className="py-1 pr-4 font-medium">Field</th>
                          <th className="py-1 pr-4 font-medium">From</th>
                          <th className="py-1 font-medium">To</th>
                        </tr>
                      </thead>
                      <tbody>
                        {log.changes.map((change) => (
                          <tr key={`${log.id}-${change.field}`} className="border-t border-line align-top">
                            <td className="py-1.5 pr-4 whitespace-nowrap">{change.field}</td>
                            <td className="py-1.5 pr-4 whitespace-pre-wrap break-words text-muted">
                              {change.from}
                            </td>
                            <td className="py-1.5 whitespace-pre-wrap break-words">{change.to}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
