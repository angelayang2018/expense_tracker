import { useEffect, useState } from "react";
import "./styles.css";

import Sidebar from "./components/Sidebar";
import UploadPage from "./pages/UploadPage";
import ReceiptsPage from "./pages/ReceiptsPage";
import DashboardPage from "./pages/DashboardPage";
import { fetchReceipts } from "./api/receipts";

export default function App() {
  const [activeTab, setActiveTab] = useState("upload");
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    fetchReceipts()
      .then(setReceipts)
      .catch((err) => setLoadError(err.message || "Failed to load receipts."))
      .finally(() => setLoading(false));
  }, []);

  const totalSpend = receipts.reduce((sum, r) => sum + r.amount, 0);

  const handleUploadComplete = (newReceipts) => {
    setReceipts((prev) => [...newReceipts, ...prev]);
    setActiveTab("receipts");
  };

  return (
    <div className="app-root">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        receiptCount={receipts.length}
        totalSpend={totalSpend}
      />

      <main className="app-main">
        {loading && (
          <p className="page-subtitle">Loading receipts…</p>
        )}

        {!loading && loadError && (
          <p className="upload-error">{loadError}</p>
        )}

        {!loading && activeTab === "upload" && (
          <UploadPage onUploadComplete={handleUploadComplete} />
        )}
        {!loading && activeTab === "receipts" && (
          <ReceiptsPage receipts={receipts} totalSpend={totalSpend} />
        )}
        {!loading && activeTab === "dashboard" && (
          <DashboardPage receipts={receipts} />
        )}
      </main>
    </div>
  );
}
