import { API_BASE_URL } from "../constants";

async function parseJsonResponse(response) {
  const text = await response.text();
  if (!text) {
    throw new Error(
      response.ok
        ? "Server returned an empty response."
        : `Server error (${response.status}). Is the backend running on port 3001?`
    );
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `Server returned invalid JSON (${response.status}). Check backend logs.`
    );
  }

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
    image: receipt.imageUrl ?? null,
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
