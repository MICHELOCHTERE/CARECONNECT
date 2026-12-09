import React, { useEffect, useState } from "react";

/* Shared Quikcare look — bold purple + lime, matches the homepage */
export const QK = {
  ink: "#0E0820",
  ink2: "#1A1035",
  purple: "#6C3FC5",
  purple2: "#8B5CF6",
  lilac: "#D4B8FF",
  lime: "#C6FF3D",
  limeDark: "#8FBF1F",
  paper: "#FAF8FF",
  soft: "#F0EBFF",
  line: "#E8E0F5",
  muted: "#6B6385",
  red: "#E5484D",
  green: "#1F9D55",
  amber: "#F59E0B",
  display: "'Bricolage Grotesque','DM Sans',sans-serif",
  body: "'DM Sans',sans-serif",
};

const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=DM+Sans:wght@400;500;700&display=swap";

/* Global CSS: focus glow, hover lifts, animations. Inline styles can't do :hover/:focus,
   so these rules target elements inside .qkx and use !important where needed. */
const CSS = `
.qkx{font-family:${QK.body}}
.qkx *{box-sizing:border-box}
.qkx input,.qkx select,.qkx textarea{font-family:inherit;transition:border-color .2s,box-shadow .2s,background .2s,transform .2s}
.qkx input:hover,.qkx select:hover,.qkx textarea:hover{border-color:${QK.purple2}!important}
.qkx input:focus,.qkx select:focus,.qkx textarea:focus{border-color:${QK.purple}!important;background:#fff!important;box-shadow:0 0 0 4px rgba(108,63,197,.18),4px 4px 0 ${QK.purple}!important;outline:none}
.qkx input[type=checkbox],.qkx input[type=radio]{accent-color:${QK.purple};width:18px;height:18px;box-shadow:none!important}
.qkx button{font-family:inherit;transition:transform .18s cubic-bezier(.2,.7,.2,1),box-shadow .18s,background .2s,color .2s,border-color .2s,opacity .2s}
.qkx button:not(:disabled):hover{transform:translateY(-2px)}
.qkx button:not(:disabled):active{transform:translateY(0) scale(.98)}
.qkx button:disabled{cursor:wait}
.qkx a{transition:transform .18s,filter .2s}
.qkx a:hover{transform:translateY(-2px);filter:brightness(1.08)}
.qk-h{font-family:${QK.display};font-weight:800;letter-spacing:-.03em}
.qkx label:has(> input[type=radio]:checked),.qkx label:has(> input[type=checkbox]:checked){border-color:${QK.ink}!important;background:${QK.soft}!important;box-shadow:4px 4px 0 ${QK.purple}}
.qkx label:has(> input[type=radio]){transition:all .18s}
.qkx label:has(> input[type=radio]):hover{border-color:${QK.purple}!important}
@media (max-width:600px){.qk-hide-xs{display:none}}
.qk-in{animation:qkIn .55s cubic-bezier(.2,.7,.2,1) both}
.qk-in2{animation:qkIn .55s .08s cubic-bezier(.2,.7,.2,1) both}
.qk-in3{animation:qkIn .55s .16s cubic-bezier(.2,.7,.2,1) both}
.qk-shake{animation:qkShake .45s}
.qk-pop{animation:qkPop .45s cubic-bezier(.2,.7,.2,1) both}
.qk-lift{transition:transform .2s,box-shadow .2s,border-color .2s}
.qk-lift:hover{transform:translateY(-4px);box-shadow:8px 8px 0 ${QK.purple}!important;border-color:${QK.ink}!important}
.qk-tag{transition:all .18s}
.qk-tag:hover{transform:translateY(-2px) scale(1.03)}
.qk-grid-bg{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:48px 48px;-webkit-mask-image:radial-gradient(ellipse at center,black 30%,transparent 75%);mask-image:radial-gradient(ellipse at center,black 30%,transparent 75%);pointer-events:none}
.qk-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:${QK.lime};animation:qkPing 1.6s infinite}
.qk-spin{display:inline-block;width:16px;height:16px;border-radius:50%;border:3px solid currentColor;border-right-color:transparent;animation:qkSpin .7s linear infinite;vertical-align:-3px}
.qk-float{animation:qkFloat 6s ease-in-out infinite}
.qk-auth{display:grid;grid-template-columns:1fr 1fr;min-height:100vh}
.qk-auth-side{position:relative;overflow:hidden;background:${QK.ink};color:#fff;padding:48px;display:flex;flex-direction:column;justify-content:space-between}
.qk-auth-main{display:flex;align-items:center;justify-content:center;padding:48px 24px;background:${QK.paper}}
.qk-row2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.qk-stats4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.qk-table-wrap{overflow-x:auto}
.qk-confetti{position:fixed;inset:0;pointer-events:none;z-index:3000;overflow:hidden}
.qk-confetti i{position:absolute;top:-20px;width:10px;height:16px;border-radius:3px;animation:qkFall linear forwards}
@keyframes qkIn{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
@keyframes qkPop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
@keyframes qkShake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-8px)}40%,60%{transform:translateX(8px)}}
@keyframes qkPing{0%{box-shadow:0 0 0 0 rgba(198,255,61,.7)}100%{box-shadow:0 0 0 10px rgba(198,255,61,0)}}
@keyframes qkSpin{to{transform:rotate(360deg)}}
@keyframes qkFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes qkFall{to{transform:translateY(110vh) rotate(720deg)}}
@keyframes qkBar{from{width:0}}
@media (prefers-reduced-motion:reduce){.qkx *{animation:none!important;transition:none!important}}
@media (max-width:900px){
  .qk-auth{grid-template-columns:1fr}
  .qk-auth-side{padding:24px 24px 32px;min-height:auto;gap:28px}
  .qk-auth-side .qk-hide-sm{display:none!important}
  .qk-auth-main{padding:32px 20px 48px;align-items:flex-start}
  .qk-stats4{grid-template-columns:1fr 1fr}
}
@media (max-width:600px){
  .qk-row2{grid-template-columns:1fr;gap:0}
  .qk-card{padding:26px 20px!important;border-radius:22px!important;box-shadow:6px 6px 0 ${QK.purple}!important}
  .qk-statnum{font-size:40px!important}
}
`;

