import { CATEGORY_COLORS } from "../constants";

export default function DashboardPage({ receipts }) {
  const totalSpend = receipts.reduce((sum, r) => sum + r.amount, 0);

  const categoryTotals = receipts.reduce((acc, r) => {
    acc[r.category] = (acc[r.category] || 0) + r.amount;
    return acc;
  }, {});

  const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

  const stats = [
    { label: "Total Spent",     value: `$${totalSpend.toFixed(2)}`,                    sub: `${receipts.length} receipts`    },
    { label: "Avg per Receipt", value: `$${receipts.length ? (totalSpend / receipts.length).toFixed(2) : "0.00"}`, sub: "per transaction"               },
    { label: "Top Category",    value: topCategory?.[0] || "—",                         sub: topCategory ? `$${topCategory[1].toFixed(2)}` : "" },
    { label: "Categories",      value: Object.keys(categoryTotals).length,              sub: "distinct types"                 },
  ];

  return (
    <div className="tab-content tab-content--wide fade-in">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Spending overview across all uploaded receipts.</p>
      </div>

      <div className="stats-row">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <div className="charts-row">
        <CategoryChart categoryTotals={categoryTotals} totalSpend={totalSpend} />
        <ActivityList receipts={receipts} />
      </div>
    </div>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div className="stat-card">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      <p className="stat-sub">{sub}</p>
    </div>
  );
}

function CategoryChart({ categoryTotals, totalSpend }) {
  const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  return (
    <div className="chart-card">
      <p className="chart-title">Spending by Category</p>
      <div className="category-bars">
        {sorted.map(([category, amount]) => {
          const pct = (amount / totalSpend) * 100;
          const color = CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
          return (
            <div key={category} className="bar-row">
              <div className="bar-meta">
                <span className="bar-label">{category}</span>
                <span className="bar-amount">${amount.toFixed(2)}</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
              </div>
              <span className="bar-pct">{pct.toFixed(0)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActivityList({ receipts }) {
  return (
    <div className="chart-card">
      <p className="chart-title">Recent Activity</p>
      <div className="activity-list">
        {receipts.slice(0, 6).map((receipt) => {
          const color = CATEGORY_COLORS[receipt.category] || CATEGORY_COLORS.Other;
          return (
            <div key={receipt.id} className="activity-row">
              <span className="activity-dot" style={{ background: color }} />
              <div className="activity-info">
                <span className="activity-merchant">{receipt.merchant}</span>
                <span className="activity-date">{receipt.date}</span>
              </div>
              <span className="activity-amount">${receipt.amount.toFixed(2)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
