import { useState } from "react";
import { ReceiptLogoIcon } from "../components/icons";
import { useAuth } from "../context/AuthContext";

export default function LoginPage({ onSwitchToSignUp }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      login({ email, password });
    } catch (err) {
      setError(err.message || "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card fade-in">
        <div className="auth-brand">
          <div className="sidebar-logo-icon">
            <ReceiptLogoIcon />
          </div>
          <span className="auth-brand-text">Receipto</span>
        </div>

        <div className="page-header auth-header">
          <h1 className="page-title">Welcome back</h1>
          <p className="page-subtitle">Sign in to manage your receipts.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span className="auth-label">Email</span>
            <input
              type="email"
              className="auth-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="auth-field">
            <span className="auth-label">Password</span>
            <input
              type="password"
              className="auth-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              autoComplete="current-password"
              required
            />
          </label>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="btn-primary auth-submit" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          Don&apos;t have an account?{" "}
          <button type="button" className="auth-link" onClick={onSwitchToSignUp}>
            Sign up
          </button>
        </p>
      </div>
    </div>
  );
}
