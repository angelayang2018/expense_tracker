import { API_BASE_URL } from "../constants";

async function parseJsonResponse(response) {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

export function normalizeReceipt(receipt) {
  return {
    id: receipt.id,
    merchant: receipt.merchant || "Unknown Merchant",
    category: receipt.category || "Other",
    amount: receipt.amount ?? 0,
    date: receipt.date || new Date().toISOString().split("T")[0],
    items: receipt.items ?? receipt.lineItems?.length ?? 0,
    tax: receipt.tax,
    tip: receipt.tip,
    currency: receipt.currency,
    paymentType: receipt.paymentType,
    lineItems: receipt.lineItems ?? [],
  };
}

export async function fetchReceipts() {
  const response = await fetch(`${API_BASE_URL}/api/receipts`);
  const data = await parseJsonResponse(response);
  return data.map(normalizeReceipt);
}

export async function processReceipt(file) {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_BASE_URL}/api/process-receipt`, {
    method: "POST",
    body: formData,
  });

  const data = await parseJsonResponse(response);
  return normalizeReceipt(data);
}
