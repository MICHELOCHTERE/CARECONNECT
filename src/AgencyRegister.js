import React, { useState, useEffect } from "react";
import { auth, db } from "./firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { AuthShell, fs, PasswordInput, QK, QkGlobal, Logo } from "./qkTheme";

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const PRO_FEATURES = ["Unlimited applications", "Branded apply link", "References & DBS", "Unlimited admins", "PDF & CSV export", "Priority support"];

function LoadingScreen() {
  return (
    <div className="qkx" style={{ minHeight: "100vh", background: QK.ink, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
      <QkGlobal />
      <div className="qk-grid-bg" />
      <div style={{ textAlign: "center", position: "relative" }}>
        <div className="qk-float" style={{ display: "inline-block", marginBottom: 24 }}><Logo dark size={56} /></div>
        <div className="qk-h" style={{ color: "white", fontSize: 32 }}><span className="qk-spin" style={{ color: QK.lime, marginRight: 12 }} />Verifying payment…</div>
        <div style={{ color: "rgba(255,255,255,.6)", marginTop: 10 }}>This only takes a second.</div>
      </div>
    </div>
  );
}

function PaymentRequired({ onBack, onEmailVerify }) {
  const [lookupEmail, setLookupEmail] = useState("");
  const [looking, setLooking] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [paying, setPaying] = useState(false);
  const [showLookup, setShowLookup] = useState(false);

  const handleEmailLookup = async () => {
    if (!lookupEmail.trim()) return setLookupError("Please enter your email address.");
    setLooking(true); setLookupError("");
    try {
      const res = await fetch(`/api/verify-payment-email?email=${encodeURIComponent(lookupEmail)}`);
      const data = await res.json();
      if (data.valid) {
        onEmailVerify(lookupEmail, data.plan);
      } else {
        setLookupError("No payment found for this email. Please check your email or subscribe first.");
      }
    } catch {
      setLookupError("Could not verify payment. Please try again or contact support@quikcare.co.uk");
    }
    setLooking(false);
  };

  const handleCheckout = async () => {
    setPaying(true);
    try {
      const res = await fetch("/api/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pro" }),
      });
      const data = await res.json();
      if (data.url) { sessionStorage.setItem("qk_pending_plan", "pro"); window.location.href = data.url; return; }
      alert("Something went wrong. Please try again.");
    } catch {
      alert("Something went wrong. Please try again.");
    }
    setPaying(false);
  };

  return (
    <AuthShell
      headline={<>One plan.<br /><span style={{ color: QK.lime }}>Everything in it.</span></>}
      sub="Subscribe to Quikcare Pro and start receiving carer applications in under 5 minutes."
      points={[
        { icon: "💳", text: "Pay securely with Stripe" },
        { icon: "🔗", text: "Get your apply link instantly" },
        { icon: "🚀", text: "Start hiring today" },
      ]}
    >
      {onBack && <button onClick={onBack} style={fs.back}>← Back to home</button>}
      <div className="qk-in" style={{ background: "white", border: `3px solid ${QK.ink}`, borderRadius: 28, padding: 32, boxShadow: `10px 10px 0 ${QK.lime}`, position: "relative" }}>
        <div style={{ position: "absolute", top: -15, right: 24, background: QK.lime, color: QK.ink, fontWeight: 800, fontSize: 12, padding: "7px 14px", borderRadius: 999, transform: "rotate(3deg)", border: `2px solid ${QK.ink}` }}>No contract</div>
        <div style={{ fontWeight: 800, color: QK.purple, textTransform: "uppercase", letterSpacing: ".12em", fontSize: 12 }}>Quikcare Pro</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "6px 0 18px" }}>
          <span className="qk-h" style={{ fontSize: 72, lineHeight: 1, color: QK.ink }}>£99</span>
          <span style={{ color: QK.muted, fontWeight: 800 }}>/month</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 14px", marginBottom: 24 }}>
          {PRO_FEATURES.map((f, i) => (
            <div key={f} className="qk-in" style={{ animationDelay: `${0.1 + i * 0.05}s`, display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700 }}>
              <span style={{ flex: "none", width: 20, height: 20, borderRadius: 7, background: QK.purple, color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11 }}>✓</span>{f}
            </div>
          ))}
        </div>
        <button style={{ ...fs.btn, opacity: paying ? 0.8 : 1 }} disabled={paying} onClick={handleCheckout}>
          {paying ? <><span className="qk-spin" /> &nbsp;Redirecting to Stripe…</> : "Subscribe for £99/month →"}
        </button>
        <div style={{ textAlign: "center", color: QK.muted, fontSize: 12, marginTop: 12, fontWeight: 700 }}>🔒 Secure payment by Stripe · Cancel anytime</div>
      </div>

      {/* Already paid fallback */}
      <div style={{ marginTop: 28, border: `2px solid ${showLookup ? QK.ink : QK.line}`, borderRadius: 20, background: "white", transition: "border-color .2s" }}>
        <button onClick={() => setShowLookup(v => !v)} style={{ width: "100%", background: "none", border: "none", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", fontWeight: 800, fontSize: 15, color: QK.ink }}>
          Already paid but got stuck?
          <span style={{ width: 30, height: 30, borderRadius: 10, background: showLookup ? QK.lime : QK.soft, display: "flex", alignItems: "center", justifyContent: "center", transition: "transform .3s", transform: showLookup ? "rotate(45deg)" : "none", fontSize: 20 }}>+</span>
        </button>
        {showLookup && (
          <div className="qk-in" style={{ padding: "0 20px 20px" }}>
            <div style={{ color: QK.muted, fontSize: 13, marginBottom: 12 }}>Enter the email you paid with and we'll verify your payment.</div>
            {lookupError && <div className="qk-shake" style={fs.error}>⚠️ {lookupError}</div>}
            <input style={fs.input} type="email" placeholder="Email you paid with" value={lookupEmail} onChange={e => setLookupEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleEmailLookup()} />
            <button style={{ ...fs.btnLime, opacity: looking ? 0.8 : 1 }} disabled={looking} onClick={handleEmailLookup}>
              {looking ? <><span className="qk-spin" /> &nbsp;Checking…</> : "Verify my payment →"}
            </button>
          </div>
        )}
      </div>
    </AuthShell>
  );
}