export function QkGlobal() {
  return (
    <>
      <link href={FONTS} rel="stylesheet" />
      <style>{CSS}</style>
    </>
  );
}

export function Logo({ dark = false, size = 40, onClick }) {
  return (
    <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, cursor: onClick ? "pointer" : "default" }}>
      <div style={{ width: size, height: size, borderRadius: size * 0.3, background: QK.lime, color: QK.ink, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: QK.display, fontWeight: 800, fontSize: size * 0.55, transform: "rotate(-6deg)" }}>Q</div>
      <span style={{ fontFamily: QK.display, fontWeight: 800, fontSize: size * 0.6, letterSpacing: "-.03em", color: dark ? "#fff" : QK.ink }}>Quikcare</span>
    </div>
  );
}

/* Animated count-up for stats */
export function CountUp({ value, duration = 900 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf; const start = performance.now(); const from = 0; const to = Number(value) || 0;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{v}</>;
}

/* One-shot confetti burst */
export function Confetti({ count = 90 }) {
  const colors = [QK.lime, QK.purple, QK.purple2, QK.lilac, "#ffffff"];
  const pieces = React.useMemo(() => Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.8,
    dur: 2.2 + Math.random() * 1.8,
    color: colors[i % colors.length],
    rot: Math.random() * 360,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [count]);
  return (
    <div className="qk-confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i key={i} style={{ left: `${p.left}%`, background: p.color, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, transform: `rotate(${p.rot}deg)` }} />
      ))}
    </div>
  );
}

/* Split-screen layout for login / register / payment.
   Left: dark animated brand panel. Right: the form. */
const DEFAULT_POINTS = [
  { icon: "⚡", text: "See applications the second they land" },
  { icon: "📁", text: "CV, ID & right-to-work in one place" },
  { icon: "✅", text: "References & DBS without the chasing" },
];

