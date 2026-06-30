import { Fragment, useState } from "react";
import { CATEGORY_COLORS } from "../constants";

export default function ReceiptsPage({ receipts, totalSpend }) {
  const [expandedId, setExpandedId] = useState(null);

  const toggleReceipt = (receipt) => {
    setExpandedId((prev) => (prev === receipt.id ? null : receipt.id));
  };

  return (
    <div className="tab-content tab-content--wide fade-in">
      <div className="page-header">
        <h1 className="page-title">Receipts</h1>
        <p className="page-subtitle">{receipts.length} receipts · ${totalSpend.toFixed(2)} total</p>
      </div>

      <ReceiptsTable
        receipts={receipts}
        expandedId={expandedId}
        onRowClick={toggleReceipt}
      />
    </div>
  );
}

function ReceiptsTable({ receipts, expandedId, onRowClick }) {
  return (
    <div className="table-wrap">
      <table className="receipts-table">
        <thead>
          <tr>
            {["Merchant", "Category", "Date", "Items", "Amount"].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {receipts.map((receipt) => {
            const expanded = expandedId === receipt.id;
            return (
              <Fragment key={receipt.id}>
                <ReceiptRow
                  receipt={receipt}
                  expanded={expanded}
                  onClick={() => onRowClick(receipt)}
                />
                {expanded && (
                  <tr className="receipt-expand-row">
                    <td colSpan={5}>
                      <ReceiptLineItems receipt={receipt} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ReceiptRow({ receipt, expanded, onClick }) {
  const color = CATEGORY_COLORS[receipt.category] || CATEGORY_COLORS.Other;
  return (
    <tr className={`receipt-row${expanded ? " expanded" : ""}`} onClick={onClick}>
      <td>
        <div className="merchant-cell">
          <span className={`expand-chevron${expanded ? " open" : ""}`} aria-hidden="true">›</span>
          <span className="merchant-dot" style={{ background: color }} />
          <span className="merchant-name">{receipt.merchant}</span>
        </div>
      </td>
      <td>
        <span
          className="category-badge"
          style={{ background: `${color}20`, color }}
        >
          {receipt.category}
        </span>
      </td>
      <td className="muted">{receipt.date}</td>
      <td className="muted">{receipt.items}</td>
      <td className="amount">${receipt.amount.toFixed(2)}</td>
    </tr>
  );
}

function ReceiptLineItems({ receipt }) {
  const lineItems = receipt.lineItems ?? [];

  return (
    <div className="receipt-expand-panel">
      <ReceiptSummary receipt={receipt} />

      {lineItems.length === 0 ? (
        <p className="line-items-empty">No line items recorded for this receipt.</p>
      ) : (
        <table className="line-items-table">
          <thead>
            <tr>
              {["Item", "Qty", "Unit Price", "Amount"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lineItems.map((item, index) => (
              <tr key={item.id ?? index}>
                <td className="line-item-description">{item.description || "—"}</td>
                <td className="muted">{item.quantity || "—"}</td>
                <td className="muted">{formatMoney(item.unitPrice)}</td>
                <td className="line-item-amount">{formatMoney(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {receipt.image && (
        <img src={receipt.image} alt="Receipt" className="detail-image" />
      )}
    </div>
  );
}

function ReceiptSummary({ receipt }) {
  const details = [
    receipt.paymentType && { label: "Payment", value: receipt.paymentType },
    receipt.tax != null && { label: "Tax", value: `$${receipt.tax.toFixed(2)}` },
    receipt.tip != null && { label: "Tip", value: `$${receipt.tip.toFixed(2)}` },
    receipt.currency && { label: "Currency", value: receipt.currency },
  ].filter(Boolean);

  if (!details.length) return null;

  return (
    <div className="receipt-summary-row">
      {details.map(({ label, value }) => (
        <div key={label} className="receipt-summary-item">
          <span className="receipt-summary-label">{label}</span>
          <span className="receipt-summary-value">{value}</span>
        </div>
      ))}
    </div>
  );
}

function formatMoney(value) {
  if (value == null || value === "") return "—";
  const cleaned = String(value).replace(/[^0-9.-]/g, "");
  if (!cleaned) return value;
  const number = Number.parseFloat(cleaned);
  return Number.isNaN(number) ? value : `$${number.toFixed(2)}`;
}
