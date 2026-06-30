import { useEffect, useState } from "react";
import "./styles.css";

import Sidebar from "./components/Sidebar";
import UploadPage from "./pages/UploadPage";
import ReceiptsPage from "./pages/ReceiptsPage";
import DashboardPage from "./pages/DashboardPage";
import AccountPage from "./pages/AccountPage";
import LoginPage from "./pages/LoginPage";
import SignUpPage from "./pages/SignUpPage";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { fetchReceipts } from "./api/receipts";

function AppContent() {
  const { user, authView, setAuthView } = useAuth();
  const [activeTab, setActiveTab] = useState("upload");
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    fetchReceipts()
      .then(setReceipts)
      .catch((err) => setLoadError(err.message || "Failed to load receipts."))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    if (authView === "signup") {
      return <SignUpPage onSwitchToLogin={() => setAuthView("login")} />;
    }
    return <LoginPage onSwitchToSignUp={() => setAuthView("signup")} />;
  }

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
        userName={user.name}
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
        {!loading && activeTab === "account" && (
          <AccountPage />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
