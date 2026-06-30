import { NAV_ITEMS } from "../constants";
import { UploadIcon, ListIcon, ChartIcon, UserIcon, ReceiptLogoIcon } from "./icons";

const NAV_ICONS = {
  upload:    UploadIcon,
  receipts:  ListIcon,
  dashboard: ChartIcon,
  account:   UserIcon,
};

export default function Sidebar({ activeTab, onTabChange, receiptCount, totalSpend, userName }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <ReceiptLogoIcon />
        </div>
        <span className="sidebar-logo-text">Receipto</span>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ id, label }) => {
          const Icon = NAV_ICONS[id];
          return (
            <button
              key={id}
              className={`nav-item${activeTab === id ? " active" : ""}`}
              onClick={() => onTabChange(id)}
            >
              <Icon />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {userName && (
          <div className="sidebar-user">
            <span className="sidebar-user-label">Signed in as</span>
            <span className="sidebar-user-name">{userName}</span>
          </div>
        )}
        <div className="footer-stat">
          <span className="footer-label">Total receipts</span>
          <span className="footer-value">{receiptCount}</span>
        </div>
        <div className="footer-stat">
          <span className="footer-label">This month</span>
          <span className="footer-value">${totalSpend.toFixed(2)}</span>
        </div>
      </div>
    </aside>
  );
}
