export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export const CATEGORY_COLORS = {
  Groceries: "#6366F1",
  Transport: "#22D3EE",
  Dining:    "#F59E0B",
  Shopping:  "#10B981",
  Health:    "#F472B6",
  Other:     "#94A3B8",
};

export const NAV_ITEMS = [
  { id: "upload",    label: "Upload" },
  { id: "receipts",  label: "Receipts" },
  { id: "dashboard", label: "Dashboard" },
  { id: "account",   label: "Account" },
];