export function AuthShell({ children, headline, sub, points = DEFAULT_POINTS, onLogoClick }) {
  const [i, setI] = useState(0);
  const [mouse, setMouse] = useState({ x: 30, y: 30 });
  useEffect(() => {
    const t = setInterval(() => setI(n => (n + 1) % points.length), 2600);
    return () => clearInterval(t);
  }, [points.length]);
  return (
    <div className="qkx qk-auth">
      <QkGlobal />
      <aside className="qk-auth-side"
        onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); setMouse({ x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 }); }}
        style={{ background: `radial-gradient(500px circle at ${mouse.x}% ${mouse.y}%, rgba(139,92,246,.5), transparent 60%), ${QK.ink}` }}>
        <div className="qk-grid-bg" />
        <div style={{ position: "relative" }}><Logo dark onClick={onLogoClick || (() => { window.location.href = "/"; })} /></div>
        <div style={{ position: "relative" }}>
          <h1 className="qk-h qk-in" style={{ fontSize: "clamp(36px,4.6vw,64px)", lineHeight: .95, margin: "0 0 18px" }}>{headline}</h1>
          {sub && <p className="qk-in2" style={{ color: "rgba(255,255,255,.7)", fontSize: 17, lineHeight: 1.6, maxWidth: 440, margin: 0 }}>{sub}</p>}
          <div className="qk-hide-sm" style={{ marginTop: 36, display: "grid", gap: 10, maxWidth: 420 }}>
            {points.map((p, k) => (
              <div key={p.text} onMouseEnter={() => setI(k)} style={{
                display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 16, cursor: "default",
                background: i === k ? "rgba(198,255,61,.12)" : "rgba(255,255,255,.04)",
                border: `1px solid ${i === k ? "rgba(198,255,61,.5)" : "rgba(255,255,255,.08)"}`,
                transform: i === k ? "translateX(8px)" : "none", transition: "all .35s cubic-bezier(.2,.7,.2,1)",
              }}>
                <span style={{ width: 38, height: 38, borderRadius: 12, background: i === k ? QK.lime : "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, transition: "background .3s" }}>{p.icon}</span>
                <span style={{ fontWeight: 700, color: i === k ? "#fff" : "rgba(255,255,255,.65)" }}>{p.text}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="qk-hide-sm" style={{ position: "relative", color: "rgba(255,255,255,.45)", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          <span className="qk-dot" /> Trusted by UK care agencies · quikcare.co.uk
        </div>
      </aside>
      <main className="qk-auth-main">
        <div style={{ width: "100%", maxWidth: 440 }}>{children}</div>
      </main>
    </div>
  );
}

/* Shared form styles for the auth pages */
export const fs = {
  title: { fontFamily: QK.display, fontWeight: 800, letterSpacing: "-.03em", fontSize: 40, lineHeight: 1, color: QK.ink, margin: "0 0 8px" },
  sub: { color: QK.muted, fontSize: 15, marginBottom: 28 },
  label: { display: "block", color: QK.ink, fontSize: 13, fontWeight: 800, marginBottom: 8 },
  input: { width: "100%", background: "#fff", border: `2px solid ${QK.line}`, borderRadius: 14, padding: "15px 16px", color: QK.ink, fontSize: 15, outline: "none", marginBottom: 18 },
  btn: { width: "100%", padding: "17px", background: QK.purple, border: "none", borderRadius: 14, color: "#fff", fontSize: 16, fontWeight: 800, cursor: "pointer", boxShadow: "0 6px 0 #4A1FA8" },
  btnLime: { width: "100%", padding: "17px", background: QK.lime, border: "none", borderRadius: 14, color: QK.ink, fontSize: 16, fontWeight: 800, cursor: "pointer", boxShadow: `0 6px 0 ${QK.limeDark}` },
  btnGhost: { width: "100%", padding: "15px", background: "transparent", border: `2px solid ${QK.ink}`, borderRadius: 14, color: QK.ink, fontSize: 15, fontWeight: 800, cursor: "pointer" },
  error: { color: "#B42318", fontSize: 14, fontWeight: 700, marginBottom: 16, background: "#FFF1F0", border: "2px solid #FFB4AE", borderRadius: 14, padding: "12px 16px" },
  success: { color: "#146C43", fontSize: 14, fontWeight: 700, marginBottom: 16, background: "#EAFBEF", border: "2px solid #9BE3B4", borderRadius: 14, padding: "12px 16px" },
  link: { color: QK.purple, fontSize: 14, fontWeight: 800, cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3, background: "none", border: "none", padding: 0 },
  back: { background: "none", border: "none", color: QK.muted, fontSize: 14, fontWeight: 700, cursor: "pointer", padding: "0 0 24px 0" },
};

/* Password input with show/hide toggle */
export function PasswordInput({ value, onChange, placeholder, onKeyDown, style }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <input style={{ ...fs.input, paddingRight: 72, ...style }} type={show ? "text" : "password"} placeholder={placeholder} value={value} onChange={onChange} onKeyDown={onKeyDown} />
      <button type="button" onClick={() => setShow(s => !s)} style={{ position: "absolute", right: 10, top: 10, background: QK.soft, border: "none", borderRadius: 10, padding: "7px 10px", fontSize: 12, fontWeight: 800, color: QK.purple, cursor: "pointer" }}>
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}
