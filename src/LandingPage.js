import React, { useState, useEffect, useRef } from "react";

/* ───────────────────────── Brand ───────────────────────── */
const C = {
  ink: "#0E0820",
  ink2: "#1A1035",
  purple: "#6C3FC5",
  purple2: "#8B5CF6",
  lilac: "#D4B8FF",
  lime: "#C6FF3D",
  paper: "#FAF8FF",
  line: "#E8E0F5",
  muted: "#6B6385",
};

/* ───────────────────────── The ONE plan ───────────────────────── */
const PLAN = {
  id: "pro",
  name: "Quikcare Pro",
  price: 99,
  features: [
    "Unlimited carer applications",
    "Your own branded apply link",
    "6-step smart onboarding form",
    "CV, ID & right-to-work uploads",
    "References & DBS tracking",
    "Training matrix",
    "Unlimited admin users",
    "PDF & CSV export",
    "Email notifications",
    "Priority UK support",
  ],
};

const FEATURES = [
  { icon: "📋", title: "Smart application forms", sub: "6-step onboarding from personal details to bank details and references." },
  { icon: "📁", title: "Document vault", sub: "CV, proof of address and right-to-work docs — uploaded by carers, downloaded by you in one click." },
  { icon: "⚡", title: "Real-time dashboard", sub: "See every application the second it lands. Approve, reject and export in one place." },
  { icon: "✅", title: "References & DBS", sub: "Send reference requests and track DBS checks without chasing emails." },
  { icon: "🔒", title: "Secure & GDPR-ready", sub: "Encrypted storage on Google Firebase, password-protected admin access." },
  { icon: "📱", title: "Built for phones", sub: "Carers apply from their phone in minutes. No app download, ever." },
];

const STEPS = [
  { n: "01", title: "Subscribe", sub: "One plan, one price. Pay securely with Stripe in under a minute.", screen: "pay" },
  { n: "02", title: "Get your link", sub: "You instantly get quikcare.co.uk/apply/your-agency to share anywhere.", screen: "link" },
  { n: "03", title: "Carers apply", sub: "Applicants complete the 6-step form on their phone and upload documents.", screen: "apply" },
  { n: "04", title: "You hire", sub: "Review, approve and export from your dashboard. Done.", screen: "dash" },
];

const FAQS = [
  { q: "How long does setup take?", a: "Under 5 minutes. Subscribe, create your account, get your apply link and start receiving applications immediately." },
  { q: "Is there really just one plan?", a: "Yes. £99 a month gets you everything — unlimited applications, unlimited admins and every feature. No tiers, no upsells." },
  { q: "Is there a contract or minimum term?", a: "No contracts. Cancel anytime. We charge monthly." },
  { q: "Do carers need to download an app?", a: "No. The application runs in the browser and works on any phone, tablet or computer." },
  { q: "Is my data secure?", a: "Yes. All data is encrypted on Google Firebase, GDPR compliant and stored securely." },
  { q: "Can I export applicant data?", a: "Yes. Export all applications to CSV or download individual PDFs from your dashboard." },
];

const DEMO_APPLICANTS = [
  { name: "Amara O.", role: "Care Assistant", city: "Birmingham" },
  { name: "James W.", role: "Senior Carer", city: "Coventry" },
  { name: "Priya S.", role: "Support Worker", city: "Leicester" },
  { name: "Daniel K.", role: "Night Carer", city: "Wolverhampton" },
  { name: "Grace M.", role: "Care Assistant", city: "Nottingham" },
  { name: "Tomasz B.", role: "Live-in Carer", city: "Derby" },
];

const ROTATING = ["faster.", "smarter.", "paper-free.", "on mobile."];

/* ───────────────────────── Hooks ───────────────────────── */
function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
}

function Reveal({ children, delay = 0, y = 40 }) {
  const [ref, inView] = useInView();
  return (
    <div ref={ref} style={{
      opacity: inView ? 1 : 0,
      transform: inView ? "none" : `translateY(${y}px)`,
      transition: `opacity .8s cubic-bezier(.2,.7,.2,1) ${delay}s, transform .8s cubic-bezier(.2,.7,.2,1) ${delay}s`,
    }}>{children}</div>
  );
}

function CountUp({ to, prefix = "", suffix = "", duration = 1400 }) {
  const [ref, inView] = useInView(0.4);
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf; const start = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  return <span ref={ref}>{prefix}{val}{suffix}</span>;
}

function go(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate", { state: {} }));
}
function scrollTo(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

/* ───────────────────────── Checkout ───────────────────────── */
function useCheckout() {
  const [loading, setLoading] = useState(false);
  const checkout = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: PLAN.id }),
      });
      const data = await res.json();
      if (data.url) {
        sessionStorage.setItem("qk_pending_plan", PLAN.id);
        window.location.href = data.url;
        return;
      }
      alert("Something went wrong. Please try again.");
    } catch {
      alert("Something went wrong. Please try again.");
    }
    setLoading(false);
  };
  return [checkout, loading];
}

