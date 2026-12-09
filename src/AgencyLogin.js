import React, { useState } from "react";
import { auth } from "./firebase";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { AuthShell, fs, PasswordInput, QK } from "./qkTheme";

export default function AgencyLogin({ onAuth, onBack, onRegister }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const fail = (msg) => { setError(msg); setShakeKey(k => k + 1); };

  const handleLogin = async () => {
    if (!email || !password) return fail("Please enter your email and password.");
    setLoading(true); setError("");
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      onAuth(result.user);
    } catch (err) {
      if (err.code === "auth/invalid-credential") fail("Incorrect email or password.");
      else fail("Login failed. Please try again.");
    }
    setLoading(false);
  };

  const handleReset = async () => {
    if (!email) return fail("Please enter your email address.");
    setLoading(true); setError("");
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess("Password reset email sent! Check your inbox.");
    } catch (err) {
      fail("Could not send reset email. Please check your email address.");
    }
    setLoading(false);
  };

  return (
    <AuthShell
      headline={mode === "login" ? <>Welcome<br /><span style={{ color: QK.lime }}>back.</span></> : <>Locked out?<br /><span style={{ color: QK.lime }}>No problem.</span></>}
      sub={mode === "login" ? "Your carers, documents and checks are waiting in your dashboard." : "We'll email you a secure link to set a new password."}
    >
      {onBack && <button onClick={onBack} style={fs.back}>← Back to home</button>}

      {mode === "login" && (
        <div key="login" className="qk-in">
          <h2 style={fs.title}>Agency login</h2>
          <div style={fs.sub}>Log in to your agency dashboard.</div>
          {error && <div key={shakeKey} className="qk-shake" style={fs.error}>⚠️ {error}</div>}
          <label style={fs.label}>Email address</label>
          <input style={fs.input} type="email" autoComplete="email" placeholder="admin@yourcare.co.uk" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <label style={fs.label}>Password</label>
            <button style={{ ...fs.link, fontSize: 13 }} onClick={() => { setMode("reset"); setError(""); }}>Forgot password?</button>
          </div>
          <PasswordInput placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} />
          <button style={{ ...fs.btn, marginTop: 6, opacity: loading ? 0.8 : 1 }} disabled={loading} onClick={handleLogin}>
            {loading ? <><span className="qk-spin" /> &nbsp;Logging in…</> : "Log in →"}
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "28px 0 18px", color: QK.muted, fontSize: 13, fontWeight: 700 }}>
            <div style={{ flex: 1, height: 2, background: QK.line }} /> NEW TO QUIKCARE? <div style={{ flex: 1, height: 2, background: QK.line }} />
          </div>
          <button style={fs.btnLime} onClick={onRegister}>Create an agency account →</button>
        </div>
      )}

      {mode === "reset" && (
        <div key="reset" className="qk-in">
          <h2 style={fs.title}>Reset password</h2>
          <div style={fs.sub}>Enter your email and we'll send you a reset link.</div>
          {error && <div key={shakeKey} className="qk-shake" style={fs.error}>⚠️ {error}</div>}
          {success && <div className="qk-pop" style={fs.success}>✅ {success}</div>}
          <label style={fs.label}>Email address</label>
          <input style={fs.input} type="email" placeholder="admin@yourcare.co.uk" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleReset()} />
          <button style={{ ...fs.btn, opacity: loading ? 0.8 : 1 }} disabled={loading} onClick={handleReset}>
            {loading ? <><span className="qk-spin" /> &nbsp;Sending…</> : "Send reset link →"}
          </button>
          <div style={{ textAlign: "center", marginTop: 22 }}>
            <button style={fs.link} onClick={() => { setMode("login"); setError(""); setSuccess(""); }}>← Back to login</button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
