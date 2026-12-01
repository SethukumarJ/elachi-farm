import type { LedgerComputed, LedgerEntry } from "./types";

export function spiceEarnings(quantityKg: number, price: number) {
  return (quantityKg || 0) * (price || 0);
}

export function computeEntry(entry: LedgerEntry): LedgerComputed {
  const totalCost =
    (entry.propertyRent || 0) +
    (entry.fertilizerCost || 0) +
    (entry.totalLabourCost || 0) +
    (entry.transportationCost || 0) +
    (entry.equipmentCost || 0);
  const earnings = spiceEarnings(entry.spicesQuantityKg, entry.spicesPrice);
  const revenue = earnings;
  const profitLoss = revenue - totalCost;
  return { ...entry, totalCost, earnings, revenue, profitLoss };
}

export function sumBy<T>(items: T[], pick: (item: T) => number) {
  return items.reduce((acc, item) => acc + (pick(item) || 0), 0);
}

export const COST_CATEGORIES = [
  { key: "propertyRent", label: "Property / brokerage", color: "#3f6212" },
  { key: "fertilizerCost", label: "Fertilizer", color: "#65a30d" },
  { key: "totalLabourCost", label: "Labour", color: "#b45309" },
  { key: "transportationCost", label: "Transportation", color: "#0f766e" },
  { key: "equipmentCost", label: "Equipment", color: "#7c3aed" },
] as const;