/* ───────────────────────── Hero live dashboard mock ───────────────────────── */
function LiveDashboard() {
  const [items, setItems] = useState(DEMO_APPLICANTS.slice(0, 3).map((a, i) => ({ ...a, id: i, status: i === 0 ? "New" : "Reviewed" })));
  const [count, setCount] = useState(128);
  const idx = useRef(3);
  useEffect(() => {
    const t = setInterval(() => {
      const a = DEMO_APPLICANTS[idx.current % DEMO_APPLICANTS.length];
      const id = idx.current++;
      setItems(prev => [{ ...a, id, status: "New" }, ...prev.map(p => ({ ...p, status: p.status === "New" ? "Reviewed" : p.status }))].slice(0, 4));
      setCount(c => c + 1);
    }, 2600);
    return () => clearInterval(t);
  }, []);
  const [approved, setApproved] = useState({});
  return (
    <div className="qk-dash">
      <div className="qk-dash-bar">
        <span style={{ background: "#ff5f57" }} /><span style={{ background: "#ffbd2e" }} /><span style={{ background: "#28c840" }} />
        <div className="qk-dash-url">quikcare.co.uk/agency</div>
      </div>
      <div style={{ padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 18 }}>
          <div>
            <div style={{ fontSize: 12, color: C.lilac, letterSpacing: ".12em", textTransform: "uppercase", fontWeight: 700 }}>Applications</div>
            <div className="qk-display" style={{ fontSize: 44, color: "white", lineHeight: 1 }}>{count}</div>
          </div>
          <div className="qk-live"><i /> LIVE</div>
        </div>
        {items.map(a => (
          <div key={a.id} className="qk-row" style={{ animation: a.status === "New" ? "qkSlide .6s cubic-bezier(.2,.7,.2,1)" : "none" }}>
            <div className="qk-avatar">{a.name[0]}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: "white", fontWeight: 700, fontSize: 14 }}>{a.name}</div>
              <div style={{ color: "rgba(255,255,255,.55)", fontSize: 12 }}>{a.role} · {a.city}</div>
            </div>
            {approved[a.id] ? (
              <span className="qk-chip" style={{ background: C.lime, color: C.ink }}>Approved ✓</span>
            ) : (
              <button className="qk-chip qk-chip-btn" onClick={() => setApproved(p => ({ ...p, [a.id]: true }))}
                style={{ background: a.status === "New" ? C.purple2 : "rgba(255,255,255,.1)", color: "white" }}>
                {a.status === "New" ? "New · Approve" : "Approve"}
              </button>
            )}
          </div>
        ))}
        <div style={{ color: "rgba(255,255,255,.4)", fontSize: 11, marginTop: 10, textAlign: "center" }}>Go on, click Approve 👆</div>
      </div>
    </div>
  );
}

/* ───────────────────────── How it works (interactive) ───────────────────────── */
function StepScreen({ screen }) {
  const box = { background: "white", borderRadius: 16, padding: 20, boxShadow: "0 10px 30px rgba(14,8,32,.12)" };
  if (screen === "pay") return (
    <div style={box}>
      <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em" }}>Checkout</div>
      <div className="qk-display" style={{ fontSize: 40, color: C.ink, margin: "8px 0" }}>£99<span style={{ fontSize: 16, color: C.muted }}>/mo</span></div>
      <div style={{ height: 44, borderRadius: 10, border: `2px solid ${C.line}`, marginBottom: 10, display: "flex", alignItems: "center", padding: "0 14px", color: C.muted, fontSize: 13 }}>💳 Card details</div>
      <div style={{ height: 48, borderRadius: 10, background: C.purple, color: "white", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>Subscribe</div>
    </div>
  );
  if (screen === "link") return (
    <div style={box}>
      <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 10 }}>Your apply link</div>
      <div style={{ background: C.ink, color: C.lime, padding: "16px 18px", borderRadius: 12, fontWeight: 800, fontSize: 16, wordBreak: "break-all" }}>quikcare.co.uk/apply/<span style={{ color: "white" }}>sunrise-care</span></div>
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        {["WhatsApp", "Indeed", "Facebook", "Email"].map(s => <span key={s} style={{ background: "#F0EBFF", color: C.purple, fontWeight: 700, fontSize: 12, padding: "6px 12px", borderRadius: 999 }}>Share → {s}</span>)}
      </div>
    </div>
  );
  if (screen === "apply") return (
    <div style={{ ...box, maxWidth: 260, margin: "0 auto", borderRadius: 28, border: `8px solid ${C.ink}` }}>
      <div style={{ fontSize: 11, color: C.muted, fontWeight: 700 }}>STEP 3 OF 6</div>
      <div style={{ height: 6, background: C.line, borderRadius: 9, margin: "8px 0 14px" }}><div style={{ width: "50%", height: "100%", background: C.purple, borderRadius: 9 }} /></div>
      {["Full name", "Phone", "Right to work"].map(f => <div key={f} style={{ height: 36, border: `2px solid ${C.line}`, borderRadius: 8, marginBottom: 8, fontSize: 12, color: C.muted, display: "flex", alignItems: "center", padding: "0 10px" }}>{f}</div>)}
      <div style={{ height: 40, borderRadius: 8, background: C.purple, color: "white", fontWeight: 800, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" }}>Next →</div>
    </div>
  );
  return (
    <div style={box}>
      <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 10 }}>Dashboard</div>
      {["Amara O.", "James W.", "Priya S."].map((n, i) => (
        <div key={n} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: `1px solid ${C.line}` }}>
          <div style={{ width: 30, height: 30, borderRadius: 9, background: C.purple, color: "white", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>{n[0]}</div>
          <div style={{ flex: 1, fontWeight: 700, fontSize: 14, color: C.ink }}>{n}</div>
          <span style={{ fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 999, background: i < 2 ? C.lime : "#F0EBFF", color: i < 2 ? C.ink : C.purple }}>{i < 2 ? "Approved" : "Review"}</span>
        </div>
      ))}
    </div>
  );
}

