"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, FileText, Paperclip, Trash2, Upload, X } from "lucide-react";
import { formatFileSize, prepareBillFile } from "@/lib/bill-client";
import { computeEntry } from "@/lib/calculations";
import { formatINR, formatKg, signedINR } from "@/lib/format";
import { SPICE_TYPES, type BillMeta, type LedgerComputed, type LedgerInput } from "@/lib/types";
import { BillPreviewModal, type PreviewBillItem } from "./bill-preview-modal";
import { CameraModal } from "./camera-modal";

const empty: LedgerInput = {
  date: new Date().toISOString().slice(0, 10),
  propertyRent: 0,
  propertyPaymentDescription: "",
  fertilizerCost: 0,
  fertilizerRemarks: "",
  totalLabourCost: 0,
  numberOfLabours: 0,
  labourDescription: "",
  transportationCost: 0,
  transportationDescription: "",
  equipmentCost: 0,
  equipmentDescription: "",
  spicesQuantityKg: 0,
  spicesType: "Elachi",
  spicesPrice: 0,
};

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-olive focus:ring-2 focus:ring-olive/15";

export type BillFormChanges = {
  files: File[];
  removedBillIds: string[];
};

type QueuedBill = {
  key: string;
  file: File;
  previewUrl: string;
};

const MAX_BILL_BYTES = 5 * 1024 * 1024;

