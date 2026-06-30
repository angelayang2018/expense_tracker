import { useState } from "react";
import { useAuth } from "../context/AuthContext";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function AccountPage() {
  const { user, logout, resetPassword, deleteAccount } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState(null);
  const [passwordSuccess, setPasswordSuccess] = useState(null);
  const [resetting, setResetting] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleResetPassword = (e) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmNewPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setResetting(true);
    try {
      resetPassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordSuccess("Password updated successfully.");
    } catch (err) {
      setPasswordError(err.message || "Could not reset password.");
    } finally {
      setResetting(false);
    }
  };

  const handleDeleteAccount = (e) => {
    e.preventDefault();
    setDeleteError(null);

    if (!confirmDelete) {
      setDeleteError("Check the box to confirm you want to delete your account.");
      return;
    }

    setDeleting(true);
    try {
      deleteAccount({ password: deletePassword });
    } catch (err) {
      setDeleteError(err.message || "Could not delete account.");
      setDeleting(false);
    }
  };

  return (
    <div className="tab-content tab-content--account fade-in">
      <div className="page-header">
        <h1 className="page-title">Account</h1>
        <p className="page-subtitle">Your profile and session settings.</p>
      </div>

      <div className="account-stack">
        <section className="account-card">
          <div className="account-avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <dl className="account-details">
            <div className="account-row">
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div className="account-row">
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div className="account-row">
              <dt>Member since</dt>
              <dd>{formatDate(user.createdAt)}</dd>
            </div>
          </dl>

          <button type="button" className="btn-secondary account-signout" onClick={logout}>
            Sign out
          </button>
        </section>

        <section className="account-card">
          <h2 className="account-section-title">Reset password</h2>
          <p className="account-section-subtitle">
            Choose a new password for your account.
          </p>

          <form className="auth-form account-form" onSubmit={handleResetPassword}>
            <label className="auth-field">
              <span className="auth-label">Current password</span>
              <input
                type="password"
                className="auth-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            <label className="auth-field">
              <span className="auth-label">New password</span>
              <input
                type="password"
                className="auth-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>

            <label className="auth-field">
              <span className="auth-label">Confirm new password</span>
              <input
                type="password"
                className="auth-input"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>

            {passwordError && <p className="auth-error">{passwordError}</p>}
            {passwordSuccess && <p className="account-success">{passwordSuccess}</p>}

            <button type="submit" className="btn-primary auth-submit" disabled={resetting}>
              {resetting ? "Updating…" : "Update password"}
            </button>
          </form>
        </section>

        <section className="account-card account-card--danger">
          <h2 className="account-section-title">Delete account</h2>
          <p className="account-section-subtitle">
            Permanently remove your account and sign out. This cannot be undone.
          </p>

          <form className="auth-form account-form" onSubmit={handleDeleteAccount}>
            <label className="auth-field">
              <span className="auth-label">Password</span>
              <input
                type="password"
                className="auth-input"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            <label className="account-checkbox">
              <input
                type="checkbox"
                checked={confirmDelete}
                onChange={(e) => setConfirmDelete(e.target.checked)}
              />
              <span>I understand this will permanently delete my account.</span>
            </label>

            {deleteError && <p className="auth-error">{deleteError}</p>}

            <button type="submit" className="btn-danger auth-submit" disabled={deleting}>
              {deleting ? "Deleting…" : "Delete account"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