function HowItWorks() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setActive(a => (a + 1) % STEPS.length), 3500);
    return () => clearInterval(t);
  }, [paused]);
  return (
    <section id="how" className="qk-section" style={{ background: C.paper }}>
      <div className="qk-wrap">
        <Reveal>
          <div className="qk-eyebrow">How it works</div>
          <h2 className="qk-h2">From advert to <span className="qk-hl">hired</span><br />in four steps.</h2>
        </Reveal>
        <div className="qk-how" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div>
            {STEPS.map((s, i) => (
              <button key={s.n} className={`qk-step ${active === i ? "on" : ""}`} onClick={() => { setActive(i); setPaused(true); }}>
                <span className="qk-step-n">{s.n}</span>
                <span style={{ flex: 1, textAlign: "left" }}>
                  <span className="qk-step-t">{s.title}</span>
                  <span className="qk-step-s">{s.sub}</span>
                </span>
                {active === i && !paused && <span className="qk-step-bar" key={`bar-${active}`} />}
              </button>
            ))}
          </div>
          <div className="qk-stage">
            <div key={active} style={{ animation: "qkPop .5s cubic-bezier(.2,.7,.2,1)", width: "100%" }}>
              <StepScreen screen={STEPS[active].screen} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Cost-per-hire calculator ───────────────────────── */
function Calculator({ onCheckout, loading }) {
  const [hires, setHires] = useState(10);
  const perHire = PLAN.price / hires;
  return (
    <div className="qk-calc">
      <div className="qk-eyebrow" style={{ color: C.lime, background: "rgba(198,255,61,.12)" }}>Try it</div>
      <div className="qk-display" style={{ fontSize: "clamp(26px,3vw,34px)", color: "white", lineHeight: 1.1, margin: "12px 0 24px" }}>
        How many carers do you hire a month?
      </div>
      <div className="qk-display" style={{ fontSize: 64, color: C.lime, lineHeight: 1 }}>{hires}</div>
      <input type="range" min="1" max="50" value={hires} onChange={e => setHires(+e.target.value)} className="qk-range"
        style={{ background: `linear-gradient(90deg, ${C.lime} ${(hires - 1) / 49 * 100}%, rgba(255,255,255,.15) ${(hires - 1) / 49 * 100}%)` }} />
      <div style={{ display: "flex", justifyContent: "space-between", color: "rgba(255,255,255,.5)", fontSize: 12, marginTop: 6 }}><span>1</span><span>50+</span></div>
      <div style={{ borderTop: "1px solid rgba(255,255,255,.12)", marginTop: 24, paddingTop: 20, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <span style={{ color: "rgba(255,255,255,.7)", fontSize: 15 }}>Your cost per hire</span>
        <span className="qk-display" style={{ fontSize: 40, color: "white" }}>£{perHire < 10 ? perHire.toFixed(2) : Math.round(perHire)}</span>
      </div>
      <div style={{ color: "rgba(255,255,255,.5)", fontSize: 13, marginTop: 6 }}>Unlimited applications — the more you hire, the less you pay per carer.</div>
      <button className="qk-btn qk-btn-lime" style={{ width: "100%", marginTop: 24 }} onClick={onCheckout} disabled={loading}>
        {loading ? "Redirecting…" : "Start hiring for £99/mo →"}
      </button>
    </div>
  );
}

/* ───────────────────────── Page ───────────────────────── */
export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [wordIdx, setWordIdx] = useState(0);
  const [mouse, setMouse] = useState({ x: 50, y: 40 });
  const [checkout, loading] = useCheckout();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    const t = setInterval(() => setWordIdx(i => (i + 1) % ROTATING.length), 2200);
    return () => { window.removeEventListener("scroll", onScroll); clearInterval(t); };
  }, []);

  const onHeroMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMouse({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const tilt = (e) => {
    const el = e.currentTarget; const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`;
  };
  const untilt = (e) => { e.currentTarget.style.transform = "none"; };

  const navItems = [["Features", "features"], ["How it works", "how"], ["Pricing", "pricing"], ["FAQ", "faq"]];

  return (
    <div className="qk">
      <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet" />
      <style>{CSS}</style>

      {/* ── Nav ── */}
      <nav className={`qk-nav ${scrolled ? "scrolled" : ""}`}>
        <div className="qk-logo" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <div className="qk-logo-mark">Q</div>
          <span>Quikcare</span>
        </div>
        <div className="qk-nav-links">
          {navItems.map(([label, id]) => <a key={id} href={`#${id}`} onClick={e => { e.preventDefault(); scrollTo(id); }}>{label}</a>)}
        </div>
        <div className="qk-nav-cta">
          <button className="qk-btn qk-btn-ghost qk-sm" onClick={() => go("/agency/login")}>Log in</button>
          <button className="qk-btn qk-btn-lime qk-sm" onClick={() => scrollTo("pricing")}>Get started</button>
        </div>
        <button className="qk-burger" aria-label="Menu" onClick={() => setMenu(m => !m)}>{menu ? "✕" : "☰"}</button>
      </nav>
      {menu && (
        <div className="qk-mobile-menu">
          {navItems.map(([label, id]) => <a key={id} href={`#${id}`} onClick={e => { e.preventDefault(); setMenu(false); scrollTo(id); }}>{label}</a>)}
          <button className="qk-btn qk-btn-ghost" onClick={() => go("/agency/login")}>Log in</button>
          <button className="qk-btn qk-btn-lime" onClick={() => { setMenu(false); scrollTo("pricing"); }}>Get started — £99/mo</button>
        </div>
      )}

      {/* ── Hero ── */}
      <header className="qk-hero" onMouseMove={onHeroMove}
        style={{ background: `radial-gradient(600px circle at ${mouse.x}% ${mouse.y}%, rgba(139,92,246,.45), transparent 60%), ${C.ink}` }}>
        <div className="qk-grid-bg" />
        <div className="qk-wrap qk-hero-inner">
          <div>
            <div className="qk-badge"><span className="qk-dot" /> Built for UK care agencies</div>
            <h1 className="qk-h1">
              Hire care workers
              <span className="qk-rotator">
                <span key={wordIdx} className="qk-rot-word">{ROTATING[wordIdx]}</span>
              </span>
            </h1>
            <p className="qk-lead">
              Quikcare runs your whole carer onboarding — application, documents, references and DBS — from one link. One plan. <strong style={{ color: "white" }}>£99 a month.</strong> Everything included.
            </p>
            <div className="qk-hero-ctas">
              <button className="qk-btn qk-btn-lime qk-lg" onClick={checkout} disabled={loading}>{loading ? "Redirecting…" : "Start now — £99/mo →"}</button>
              <button className="qk-btn qk-btn-outline qk-lg" onClick={() => window.open("/demo", "_blank")}>▶ Watch demo</button>
            </div>
            <div className="qk-trust">✓ No contract &nbsp; ✓ Cancel anytime &nbsp; ✓ Live in 5 minutes</div>
          </div>
          <div className="qk-float"><LiveDashboard /></div>
        </div>
      </header>

      {/* ── Marquee ── */}
      <div className="qk-marquee">
        <div className="qk-marquee-track">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>
              {["Unlimited applications", "Right-to-work checks", "References", "DBS tracking", "Training matrix", "CSV & PDF export", "Mobile-first", "GDPR-ready"].map(t => <span key={t + k} className="qk-mq-item">{t} <b>✦</b></span>)}
            </span>
          ))}
        </div>
      </div>

      {/* ── Stats ── */}
      <section className="qk-stats qk-wrap">
        {[
          [<CountUp to={6} />, "Step application"],
          [<CountUp to={10} suffix="m" />, "Avg. completion"],
          [<CountUp to={100} suffix="%" />, "Mobile friendly"],
          [<CountUp to={99} prefix="£" />, "One simple price"],
        ].map(([n, l], i) => (
          <Reveal key={i} delay={i * 0.08}>
            <div className="qk-stat"><div className="qk-display qk-stat-n">{n}</div><div className="qk-stat-l">{l}</div></div>
          </Reveal>
        ))}
      </section>

      {/* ── Features ── */}
      <section id="features" className="qk-section">
        <div className="qk-wrap">
          <Reveal>
            <div className="qk-eyebrow">Features</div>
            <h2 className="qk-h2">Everything you need.<br /><span className="qk-hl">Nothing you don't.</span></h2>
          </Reveal>
          <div className="qk-features">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.07}>
                <div className="qk-feature" onMouseMove={tilt} onMouseLeave={untilt}>
                  <div className="qk-feature-icon">{f.icon}</div>
                  <div className="qk-feature-t">{f.title}</div>
                  <div className="qk-feature-s">{f.sub}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <HowItWorks />

      {/* ── Pricing (single plan) ── */}
      <section id="pricing" className="qk-section" style={{ background: C.ink, position: "relative", overflow: "hidden" }}>
        <div className="qk-grid-bg" />
        <div className="qk-wrap" style={{ position: "relative" }}>
          <Reveal>
            <div className="qk-eyebrow" style={{ color: C.lime, background: "rgba(198,255,61,.12)" }}>Pricing</div>
            <h2 className="qk-h2" style={{ color: "white" }}>One plan.<br /><span style={{ color: C.lime }}>Everything in it.</span></h2>
            <p style={{ color: "rgba(255,255,255,.65)", fontSize: 18, marginTop: 12 }}>No tiers. No limits. No contracts. Cancel anytime.</p>
          </Reveal>
          <div className="qk-pricing">
            <Reveal>
              <div className="qk-plan">
                <div className="qk-plan-tag">Everything included</div>
                <div style={{ fontWeight: 800, color: C.purple, textTransform: "uppercase", letterSpacing: ".12em", fontSize: 13 }}>{PLAN.name}</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "10px 0 4px" }}>
                  <span className="qk-display" style={{ fontSize: 96, color: C.ink, lineHeight: 1 }}>£{PLAN.price}</span>
                  <span style={{ color: C.muted, fontSize: 18, fontWeight: 700 }}>/month</span>
                </div>
                <div style={{ color: C.muted, fontSize: 14, marginBottom: 24 }}>Billed monthly · cancel anytime</div>
                <div className="qk-plan-list">
                  {PLAN.features.map(f => <div key={f}><span className="qk-tick">✓</span>{f}</div>)}
                </div>
                <button className="qk-btn qk-btn-purple qk-lg" style={{ width: "100%", marginTop: 28 }} onClick={checkout} disabled={loading}>
                  {loading ? "Redirecting…" : "Get Quikcare Pro →"}
                </button>
                <div style={{ textAlign: "center", color: C.muted, fontSize: 12, marginTop: 12 }}>🔒 Secure payment by Stripe</div>
              </div>
            </Reveal>
            <Reveal delay={0.15}>
              <Calculator onCheckout={checkout} loading={loading} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Already paid banner */}
      <div className="qk-paid">
        Already paid but didn't get redirected? <a href="/agency/register">Complete your registration here →</a>
      </div>

      {/* ── FAQ ── */}
      <section id="faq" className="qk-section">
        <div className="qk-wrap" style={{ maxWidth: 820 }}>
          <Reveal>
            <div className="qk-eyebrow">FAQ</div>
            <h2 className="qk-h2">Questions? <span className="qk-hl">Answered.</span></h2>
          </Reveal>
          <div style={{ marginTop: 40 }}>
            {FAQS.map((f, i) => (
              <div key={f.q} className={`qk-faq ${openFaq === i ? "open" : ""}`} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                <div className="qk-faq-q">{f.q}<span className="qk-faq-plus">+</span></div>
                <div className="qk-faq-a" style={{ maxHeight: openFaq === i ? 200 : 0 }}><div style={{ paddingTop: 12 }}>{f.a}</div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="qk-cta">
        <Reveal>
          <h2 className="qk-display" style={{ fontSize: "clamp(40px,7vw,88px)", lineHeight: .95, color: C.ink, margin: 0 }}>
            Stop chasing paperwork.<br />Start hiring.
          </h2>
          <p style={{ color: C.ink, opacity: .75, fontSize: 19, margin: "20px 0 36px" }}>Join care agencies across the Midlands using Quikcare.</p>
          <button className="qk-btn qk-btn-ink qk-lg" onClick={checkout} disabled={loading}>{loading ? "Redirecting…" : "Get started — £99/mo →"}</button>
        </Reveal>
      </section>

      {/* ── Footer ── */}
      <footer className="qk-footer">
        <div className="qk-logo" style={{ justifyContent: "center", marginBottom: 20 }}>
          <div className="qk-logo-mark">Q</div><span style={{ color: "white" }}>Quikcare</span>
        </div>
        <div className="qk-footer-links">
          {navItems.map(([label, id]) => <a key={id} href={`#${id}`} onClick={e => { e.preventDefault(); scrollTo(id); }}>{label}</a>)}
          <button onClick={() => go("/contact")}>Contact</button>
          <a href="/privacy">Privacy Policy</a>
        </div>
        <div style={{ color: "#6B6385", fontSize: 13 }}>© {new Date().getFullYear()} Quikcare Ltd · Company No. 17206901 · Registered in England & Wales</div>
      </footer>
    </div>
  );
}

/* ───────────────────────── Styles ───────────────────────── */
const CSS = `
.qk{font-family:'DM Sans',sans-serif;background:${C.paper};color:${C.ink};overflow-x:hidden}
.qk *{box-sizing:border-box}
.qk-display,.qk-h1,.qk-h2{font-family:'Bricolage Grotesque','DM Sans',sans-serif;font-weight:800;letter-spacing:-.03em}
.qk-wrap{max-width:1180px;margin:0 auto;padding:0 24px}
.qk-section{padding:120px 0}
.qk-eyebrow{display:inline-block;background:#EDE5FF;color:${C.purple};font-weight:800;font-size:12px;letter-spacing:.14em;text-transform:uppercase;padding:7px 16px;border-radius:999px;margin-bottom:18px}
.qk-h2{font-size:clamp(38px,5.5vw,68px);line-height:1;margin:0}
.qk-hl{background:linear-gradient(90deg,${C.purple},${C.purple2});-webkit-background-clip:text;background-clip:text;color:transparent}

/* buttons */
.qk-btn{border:none;cursor:pointer;font-family:inherit;font-weight:800;border-radius:14px;padding:14px 24px;font-size:15px;transition:transform .2s cubic-bezier(.2,.7,.2,1),box-shadow .2s,background .2s}
.qk-btn:hover{transform:translateY(-3px)}
.qk-btn:active{transform:translateY(0) scale(.98)}
.qk-btn:disabled{opacity:.7;cursor:wait}
.qk-sm{padding:10px 18px;font-size:14px;border-radius:12px}
.qk-lg{padding:20px 34px;font-size:17px;border-radius:16px}
.qk-btn-lime{background:${C.lime};color:${C.ink};box-shadow:0 8px 0 #8FBF1F}
.qk-btn-lime:hover{box-shadow:0 11px 0 #8FBF1F}
.qk-btn-purple{background:${C.purple};color:white;box-shadow:0 8px 0 #4A1FA8}
.qk-btn-purple:hover{box-shadow:0 11px 0 #4A1FA8}
.qk-btn-ink{background:${C.ink};color:${C.lime};box-shadow:0 8px 0 #000}
.qk-btn-outline{background:transparent;color:white;border:2px solid rgba(255,255,255,.35)}
.qk-btn-outline:hover{border-color:white;background:rgba(255,255,255,.08)}
.qk-btn-ghost{background:transparent;color:inherit;border:2px solid currentColor;opacity:.85}

/* nav */
.qk-nav{position:fixed;top:0;left:0;right:0;z-index:1000;display:flex;align-items:center;justify-content:space-between;padding:18px 32px;color:white;transition:all .3s}
.qk-nav.scrolled{background:rgba(14,8,32,.85);backdrop-filter:blur(16px);padding:12px 32px;box-shadow:0 1px 0 rgba(255,255,255,.08)}
.qk-logo{display:flex;align-items:center;gap:10px;cursor:pointer;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:24px;letter-spacing:-.03em}
.qk-logo-mark{width:40px;height:40px;border-radius:12px;background:${C.lime};color:${C.ink};display:flex;align-items:center;justify-content:center;font-size:22px;transform:rotate(-6deg);transition:transform .3s}
.qk-logo:hover .qk-logo-mark{transform:rotate(6deg) scale(1.08)}
.qk-nav-links{display:flex;gap:32px}
.qk-nav-links a{color:rgba(255,255,255,.75);text-decoration:none;font-weight:700;font-size:15px;position:relative}
.qk-nav-links a:after{content:'';position:absolute;left:0;bottom:-6px;height:3px;width:0;background:${C.lime};border-radius:3px;transition:width .25s}
.qk-nav-links a:hover{color:white}.qk-nav-links a:hover:after{width:100%}
.qk-nav-cta{display:flex;gap:10px}
.qk-burger{display:none;background:none;border:none;color:white;font-size:26px;cursor:pointer}
.qk-mobile-menu{position:fixed;top:64px;left:12px;right:12px;z-index:999;background:${C.ink2};border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:12px;box-shadow:0 30px 60px rgba(0,0,0,.4);animation:qkPop .3s}
.qk-mobile-menu a{color:white;font-weight:800;font-size:20px;text-decoration:none;padding:8px 4px}
.qk-mobile-menu .qk-btn-ghost{color:white}

/* hero */
.qk-hero{position:relative;min-height:100vh;display:flex;align-items:center;padding:140px 0 100px;overflow:hidden;color:white}
.qk-grid-bg{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse at center,black 30%,transparent 75%);-webkit-mask-image:radial-gradient(ellipse at center,black 30%,transparent 75%);pointer-events:none}
.qk-hero-inner{position:relative;display:grid;grid-template-columns:1.15fr .85fr;gap:56px;align-items:center;width:100%}
.qk-badge{display:inline-flex;align-items:center;gap:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);padding:8px 16px;border-radius:999px;font-weight:700;font-size:14px;margin-bottom:28px;animation:qkUp .7s both}
.qk-dot{width:8px;height:8px;border-radius:50%;background:${C.lime};box-shadow:0 0 0 0 ${C.lime};animation:qkPing 1.8s infinite}
.qk-h1{font-size:clamp(48px,7.4vw,104px);line-height:.92;margin:0 0 28px;animation:qkUp .8s .1s both}
.qk-rotator{display:block;height:1.02em;overflow:hidden;color:${C.lime}}
.qk-rot-word{display:inline-block;animation:qkWord .6s cubic-bezier(.2,.7,.2,1)}
.qk-lead{font-size:clamp(17px,1.6vw,20px);line-height:1.6;color:rgba(255,255,255,.72);max-width:560px;margin:0 0 36px;animation:qkUp .8s .2s both}
.qk-hero-ctas{display:flex;gap:16px;flex-wrap:wrap;animation:qkUp .8s .3s both}
.qk-trust{margin-top:24px;color:rgba(255,255,255,.55);font-size:14px;font-weight:700;animation:qkUp .8s .4s both}
.qk-float{animation:qkFloat 6s ease-in-out infinite}

.qk-dash{background:rgba(26,16,53,.9);border:1px solid rgba(255,255,255,.12);border-radius:22px;overflow:hidden;box-shadow:0 40px 100px rgba(0,0,0,.5),0 0 0 1px rgba(139,92,246,.2);transform:rotate(2deg)}
.qk-dash-bar{display:flex;align-items:center;gap:7px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.25)}
.qk-dash-bar>span{width:11px;height:11px;border-radius:50%}
.qk-dash-url{margin-left:10px;flex:1;background:rgba(255,255,255,.06);border-radius:7px;padding:4px 12px;font-size:12px;color:${C.lilac}}
.qk-live{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;color:${C.lime};letter-spacing:.1em}
.qk-live i{width:7px;height:7px;border-radius:50%;background:${C.lime};animation:qkPing 1.4s infinite}
.qk-row{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:14px;background:rgba(255,255,255,.04);margin-bottom:8px}
.qk-avatar{width:36px;height:36px;border-radius:11px;background:linear-gradient(135deg,${C.purple},${C.purple2});display:flex;align-items:center;justify-content:center;font-weight:800;color:white}
.qk-chip{font-size:11px;font-weight:800;padding:6px 11px;border-radius:999px;white-space:nowrap;border:none;font-family:inherit}
.qk-chip-btn{cursor:pointer;transition:transform .15s}
.qk-chip-btn:hover{transform:scale(1.08)}

/* marquee */
.qk-marquee{background:${C.lime};overflow:hidden;padding:18px 0;transform:rotate(-1.5deg);margin:-14px -20px 0;position:relative;z-index:2}
.qk-marquee-track{display:flex;width:max-content;animation:qkMarq 28s linear infinite}
.qk-mq-item{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:24px;color:${C.ink};padding:0 22px;white-space:nowrap;letter-spacing:-.02em}
.qk-mq-item b{margin-left:22px;color:${C.purple}}

/* stats */
.qk-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;padding-top:100px!important}
.qk-stat{border-left:4px solid ${C.purple};padding:4px 0 4px 20px}
.qk-stat-n{font-size:clamp(44px,5vw,64px);line-height:1;color:${C.ink}}
.qk-stat-l{color:${C.muted};font-weight:700;margin-top:6px}

/* features */
.qk-features{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:56px}
.qk-feature{background:white;border:2px solid ${C.line};border-radius:24px;padding:32px;height:100%;transition:transform .2s ease-out,border-color .2s,box-shadow .2s;will-change:transform}
.qk-feature:hover{border-color:${C.purple};box-shadow:10px 10px 0 ${C.purple}}
.qk-feature-icon{width:60px;height:60px;border-radius:18px;background:#F0EBFF;display:flex;align-items:center;justify-content:center;font-size:30px;margin-bottom:22px;transition:transform .3s}
.qk-feature:hover .qk-feature-icon{transform:rotate(-8deg) scale(1.1);background:${C.lime}}
.qk-feature-t{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:22px;letter-spacing:-.02em;margin-bottom:10px}
.qk-feature-s{color:${C.muted};line-height:1.65;font-size:15px}

/* how */
.qk-how{display:grid;grid-template-columns:1fr 1fr;gap:48px;margin-top:56px;align-items:center}
.qk-step{position:relative;overflow:hidden;width:100%;display:flex;gap:20px;align-items:flex-start;background:transparent;border:2px solid transparent;border-radius:20px;padding:22px;cursor:pointer;font-family:inherit;color:${C.ink};transition:all .25s;margin-bottom:8px}
.qk-step:hover{background:white}
.qk-step.on{background:white;border-color:${C.ink};box-shadow:6px 6px 0 ${C.ink}}
.qk-step-n{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:28px;color:${C.line};transition:color .25s}
.qk-step.on .qk-step-n{color:${C.purple}}
.qk-step-t{display:block;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:24px;letter-spacing:-.02em}
.qk-step-s{display:block;color:${C.muted};font-size:15px;line-height:1.5;max-height:0;overflow:hidden;transition:max-height .35s,margin .35s}
.qk-step.on .qk-step-s{max-height:80px;margin-top:6px}
.qk-step-bar{position:absolute;left:0;bottom:0;height:4px;background:${C.lime};animation:qkBar 3.5s linear forwards}
.qk-stage{background:linear-gradient(135deg,${C.purple},${C.purple2});border-radius:32px;min-height:420px;padding:40px;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
.qk-stage:before{content:'';position:absolute;width:300px;height:300px;border-radius:50%;background:${C.lime};opacity:.25;filter:blur(60px);top:-80px;right:-80px}

/* pricing */
.qk-pricing{display:grid;grid-template-columns:1.1fr .9fr;gap:24px;margin-top:56px;align-items:stretch}
.qk-plan{position:relative;background:white;border-radius:32px;padding:44px;box-shadow:14px 14px 0 ${C.lime};height:100%}
.qk-plan-tag{position:absolute;top:-16px;right:32px;background:${C.lime};color:${C.ink};font-weight:800;font-size:13px;padding:8px 16px;border-radius:999px;transform:rotate(3deg)}
.qk-plan-list{display:grid;grid-template-columns:1fr 1fr;gap:12px 20px}
.qk-plan-list>div{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15px}
.qk-tick{flex:none;width:24px;height:24px;border-radius:8px;background:${C.purple};color:white;display:flex;align-items:center;justify-content:center;font-size:13px}
.qk-calc{background:${C.ink2};border:1px solid rgba(255,255,255,.1);border-radius:32px;padding:40px;height:100%}
.qk-range{-webkit-appearance:none;appearance:none;width:100%;height:10px;border-radius:99px;outline:none;margin-top:18px;cursor:pointer}
.qk-range::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;border-radius:50%;background:white;border:6px solid ${C.lime};box-shadow:0 4px 14px rgba(0,0,0,.4);cursor:grab}
.qk-range::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:white;border:6px solid ${C.lime};cursor:grab}

.qk-paid{background:#F0EBFF;padding:20px 24px;text-align:center;color:${C.purple};font-size:14px}
.qk-paid a{color:${C.purple};font-weight:800}

/* faq */
.qk-faq{border:2px solid ${C.line};border-radius:20px;padding:22px 26px;margin-bottom:12px;cursor:pointer;background:white;transition:all .2s}
.qk-faq:hover{border-color:${C.purple}}
.qk-faq.open{border-color:${C.ink};box-shadow:6px 6px 0 ${C.purple}}
.qk-faq-q{display:flex;justify-content:space-between;align-items:center;gap:16px;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:20px;letter-spacing:-.01em}
.qk-faq-plus{flex:none;width:36px;height:36px;border-radius:12px;background:#F0EBFF;color:${C.purple};display:flex;align-items:center;justify-content:center;font-size:24px;transition:transform .3s,background .3s}
.qk-faq.open .qk-faq-plus{transform:rotate(45deg);background:${C.lime};color:${C.ink}}
.qk-faq-a{overflow:hidden;transition:max-height .4s ease;color:${C.muted};line-height:1.7;font-size:16px}

/* cta + footer */
.qk-cta{background:${C.lime};padding:130px 24px;text-align:center}
.qk-footer{background:${C.ink};padding:56px 24px;text-align:center}
.qk-footer-links{display:flex;gap:28px;justify-content:center;flex-wrap:wrap;margin-bottom:20px}
.qk-footer-links a,.qk-footer-links button{color:${C.lilac};font-size:14px;font-weight:700;text-decoration:none;background:none;border:none;cursor:pointer;font-family:inherit;padding:0}
.qk-footer-links a:hover,.qk-footer-links button:hover{color:${C.lime}}

/* keyframes */
@keyframes qkUp{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
@keyframes qkWord{from{opacity:0;transform:translateY(100%)}to{opacity:1;transform:none}}
@keyframes qkFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
@keyframes qkPing{0%{box-shadow:0 0 0 0 rgba(198,255,61,.7)}100%{box-shadow:0 0 0 12px rgba(198,255,61,0)}}
@keyframes qkSlide{from{opacity:0;transform:translateX(-30px) scale(.95)}to{opacity:1;transform:none}}
@keyframes qkPop{from{opacity:0;transform:scale(.92) translateY(12px)}to{opacity:1;transform:none}}
@keyframes qkMarq{to{transform:translateX(-50%)}}
@keyframes qkBar{from{width:0}to{width:100%}}

@media (prefers-reduced-motion: reduce){.qk *{animation:none!important;transition:none!important}}

/* responsive */
@media (max-width:960px){
  .qk-nav-links,.qk-nav-cta{display:none}
  .qk-burger{display:block}
  .qk-nav,.qk-nav.scrolled{padding:14px 20px}
  .qk-hero-inner,.qk-how,.qk-pricing{grid-template-columns:1fr}
  .qk-hero{padding:120px 0 80px}
  .qk-dash{transform:none}
  .qk-features{grid-template-columns:1fr 1fr}
  .qk-stats{grid-template-columns:1fr 1fr;gap:32px}
  .qk-section{padding:90px 0}
  .qk-stage{min-height:340px;padding:28px}
}
@media (max-width:600px){
  .qk-features,.qk-plan-list{grid-template-columns:1fr}
  .qk-plan,.qk-calc{padding:30px 24px}
  .qk-hero-ctas .qk-btn{width:100%}
  .qk-mq-item{font-size:18px}
  .qk-faq-q{font-size:17px}
}
`;