function strength(pw) {
  let n = 0;
  if (pw.length >= 6) n++;
  if (pw.length >= 10) n++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) n++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) n++;
  return n;
}
const STRENGTH = [
  { label: "Too short", color: QK.red },
  { label: "Weak", color: QK.red },
  { label: "Okay", color: QK.amber },
  { label: "Good", color: QK.purple2 },
  { label: "Strong", color: QK.green },
];

export default function AgencyRegister({ onAuth, onBack, onLogin }) {
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get("session_id");
  const planFromUrl = params.get("plan") || "pro";

  const [agencyName, setAgencyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionVerified, setSessionVerified] = useState(false);
  const [verifying, setVerifying] = useState(!!sessionId);
  const [plan, setPlan] = useState(planFromUrl);

  const slug = slugify(agencyName);

  // Verify via Stripe session ID on mount
  useEffect(() => {
    if (!sessionId) return;
    setVerifying(true);
    fetch(`/api/verify-session?session_id=${sessionId}`)
      .then(r => r.json())
      .then(data => {
        if (data.valid) {
          setSessionVerified(true);
          if (data.email) setEmail(data.email);
          if (data.plan) setPlan(data.plan);
        }
        setVerifying(false);
      })
      .catch(() => setVerifying(false));
  }, [sessionId]);

  // Handle email-based payment verification (fallback)
  const handleEmailVerify = (verifiedEmail, verifiedPlan) => {
    setEmail(verifiedEmail);
    setPlan(verifiedPlan || "pro");
    setSessionVerified(true);
  };

  if (verifying) return <LoadingScreen />;

  if (!sessionVerified) {
    return <PaymentRequired onBack={onBack} onEmailVerify={handleEmailVerify} />;
  }

  const handleRegister = async () => {
    if (!agencyName.trim()) return setError("Please enter your agency name.");
    if (!email.trim()) return setError("Please enter your email address.");
    if (!password) return setError("Please enter a password.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (slug.length < 3) return setError("Agency name must be at least 3 characters.");

    setLoading(true); setError("");

    try {
      const slugDoc = await getDoc(doc(db, "agencySlugs", slug));
      if (slugDoc.exists()) {
        setError("That agency name is already taken. Please choose a different one.");
        setLoading(false);
        return;
      }

      const result = await createUserWithEmailAndPassword(auth, email, password);
      const uid = result.user.uid;

      await setDoc(doc(db, "agencies", uid), {
        agencyName, slug, email, plan, status: "active",
        createdAt: serverTimestamp(), uid,
      });

      await setDoc(doc(db, "agencySlugs", slug), { uid, agencyName });

      onAuth(result.user, slug);
    } catch (err) {
      console.error("Registration error:", err);
      if (err.code === "auth/email-already-in-use") {
        setError("You already have a Quikcare account with this email. Redirecting you to login...");
        setTimeout(() => onLogin(), 2500);
      } else if (err.code === "auth/weak-password") {
        setError("Password must be at least 6 characters.");
      } else {
        setError(`Registration failed: ${err.message}`);
      }
    }
    setLoading(false);
  };

  const pw = strength(password);
  const checks = [
    { ok: agencyName.trim().length >= 3, text: "Agency name" },
    { ok: /\S+@\S+\.\S+/.test(email), text: "Email" },
    { ok: password.length >= 6, text: "Password" },
    { ok: !!confirmPassword && password === confirmPassword, text: "Passwords match" },
  ];
  const done = checks.filter(c => c.ok).length;

  return (
    <AuthShell
      headline={<>You're in.<br /><span style={{ color: QK.lime }}>Let's set up.</span></>}
      sub="Create your agency account and get your personal apply link — it takes about a minute."
      points={[
        { icon: "✅", text: "Payment confirmed" },
        { icon: "🏢", text: "Name your agency" },
        { icon: "🔗", text: "Share your apply link" },
      ]}
    >
      {onBack && <button onClick={onBack} style={fs.back}>← Back</button>}
      <div className="qk-in">
        <div className="qk-pop" style={{ display: "inline-flex", alignItems: "center", gap: 8, background: QK.lime, color: QK.ink, fontWeight: 800, fontSize: 13, padding: "8px 14px", borderRadius: 999, marginBottom: 18, border: `2px solid ${QK.ink}` }}>
          ✓ Payment confirmed — {plan === "pro" ? "Quikcare Pro" : plan.charAt(0).toUpperCase() + plan.slice(1) + " plan"}
        </div>
        <h2 style={fs.title}>Create your agency account</h2>
        <div style={fs.sub}>Set up your Quikcare recruitment platform.</div>

        {/* Progress */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ height: 8, background: QK.line, borderRadius: 99, overflow: "hidden" }}>
            <div style={{ width: `${done / checks.length * 100}%`, height: "100%", background: done === checks.length ? QK.green : QK.purple, borderRadius: 99, transition: "width .4s cubic-bezier(.2,.7,.2,1), background .3s" }} />
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
            {checks.map(c => (
              <span key={c.text} style={{ fontSize: 12, fontWeight: 800, padding: "5px 10px", borderRadius: 999, transition: "all .25s", background: c.ok ? QK.ink : QK.soft, color: c.ok ? QK.lime : QK.muted }}>{c.ok ? "✓ " : ""}{c.text}</span>
            ))}
          </div>
        </div>

        {error && (
          <div className="qk-shake" style={fs.error}>
            ⚠️ {error}
            {error.includes("already have") && (
              <div style={{ marginTop: 10 }}>
                <button style={{ ...fs.btn, width: "auto", padding: "10px 16px", fontSize: 14 }} onClick={onLogin}>Log in to your account →</button>
              </div>
            )}
          </div>
        )}

        <label style={fs.label}>Agency name</label>
        <input style={fs.input} placeholder="e.g. Sunrise Care" value={agencyName} onChange={e => setAgencyName(e.target.value)} />

        <div style={{ background: QK.ink, borderRadius: 14, padding: "14px 16px", marginTop: -6, marginBottom: 18, fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,.6)", wordBreak: "break-all", transition: "all .3s", opacity: slug.length >= 3 ? 1 : 0.55 }}>
          🔗 quikcare.co.uk/apply/<span style={{ color: QK.lime }}>{slug.length >= 3 ? slug : "your-agency"}</span>
        </div>

        <label style={fs.label}>Email address</label>
        <input style={fs.input} type="email" placeholder="admin@yourcare.co.uk" value={email} onChange={e => setEmail(e.target.value)} />

        <label style={fs.label}>Password</label>
        <PasswordInput placeholder="At least 6 characters" value={password} onChange={e => setPassword(e.target.value)} style={{ marginBottom: password ? 8 : 18 }} />
        {password && (
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", gap: 4 }}>
              {[0, 1, 2, 3].map(k => <div key={k} style={{ flex: 1, height: 6, borderRadius: 9, background: k < pw ? STRENGTH[pw].color : QK.line, transition: "background .25s" }} />)}
            </div>
            <div style={{ fontSize: 12, fontWeight: 800, color: STRENGTH[pw].color, marginTop: 6 }}>{STRENGTH[pw].label}</div>
          </div>
        )}

        <label style={fs.label}>Confirm password</label>
        <PasswordInput placeholder="Repeat your password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleRegister()}
          style={confirmPassword ? { borderColor: password === confirmPassword ? QK.green : QK.red } : undefined} />

        <button style={{ ...(done === checks.length ? fs.btnLime : fs.btn), opacity: loading ? 0.8 : 1 }} disabled={loading} onClick={handleRegister}>
          {loading ? <><span className="qk-spin" /> &nbsp;Creating account…</> : "Create agency account →"}
        </button>

        <div style={{ marginTop: 22, textAlign: "center", color: QK.muted, fontSize: 14 }}>
          Already have an account? <button style={fs.link} onClick={onLogin}>Log in</button>
        </div>
      </div>
    </AuthShell>
  );
}
