"use client";

import { useEffect } from "react";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import { formatFileSize } from "@/lib/bill-client";

export type PreviewBillItem = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
};

export function BillPreviewModal({
  bill,
  onClose,
}: {
  bill: PreviewBillItem | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!bill) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bill, onClose]);

  if (!bill) return null;

  const isImage = bill.mimeType.startsWith("image/");
  const isPdf = bill.mimeType === "application/pdf" || bill.fileName.toLowerCase().endsWith(".pdf");

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${bill.fileName}`}
    >
      <button
        type="button"
        className="fixed inset-0 cursor-default"
        onClick={onClose}
        aria-label="Close preview"
      />
      <div className="relative z-10 w-full max-w-3xl rounded-2xl bg-surface border border-line overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line bg-white">
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{bill.fileName}</p>
            <p className="text-xs text-muted">{formatFileSize(bill.sizeBytes)}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={bill.url}
              target="_blank"
              rel="noreferrer"
              className="size-9 rounded-xl border border-line grid place-items-center hover:bg-surface"
              aria-label="Open in new tab"
              title="Open in new tab"
            >
              <ExternalLink className="size-4" />
            </a>
            <a
              href={bill.url}
              download={bill.fileName}
              className="size-9 rounded-xl border border-line grid place-items-center hover:bg-surface"
              aria-label="Download bill"
              title="Download"
            >
              <Download className="size-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="size-9 rounded-xl border border-line grid place-items-center hover:bg-surface"
              aria-label="Close preview"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#efeae0] p-3 sm:p-4 flex items-center justify-center min-h-[260px]">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bill.url}
              alt={bill.fileName}
              className="max-h-[72dvh] max-w-full rounded-xl object-contain shadow-sm"
            />
          ) : isPdf ? (
            <div className="w-full space-y-3">
              <iframe
                src={bill.url}
                title={bill.fileName}
                className="hidden sm:block w-full h-[65dvh] rounded-xl border border-line bg-white"
              />
              <div className="sm:hidden rounded-2xl border border-line bg-white p-6 text-center space-y-3">
                <FileText className="size-10 mx-auto text-olive" />
                <p className="text-sm font-medium break-all">{bill.fileName}</p>
                <a
                  href={bill.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white hover:bg-olive-deep"
                >
                  <ExternalLink className="size-4" />
                  Open PDF
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-white p-6 text-center space-y-3">
              <FileText className="size-10 mx-auto text-muted" />
              <p className="text-sm">{bill.fileName}</p>
              <a
                href={bill.url}
                download={bill.fileName}
                className="inline-flex items-center gap-2 rounded-xl bg-olive px-4 py-2.5 text-sm font-medium text-white"
              >
                <Download className="size-4" />
                Download file
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