export function EntryForm({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial?: LedgerComputed | null;
  onClose: () => void;
  onSave: (input: LedgerInput, id?: string, billChanges?: BillFormChanges) => Promise<void>;
}) {
  const [form, setForm] = useState<LedgerInput>(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [existingBills, setExistingBills] = useState<BillMeta[]>([]);
  const [removedBillIds, setRemovedBillIds] = useState<string[]>([]);
  const [queuedBills, setQueuedBills] = useState<QueuedBill[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [previewBill, setPreviewBill] = useState<PreviewBillItem | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const queuedBillsRef = useRef<QueuedBill[]>([]);

  useEffect(() => {
    queuedBillsRef.current = queuedBills;
  }, [queuedBills]);

  useEffect(() => {
    return () => {
      for (const item of queuedBillsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    for (const item of queuedBillsRef.current) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setQueuedBills([]);
    setRemovedBillIds([]);
    if (initial) {
      setForm({
        date: initial.date,
        propertyRent: initial.propertyRent,
        propertyPaymentDescription: initial.propertyPaymentDescription,
        fertilizerCost: initial.fertilizerCost,
        fertilizerRemarks: initial.fertilizerRemarks,
        totalLabourCost: initial.totalLabourCost,
        numberOfLabours: initial.numberOfLabours,
        labourDescription: initial.labourDescription,
        transportationCost: initial.transportationCost,
        transportationDescription: initial.transportationDescription,
        equipmentCost: initial.equipmentCost,
        equipmentDescription: initial.equipmentDescription,
        spicesQuantityKg: initial.spicesQuantityKg,
        spicesType: initial.spicesType,
        spicesPrice: initial.spicesPrice,
      });
      setExistingBills(initial.bills ?? []);
    } else {
      setForm({ ...empty, date: new Date().toISOString().slice(0, 10) });
      setExistingBills([]);
    }
    setError("");
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !cameraOpen && !previewBill) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, cameraOpen, previewBill]);

  const preview = useMemo(
    () =>
      computeEntry({
        id: "preview",
        createdAt: "",
        updatedAt: "",
        createdById: "",
        createdByName: "",
        updatedById: "",
        updatedByName: "",
        ...form,
      }),
    [form],
  );

  function set<K extends keyof LedgerInput>(key: K, value: LedgerInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function addBillFiles(rawFiles: FileList | File[]) {
    const incoming = Array.from(rawFiles);
    if (incoming.length === 0) return;

    const prepared: QueuedBill[] = [];
    for (const raw of incoming) {
      const mime = (raw.type || "").toLowerCase();
      const isSupported =
        mime.startsWith("image/") ||
        mime === "application/pdf" ||
        raw.name.toLowerCase().endsWith(".pdf");
      if (!isSupported) {
        setError(`"${raw.name}" is not a supported bill format. Upload an image or PDF.`);
        continue;
      }
      const processed = await prepareBillFile(raw);
      if (processed.size > MAX_BILL_BYTES) {
        setError(`"${processed.name}" is too large (${formatFileSize(processed.size)}). Max size is 5 MB.`);
        continue;
      }
      prepared.push({
        key: `${processed.name}-${processed.size}-${Date.now()}-${Math.random()}`,
        file: processed,
        previewUrl: URL.createObjectURL(processed),
      });
    }

    if (prepared.length > 0) {
      setQueuedBills((prev) => [...prev, ...prepared]);
    }
  }

  function removeQueuedBill(key: string) {
    setQueuedBills((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.key !== key);
    });
  }

  function markExistingBillRemoved(id: string) {
    setExistingBills((prev) => prev.filter((bill) => bill.id !== id));
    setRemovedBillIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(form, initial?.id, {
        files: queuedBills.map((item) => item.file),
        removedBillIds,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Daily ledger entry">
      <button
        type="button"
        className="fixed inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close"
      />
      <aside className="relative z-10 w-full sm:max-w-xl bg-surface h-dvh overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur border-b border-line px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">
              {initial ? "Update record" : "Create record"}
            </p>
            <h2 className="display text-xl sm:text-2xl truncate">Daily ledger entry</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-9 rounded-full border border-line bg-white/70 grid place-items-center hover:bg-white shrink-0"
            aria-label="Close entry form"
          >
            <X className="size-4" />
          </button>
        </div>
        <form onSubmit={submit} className="p-4 sm:p-6 pb-8 space-y-5 sm:space-y-6">
          <Field label="Date">
            <input
              type="date"
              required
              className={inputClass}
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </Field>

          <section className="rounded-2xl border border-line bg-white p-4 space-y-3">
            <h3 className="font-medium">Property rent / brokerages</h3>
            <Field label="Amount">
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.propertyRent}
                onChange={(e) => set("propertyRent", Number(e.target.value))}
              />
            </Field>
            <Field label="Payment description">
              <textarea
                rows={3}
                className={inputClass}
                placeholder="Rent, brokerage, other names..."
                value={form.propertyPaymentDescription}
                onChange={(e) =>
                  set("propertyPaymentDescription", e.target.value)
                }
              />
            </Field>
          </section>

          <section className="rounded-2xl border border-line bg-white p-4 space-y-3">
            <h3 className="font-medium">Fertilizer</h3>
            <Field label="Cost">
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.fertilizerCost}
                onChange={(e) => set("fertilizerCost", Number(e.target.value))}
              />
            </Field>
            <Field label="Remarks">
              <textarea
                rows={2}
                className={inputClass}
                value={form.fertilizerRemarks}
                onChange={(e) => set("fertilizerRemarks", e.target.value)}
              />
            </Field>
          </section>

          <section className="rounded-2xl border border-line bg-white p-4 space-y-3">
            <h3 className="font-medium">Labour</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Total labour cost">
                <input
                  type="number"
                  min={0}
                  className={inputClass}
                  value={form.totalLabourCost}
                  onChange={(e) =>
                    set("totalLabourCost", Number(e.target.value))
                  }
                />
              </Field>
              <Field label="Number of labours">
                <input
                  type="number"
                  min={0}
                  className={inputClass}
                  value={form.numberOfLabours}
                  onChange={(e) =>
                    set("numberOfLabours", Number(e.target.value))
                  }
                />
              </Field>
            </div>
            <Field label="Labour description">
              <textarea
                rows={2}
                className={inputClass}
                placeholder="Name - amount"
                value={form.labourDescription}
                onChange={(e) => set("labourDescription", e.target.value)}
              />
            </Field>
          </section>

          <section className="rounded-2xl border border-line bg-white p-4 space-y-3">
            <h3 className="font-medium">Transportation</h3>
            <Field label="Cost">
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.transportationCost}
                onChange={(e) =>
                  set("transportationCost", Number(e.target.value))
                }
              />
            </Field>
            <Field label="Description">
              <textarea
                rows={2}
                className={inputClass}
                value={form.transportationDescription}
                onChange={(e) =>
                  set("transportationDescription", e.target.value)
                }
              />
            </Field>
          </section>

          <section className="rounded-2xl border border-line bg-white p-4 space-y-3">
            <h3 className="font-medium">Equipment</h3>
            <Field label="Cost">
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.equipmentCost}
                onChange={(e) => set("equipmentCost", Number(e.target.value))}
              />
            </Field>
            <Field label="Description">
              <textarea
                rows={2}
                className={inputClass}
                value={form.equipmentDescription}
                onChange={(e) => set("equipmentDescription", e.target.value)}
              />
            </Field>
          </section>

          <section className="rounded-2xl border border-line bg-white p-4 space-y-3">
            <h3 className="font-medium">Spice sales</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Quantity (kg)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputClass}
                  value={form.spicesQuantityKg}
                  onChange={(e) =>
                    set("spicesQuantityKg", Number(e.target.value))
                  }
                />
              </Field>
              <Field label="Price per kg">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputClass}
                  value={form.spicesPrice}
                  onChange={(e) => set("spicesPrice", Number(e.target.value))}
                />
              </Field>
            </div>
            <Field label="Spice type">
              <input
                list="spice-types"
                className={inputClass}
                placeholder="Elachi, pepper..."
                value={form.spicesType}
                onChange={(e) => set("spicesType", e.target.value)}
              />
              <datalist id="spice-types">
                {SPICE_TYPES.map((type) => (
                  <option key={type} value={type} />
                ))}
              </datalist>
            </Field>
            <p className="text-sm text-muted">
              Earnings (qty × price) and revenue are calculated automatically.
            </p>
          </section>

          <section
            className={`rounded-2xl border bg-white p-4 space-y-3 transition ${
              dragging ? "border-olive ring-2 ring-olive/20 bg-[#f7f3ea]" : "border-line"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (e.dataTransfer.files?.length) {
                addBillFiles(e.dataTransfer.files);
              }
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-medium flex items-center gap-2">
                  <Paperclip className="size-4 text-olive" />
                  Bills & receipts
                </h3>
                <p className="text-xs text-muted">
                  Take a photo with your camera or upload image / PDF bills (max 5 MB each).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-olive/30 bg-[#f7f3ea] px-3 py-2.5 text-sm font-medium text-olive-deep hover:bg-[#efe8d8]"
              >
                <Camera className="size-4 shrink-0" />
                <span>Take photo</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-medium hover:bg-surface"
              >
                <Upload className="size-4 shrink-0" />
                <span>Upload file</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,application/pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    addBillFiles(e.target.files);
                  }
                  e.target.value = "";
                }}
              />
            </div>

            {existingBills.length > 0 || queuedBills.length > 0 ? (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {existingBills.map((bill) => {
                  const isImage = bill.mimeType.startsWith("image/");
                  const billUrl = `/api/bills/${bill.id}`;
                  return (
                    <li
                      key={bill.id}
                      className="flex items-center gap-2.5 rounded-xl border border-line bg-[#fbf8f1] p-2 min-w-0"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewBill({
                            fileName: bill.fileName,
                            mimeType: bill.mimeType,
                            sizeBytes: bill.sizeBytes,
                            url: billUrl,
                          })
                        }
                        className="size-11 rounded-lg border border-line bg-white overflow-hidden grid place-items-center shrink-0"
                        aria-label={`Preview ${bill.fileName}`}
                      >
                        {isImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={billUrl}
                            alt={bill.fileName}
                            className="size-full object-cover"
                          />
                        ) : (
                          <FileText className="size-5 text-olive" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewBill({
                            fileName: bill.fileName,
                            mimeType: bill.mimeType,
                            sizeBytes: bill.sizeBytes,
                            url: billUrl,
                          })
                        }
                        className="flex-1 min-w-0 text-left"
                      >
                        <p className="text-xs font-medium truncate">{bill.fileName}</p>
                        <p className="text-[11px] text-muted">
                          Saved · {formatFileSize(bill.sizeBytes)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => markExistingBillRemoved(bill.id)}
                        className="size-8 rounded-lg hover:bg-red-50 text-red-700 grid place-items-center shrink-0"
                        aria-label={`Remove ${bill.fileName}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  );
                })}

                {queuedBills.map((item) => {
                  const isImage = item.file.type.startsWith("image/");
                  return (
                    <li
                      key={item.key}
                      className="flex items-center gap-2.5 rounded-xl border border-olive/30 bg-emerald-50/40 p-2 min-w-0"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewBill({
                            fileName: item.file.name,
                            mimeType: item.file.type || "application/octet-stream",
                            sizeBytes: item.file.size,
                            url: item.previewUrl,
                          })
                        }
                        className="size-11 rounded-lg border border-line bg-white overflow-hidden grid place-items-center shrink-0"
                        aria-label={`Preview ${item.file.name}`}
                      >
                        {isImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.previewUrl}
                            alt={item.file.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <FileText className="size-5 text-olive" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewBill({
                            fileName: item.file.name,
                            mimeType: item.file.type || "application/octet-stream",
                            sizeBytes: item.file.size,
                            url: item.previewUrl,
                          })
                        }
                        className="flex-1 min-w-0 text-left"
                      >
                        <p className="text-xs font-medium truncate">{item.file.name}</p>
                        <p className="text-[11px] text-emerald-800">
                          Ready to upload · {formatFileSize(item.file.size)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeQueuedBill(item.key)}
                        className="size-8 rounded-lg hover:bg-red-50 text-red-700 grid place-items-center shrink-0"
                        aria-label={`Remove ${item.file.name}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>

          <div className="rounded-2xl bg-olive-deep text-[#f4efe4] p-4 grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#c9c2b3]">Total cost</p>
              <p className="text-base sm:text-lg font-medium tabular-nums break-words">
                {formatINR(preview.totalCost)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#c9c2b3]">Quantity</p>
              <p className="text-base sm:text-lg font-medium tabular-nums break-words">
                {formatKg(form.spicesQuantityKg)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#c9c2b3]">Earnings / revenue</p>
              <p className="text-base sm:text-lg font-medium tabular-nums break-words">
                {formatINR(preview.earnings)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#c9c2b3]">Profit / loss</p>
              <p className="text-base sm:text-lg font-medium tabular-nums break-words">
                {signedINR(preview.profitLoss)}
              </p>
            </div>
          </div>

          {error ? <p className="text-sm text-red-700">{error}</p> : null}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-line py-2.5 text-sm hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-olive text-white py-2.5 text-sm font-medium hover:bg-olive-deep disabled:opacity-60"
            >
              {saving ? "Saving..." : initial ? "Update entry" : "Create entry"}
            </button>
          </div>
        </form>
      </aside>
      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => {
          addBillFiles([file]);
        }}
      />
      <BillPreviewModal bill={previewBill} onClose={() => setPreviewBill(null)} />
    </div>
  );
}
