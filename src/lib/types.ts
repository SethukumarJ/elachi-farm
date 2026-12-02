export type BillMeta = {
  id: string;
  entryId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdById: string;
  createdByName: string;
  createdAt: string;
};

export type LedgerEntry = {
  id: string;
  date: string;
  propertyRent: number;
  propertyPaymentDescription: string;
  fertilizerCost: number;
  fertilizerRemarks: string;
  totalLabourCost: number;
  numberOfLabours: number;
  labourDescription: string;
  transportationCost: number;
  transportationDescription: string;
  equipmentCost: number;
  equipmentDescription: string;
  spicesQuantityKg: number;
  spicesType: string;
  spicesPrice: number;
  createdById: string;
  createdByName: string;
  updatedById: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
  bills?: BillMeta[];
};

export type LedgerInput = Omit<
  LedgerEntry,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "createdById"
  | "createdByName"
  | "updatedById"
  | "updatedByName"
  | "bills"
>;

export type LedgerComputed = LedgerEntry & {
  totalCost: number;
  earnings: number;
  revenue: number;
  profitLoss: number;
};

export const SPICE_TYPES = [
  "Elachi",
  "Cardamom",
  "Black pepper",
  "Clove",
  "Nutmeg",
  "Cinnamon",
  "Ginger",
  "Turmeric",
  "Other",
];
