import { useState } from "react";
import { supabase } from "./supabase";

export default function Auth({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage("Check your email for a confirmation link!");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onLogin(data.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#030712", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Courier New', monospace" }}>
      <div style={{ width: "100%", maxWidth: "400px", padding: "24px" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
            <div style={{ width: "36px", height: "36px", background: "linear-gradient(135deg, #3b82f6, #8b5cf6)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", fontWeight: "bold", color: "white" }}>S</div>
            <span style={{ fontSize: "22px", fontWeight: "800", color: "white", letterSpacing: "0.05em" }}>Signal<span style={{ color: "#3b82f6" }}>IQ</span></span>
          </div>
          <p style={{ color: "#4b5563", fontSize: "13px", marginTop: "12px" }}>AI-powered stock intelligence</p>
        </div>

        {/* Card */}
        <div style={{ background: "#0a0f1a", border: "1px solid #111827", borderRadius: "16px", padding: "32px", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "2px", background: "linear-gradient(90deg, #3b82f6, #8b5cf6)" }} />

          <h2 style={{ fontSize: "20px", fontWeight: "700", color: "white", marginBottom: "8px" }}>
            {isSignUp ? "Create your account" : "Welcome back"}
          </h2>
          <p style={{ color: "#4b5563", fontSize: "13px", marginBottom: "28px" }}>
            {isSignUp ? "Start analyzing stocks with AI" : "Sign in to your SignalIQ account"}
          </p>

          {/* Email */}
          <div style={{ marginBottom: "16px" }}>
            <label style={{ color: "#6b7280", fontSize: "11px", letterSpacing: "0.1em", display: "block", marginBottom: "8px" }}>EMAIL</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@email.com"
              style={{ width: "100%", background: "#060d1a", border: "1px solid #1f2937", borderRadius: "8px", padding: "12px 16px", color: "white", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: "24px" }}>
            <label style={{ color: "#6b7280", fontSize: "11px", letterSpacing: "0.1em", display: "block", marginBottom: "8px" }}>PASSWORD</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSubmit()}
              placeholder="••••••••"
              style={{ width: "100%", background: "#060d1a", border: "1px solid #1f2937", borderRadius: "8px", padding: "12px 16px", color: "white", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}
            />
          </div>

          {/* Error / Success */}
          {error && (
            <div style={{ background: "#1a0a0a", border: "1px solid #7f1d1d", borderRadius: "8px", padding: "12px", marginBottom: "16px" }}>
              <p style={{ color: "#ef4444", fontSize: "13px", margin: 0 }}>⚠ {error}</p>
            </div>
          )}
          {message && (
            <div style={{ background: "#0a1a0a", border: "1px solid #14532d", borderRadius: "8px", padding: "12px", marginBottom: "16px" }}>
              <p style={{ color: "#10b981", fontSize: "13px", margin: 0 }}>✓ {message}</p>
            </div>
          )}

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{ width: "100%", background: loading ? "#1f2937" : "linear-gradient(135deg, #3b82f6, #8b5cf6)", border: "none", borderRadius: "8px", padding: "14px", color: "white", fontSize: "14px", fontWeight: "700", cursor: loading ? "not-allowed" : "pointer", fontFamily: "inherit", letterSpacing: "0.05em" }}>
            {loading ? "..." : isSignUp ? "CREATE ACCOUNT" : "SIGN IN"}
          </button>

          {/* Toggle */}
          <p style={{ textAlign: "center", marginTop: "20px", color: "#4b5563", fontSize: "13px" }}>
            {isSignUp ? "Already have an account? " : "Don't have an account? "}
            <span
              onClick={() => { setIsSignUp(!isSignUp); setError(""); setMessage(""); }}
              style={{ color: "#3b82f6", cursor: "pointer", fontWeight: "600" }}>
              {isSignUp ? "Sign in" : "Sign up"}
            </span>
          </p>
        </div>

        {/* Tier info */}
        <div style={{ display: "flex", justifyContent: "center", gap: "24px", marginTop: "24px" }}>
          {["Free • 5/week", "Pro • $19/mo", "Elite • $49/mo"].map(t => (
            <span key={t} style={{ color: "#1f2937", fontSize: "11px" }}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
