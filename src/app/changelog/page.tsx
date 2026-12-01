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
        <h2 className="display text-3xl">Change log</h2>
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
                <div className="mt-3 overflow-x-auto">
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
                          <td className="py-1.5 pr-4 whitespace-pre-wrap text-muted">{change.from}</td>
                          <td className="py-1.5 whitespace-pre-wrap">{change.to}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
