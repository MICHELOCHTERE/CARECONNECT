import { useState, useEffect } from "react";
import { db } from "./firebase";
import { collection, addDoc, onSnapshot, query, where, serverTimestamp, doc, updateDoc } from "firebase/firestore";
import { QK, CountUp } from "./qkTheme";

const GREY = "#F4F2F8";
const s = {
  container: { maxWidth: 1180, margin: "0 auto", padding: "32px 20px 60px" },
  card: { background: "#ffffff", border: `2px solid ${QK.line}`, borderRadius: 20, overflow: "hidden", marginBottom: 20 },
  cardHead: { background: "#fff", borderBottom: `2px solid ${QK.line}`, padding: "18px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" },
  cardTitle: { fontFamily: QK.display, fontWeight: 800, letterSpacing: "-.02em", fontSize: 22, color: QK.ink },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 640 },
  th: { textAlign: "left", padding: "14px 20px", fontSize: 12, color: QK.muted, textTransform: "uppercase", letterSpacing: "0.1em", borderBottom: `2px solid ${QK.line}`, fontWeight: 800 },
  td: { padding: "16px 20px", fontSize: 14, borderBottom: `1px solid ${QK.line}`, color: QK.ink, verticalAlign: "middle" },
  tdSub: { fontSize: 12, color: QK.muted, marginTop: 3 },
  pill: (color) => ({ display: "inline-block", padding: "6px 12px", borderRadius: 999, fontSize: 12, fontWeight: 800, background: color.bg, color: color.text, border: `1px solid ${color.border}`, whiteSpace: "nowrap" }),
  btn: { padding: "11px 18px", borderRadius: 12, border: "none", background: QK.ink, color: "white", fontSize: 14, fontWeight: 800, cursor: "pointer" },
  btnOutline: { padding: "11px 18px", borderRadius: 12, border: `2px solid ${QK.line}`, background: "#fff", color: QK.ink, fontSize: 14, fontWeight: 800, cursor: "pointer" },
  btnSm: { padding: "7px 12px", borderRadius: 10, border: "none", background: QK.ink, color: "white", fontSize: 12, fontWeight: 800, cursor: "pointer" },
  btnSmOutline: { padding: "7px 12px", borderRadius: 10, border: `2px solid ${QK.line}`, background: "#fff", color: QK.ink, fontSize: 12, fontWeight: 700, cursor: "pointer" },
  modal: { position: "fixed", inset: 0, background: "rgba(14,8,32,0.6)", backdropFilter: "blur(6px)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 16px" },
  modalBox: { background: "#ffffff", borderRadius: 24, width: "100%", maxWidth: 640, maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 30px 80px rgba(14,8,32,.35)" },
  modalHead: { background: QK.ink, padding: "22px 26px", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0, gap: 12 },
  modalTitle: { fontFamily: QK.display, fontWeight: 800, letterSpacing: "-.02em", fontSize: 26, color: "white" },
  modalBody: { padding: 26, overflowY: "auto" },
  label: { display: "block", color: QK.ink, fontSize: 13, fontWeight: 800, marginBottom: 8 },
  input: { width: "100%", background: "#fff", border: `2px solid ${QK.line}`, borderRadius: 12, padding: "12px 14px", color: QK.ink, fontSize: 15, outline: "none", boxSizing: "border-box" },
  select: { width: "100%", background: "#fff", border: `2px solid ${QK.line}`, borderRadius: 12, padding: "12px 14px", color: QK.ink, fontSize: 15, outline: "none", boxSizing: "border-box", cursor: "pointer" },
  infoBox: { background: GREY, border: "none", borderRadius: 14, padding: "14px 16px", fontSize: 14, color: QK.ink, marginBottom: 18, lineHeight: 1.6 },
  successBox: { background: "#EAF7EF", border: "1px solid #CDEBD8", borderRadius: 14, padding: 14, fontSize: 14, color: "#17663A", marginBottom: 12, lineHeight: 1.6 },
  refBox: { background: "#fff", border: `2px solid ${QK.line}`, borderRadius: 16, padding: 18, marginBottom: 16 },
  refBoxTitle: { fontSize: 14, fontWeight: 800, color: QK.ink, marginBottom: 12 },
  grid2: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 },
  empty: { textAlign: "center", padding: "60px 20px", color: QK.muted, fontSize: 15 },
  detailSection: { marginBottom: 22 },
  detailTitle: { fontSize: 13, color: QK.muted, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 12, paddingBottom: 8, borderBottom: `2px solid ${QK.line}` },
  detailGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 },
  detailItem: { background: "#F8F7FB", borderRadius: 12, padding: "12px 14px" },
  detailLabel: { fontSize: 11, color: QK.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4, fontWeight: 800 },
  detailValue: { fontSize: 14, color: QK.ink, fontWeight: 600 },
  ratingBadge: (val) => {
    const good = { bg: "#EAF7EF", text: "#17663A", border: "#CDEBD8" };
    const mid = { bg: GREY, text: "#4B4560", border: "#E4E0EC" };
    const bad = { bg: "#FDF0F0", text: "#A12C2C", border: "#F3D3D3" };
    const colors = { "Excellent": good, "Very Good": good, "Good": mid, "Satisfactory": mid, "Poor": bad };
    const c = colors[val] || mid;
    return { display: "inline-block", padding: "4px 10px", borderRadius: 999, fontSize: 12, fontWeight: 800, background: c.bg, color: c.text, border: `1px solid ${c.border}` };
  },
};

const STATUS_COLORS = {
  pending:   { bg: GREY, text: "#4B4560", border: "#E4E0EC", label: "Pending" },
  completed: { bg: "#EAF7EF", text: "#17663A", border: "#CDEBD8", label: "Completed" },
};

const CARER_STATUS = {
  none:     { bg: GREY, text: "#4B4560", border: "#E4E0EC", label: "No references" },
  partial:  { bg: GREY, text: "#4B4560", border: "#E4E0EC", label: "In progress" },
  complete: { bg: "#EAF7EF", text: "#17663A", border: "#CDEBD8", label: "Fully referenced" },
};

function uid() { return Math.random().toString(36).slice(2, 11) + Date.now().toString(36); }

function downloadReferencePDF(r) {
  const RATINGS_ORDER = ["Excellent", "Very Good", "Good", "Satisfactory", "Poor"];
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Reference — ${r.carerName}</title>
    <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;font-size:13px;color:#1a1a2e;padding:32px}h1{font-size:22px;color:#6C3FC5;margin-bottom:4px}.sub{color:#9b7fd4;font-size:12px;margin-bottom:24px}.section{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#6C3FC5;border-bottom:1px solid #e8e0f5;padding-bottom:6px;margin:20px 0 12px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}.item{background:#f8f5ff;border-radius:6px;padding:8px 12px}.item-label{font-size:9px;color:#9b7fd4;text-transform:uppercase;letter-spacing:.08em;margin-bottom:3px}.item-value{font-size:12px;color:#1a1a2e}.full{background:#f8f5ff;border-radius:6px;padding:8px 12px;margin-bottom:8px}table{width:100%;border-collapse:collapse;margin-bottom:8px}th{background:#f8f5ff;padding:7px 8px;font-size:10px;color:#9b7fd4;text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid #e8e0f5;text-align:center}th:first-child{text-align:left}td{padding:7px 8px;border-bottom:1px solid #f0ebff;font-size:12px;text-align:center}td:first-child{text-align:left}.tick{color:#6C3FC5;font-weight:700}.sig{font-style:italic;font-size:15px}.footer{margin-top:32px;padding-top:12px;border-top:1px solid #e8e0f5;font-size:10px;color:#9b7fd4;text-align:center}</style>
    </head><body>
    <h1>Professional Reference</h1>
    <div class="sub">Applicant: <strong>${r.carerName}</strong> &nbsp;·&nbsp; Agency: <strong>${r.agencyName}</strong> &nbsp;·&nbsp; Completed: ${r.refDate || new Date().toLocaleDateString("en-GB")}</div>
    <div class="section">⭐ Personal Attributes</div>
    <table><thead><tr><th>Attribute</th>${RATINGS_ORDER.map(rt => `<th>${rt}</th>`).join("")}</tr></thead>
    <tbody>${r.ratings ? Object.entries(r.ratings).map(([attr, val]) => `<tr><td>${attr}</td>${RATINGS_ORDER.map(rt => `<td>${val === rt ? '<span class="tick">✓</span>' : ""}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="6">No ratings</td></tr>`}</tbody></table>
    <div class="section">📋 Additional Information</div>
    <div class="grid">
      <div class="item"><div class="item-label">Known How Long</div><div class="item-value">${r.knownHowLong || "—"}</div></div>
      <div class="item"><div class="item-label">Known Capacity</div><div class="item-value">${r.knownCapacity || "—"}</div></div>
      <div class="item"><div class="item-label">Sick Days (2 yrs)</div><div class="item-value">${r.sickDays || "—"}</div></div>
      <div class="item"><div class="item-label">Would Re-employ</div><div class="item-value">${r.reemploy || "—"}</div></div>
      <div class="item"><div class="item-label">Criminal Convictions</div><div class="item-value">${r.criminalConvictions || "—"}</div></div>
    </div>
    ${r.criminalDetails ? `<div class="full"><div class="item-label">Conviction Details</div><div class="item-value">${r.criminalDetails}</div></div>` : ""}
    ${r.reemployReason ? `<div class="full"><div class="item-label">Re-employ Reason</div><div class="item-value">${r.reemployReason}</div></div>` : ""}
    ${r.additionalComments ? `<div class="full"><div class="item-label">Additional Comments</div><div class="item-value">${r.additionalComments}</div></div>` : ""}
    <div class="section">✍️ Referee Details</div>
    <div class="grid">
      <div class="item"><div class="item-label">Name</div><div class="item-value">${r.refName || "—"}</div></div>
      <div class="item"><div class="item-label">Position</div><div class="item-value">${r.refPosition || "—"}</div></div>
      <div class="item"><div class="item-label">Company</div><div class="item-value">${r.refCompany || "—"}</div></div>
      <div class="item"><div class="item-label">Contact</div><div class="item-value">${r.refContact || "—"}</div></div>
    </div>
    <div class="full"><div class="item-label">Signature</div><div class="sig">${r.refSignature || "—"}</div></div>
    <div class="footer">Generated by Quikcare · quikcare.co.uk · ${new Date().toLocaleDateString("en-GB")}</div>
  </body></html>`;
  const win = window.open("", "_blank");
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 500);
}

function DetailModal({ req, onClose }) {
  if (!req) return null;
  const r = req;
  return (
    <div style={s.modal} onClick={onClose}>
      <div className="qk-pop" style={s.modalBox} onClick={e => e.stopPropagation()}>
        <div style={s.modalHead}>
          <div style={s.modalTitle}>{r.refereeName}</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {r.status === "completed" && <button style={{ ...s.btn, background: "white", color: QK.ink, fontSize: 13 }} onClick={() => downloadReferencePDF(r)}>⬇ Download PDF</button>}
            <button style={{ background: "rgba(255,255,255,.1)", border: "none", fontSize: 20, color: "white", cursor: "pointer", width: 38, height: 38, borderRadius: 12 }} onClick={onClose}>×</button>
          </div>
        </div>
        <div style={s.modalBody}>
          {r.status === "pending" ? (
            <>
              <div style={s.infoBox}>Reference link sent to <strong>{r.refereeEmail}</strong>. Waiting for response.</div>
            </>
          ) : (
            <>
              <div style={s.detailSection}>
                <div style={s.detailTitle}>⭐ Personal Attributes</div>
                <div style={s.detailGrid}>
                  {r.ratings && Object.entries(r.ratings).map(([attr, val]) => (
                    <div key={attr} style={s.detailItem}><div style={s.detailLabel}>{attr}</div><div style={s.detailValue}><span style={s.ratingBadge(val)}>{val}</span></div></div>
                  ))}
                </div>
              </div>
              <div style={s.detailSection}>
                <div style={s.detailTitle}>📋 Additional Information</div>
                <div style={s.detailGrid}>
                  {[["Known How Long", r.knownHowLong], ["Known Capacity", r.knownCapacity], ["Sick Days (2 yrs)", r.sickDays], ["Criminal Convictions", r.criminalConvictions], ["Would Re-employ", r.reemploy]].map(([l, v]) => (
                    <div key={l} style={s.detailItem}><div style={s.detailLabel}>{l}</div><div style={s.detailValue}>{v || "—"}</div></div>
                  ))}
                </div>
                {r.criminalDetails && <div style={{ ...s.detailItem, marginTop: 8 }}><div style={s.detailLabel}>Conviction Details</div><div style={s.detailValue}>{r.criminalDetails}</div></div>}
                {r.reemployReason && <div style={{ ...s.detailItem, marginTop: 8 }}><div style={s.detailLabel}>Re-employ Reason</div><div style={s.detailValue}>{r.reemployReason}</div></div>}
                {r.additionalComments && <div style={{ ...s.detailItem, marginTop: 8 }}><div style={s.detailLabel}>Additional Comments</div><div style={s.detailValue}>{r.additionalComments}</div></div>}
              </div>
              <div style={s.detailSection}>
                <div style={s.detailTitle}>✍️ Referee Details</div>
                <div style={s.detailGrid}>
                  {[["Name", r.refName], ["Position", r.refPosition], ["Company", r.refCompany], ["Contact", r.refContact], ["Signature", r.refSignature], ["Date Signed", r.refDate]].map(([l, v]) => (
                    <div key={l} style={s.detailItem}><div style={s.detailLabel}>{l}</div><div style={s.detailValue}>{v || "—"}</div></div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function CarerReferenceRow({ carerName, refs, onViewRef, onResend, onEditEmail }) {
  const [expanded, setExpanded] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editEmail, setEditEmail] = useState("");
  const [hov, setHov] = useState(false);
  const completed = refs.filter(r => r.status === "completed").length;
  const total = refs.length;
  const statusKey = total === 0 ? "none" : completed >= 2 ? "complete" : "partial";
  const sc = CARER_STATUS[statusKey];
  return (
    <>
      <tr style={{ cursor: "pointer", background: expanded || hov ? "#F8F7FB" : "transparent", transition: "background .15s" }} onClick={() => setExpanded(e => !e)} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
        <td style={s.td}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ flex: "none", width: 38, height: 38, borderRadius: 12, background: hov || expanded ? QK.purple : "#EEEBF5", color: hov || expanded ? "white" : QK.ink, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, transition: "all .2s" }}>{(carerName || "?").split(" ").map(w => w[0]).slice(0, 2).join("")}</div>
            <div><div style={{ fontWeight: 800 }}>{carerName}</div><div style={s.tdSub}>{total} request{total === 1 ? "" : "s"} sent</div></div>
          </div>
        </td>
        <td style={s.td}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ flex: 1, maxWidth: 120, height: 8, background: QK.line, borderRadius: 999, overflow: "hidden" }}>
              <div style={{ width: `${Math.min((completed / 2) * 100, 100)}%`, height: "100%", background: completed >= 2 ? QK.green : QK.purple, borderRadius: 999, animation: "qkBar .8s cubic-bezier(.2,.7,.2,1)" }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 800, color: QK.ink }}>{completed}/2</span>
          </div>
        </td>
        <td style={s.td}><span style={s.pill(sc)}>{sc.label}</span></td>
        <td style={s.td}><span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: QK.ink, fontSize: 13, fontWeight: 800 }}>{expanded ? "Hide" : "Show"} <span style={{ display: "inline-block", transition: "transform .25s", transform: expanded ? "rotate(180deg)" : "none" }}>▾</span></span></td>
      </tr>
      {expanded && refs.map(ref => (
        <tr key={ref.id} className="qk-in" style={{ background: "#F8F7FB" }}>
          <td style={{ ...s.td, paddingLeft: 70 }}><div style={{ fontSize: 14, fontWeight: 700 }}>{ref.refereeName}</div><div style={{ fontSize: 12, color: QK.muted }}>{ref.refereeEmail}</div></td>
          <td style={s.td}><div style={{ fontSize: 13, color: QK.muted }}>{ref.refereeOrg || "—"}</div></td>
          <td style={s.td}><span style={s.pill(STATUS_COLORS[ref.status] || STATUS_COLORS.pending)}>{(STATUS_COLORS[ref.status] || STATUS_COLORS.pending).label}</span></td>
          <td style={s.td}>
            {ref.status === "completed" ? (
              <div style={{ display: "flex", gap: 6 }}>
                <button style={s.btnSm} onClick={() => onViewRef(ref)}>View</button>
                <button style={s.btnSmOutline} onClick={() => downloadReferencePDF(ref)}>⬇ PDF</button>
              </div>
            ) : editingId === ref.id ? (
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input
                  type="email"
                  value={editEmail}
                  onChange={e => setEditEmail(e.target.value)}
                  style={{ fontSize: 13, padding: "7px 10px", border: `2px solid ${QK.line}`, borderRadius: 10, outline: "none", width: 190 }}
                  autoFocus
                />
                <button style={s.btnSm} onClick={async () => {
                  await onEditEmail(ref.id, editEmail);
                  setEditingId(null);
                }}>Save</button>
                <button style={s.btnSmOutline} onClick={() => setEditingId(null)}>✕</button>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 6 }}>
                <button style={s.btnSmOutline} onClick={() => onResend(ref)}>🔁 Resend</button>
                <button style={s.btnSmOutline} onClick={() => { setEditingId(ref.id); setEditEmail(ref.refereeEmail); }} title="Edit email">✏️ Edit email</button>
              </div>
            )}
          </td>
        </tr>
      ))}
    </>
  );
}

// ─── Empty referee form ───────────────────────────────────────────────
const emptyRef = () => ({ name: "", email: "", org: "" });

// Defined OUTSIDE the component — prevents cursor-losing-focus bug on each keystroke
function RefInput({ label, value, onChange, type = "text", placeholder }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={s.label}>{label}</label>
      <input type={type} style={s.input} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
    </div>
  );
}

export default function ReferencesPanel({ agency, applications }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resending, setResending] = useState(null);
  const [showSend, setShowSend] = useState(false);
  const [sendMode, setSendMode] = useState("carer");
  // From application mode
  const [selectedApp, setSelectedApp] = useState("");
  // Manual mode — two referees
  const [manualCarerName, setManualCarerName] = useState("");
  const [referee1, setReferee1] = useState(emptyRef());
  const [referee2, setReferee2] = useState(emptyRef());
  const [sending, setSending] = useState(false);
  const [viewReq, setViewReq] = useState(null);

  useEffect(() => {
    const q = query(collection(db, "referenceRequests"), where("agencySlug", "==", agency.slug));
    const unsub = onSnapshot(q, snap => {
      setRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      setLoading(false);
    });
    return () => unsub();
  }, [agency.slug]);

  const grouped = requests.reduce((acc, req) => {
    if (!acc[req.carerName]) acc[req.carerName] = [];
    acc[req.carerName].push(req);
    return acc;
  }, {});

  const approvedApps = applications.filter(a => a.status === "approved");
  const chosenApp = approvedApps.find(a => a.id === selectedApp);
  // Pull both referees from application
  const appRefs = chosenApp?.refs || [];

  const totalCarers = Object.keys(grouped).length;
  const fullyReferenced = Object.values(grouped).filter(refs => refs.filter(r => r.status === "completed").length >= 2).length;
  const pendingCount = requests.filter(r => r.status === "pending").length;

  const handleEditEmail = async (refId, newEmail) => {
    try {
      await updateDoc(doc(db, "referenceRequests", refId), { refereeEmail: newEmail });
    } catch (e) {
      console.error("Failed to update email:", e);
      alert("Could not save email. Please try again.");
    }
  };

  const handleResend = async (ref) => {
    if (resending) return;
    setResending(ref.id);
    try {
      const link = `${window.location.origin}/reference/${ref.token}`;
      await fetch("/api/send-reference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refereeName: ref.refereeName,
          refereeEmail: ref.refereeEmail,
          carerName: ref.carerName,
          agencyName: agency.agencyName,
          referenceLink: link,
        }),
      });
      alert(`✅ Reference request resent to ${ref.refereeEmail}!`);
    } catch (e) {
      console.error(e);
      alert("Failed to resend. Please try copying the link manually.");
    }
    setResending(null);
  };

  const sendEmail = async (refereeName, refereeEmail, carerName, link) => {
    try {
      await fetch("/api/send-reference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refereeName, refereeEmail, carerName, agencyName: agency.agencyName, referenceLink: link }),
      });
    } catch (e) { console.error("Email failed:", e); }
  };

  const createRequest = async (carerName, refereeName, refereeEmail, refereeOrg, applicationId = "") => {
    const token = uid();
    await addDoc(collection(db, "referenceRequests"), {
      token, agencySlug: agency.slug, agencyName: agency.agencyName,
      applicationId, carerName, refereeName, refereeEmail, refereeOrg,
      status: "pending", createdAt: serverTimestamp(),
    });
    const link = `${window.location.origin}/reference/${token}`;
    await sendEmail(refereeName, refereeEmail, carerName, link);
    return link;
  };

  const resetModal = () => {
    setSelectedApp("");
    setManualCarerName("");
    setReferee1(emptyRef());
    setReferee2(emptyRef());
    setSendMode("carer");
    setShowSend(false);
  };

  const handleSend = async () => {
    setSending(true);
    try {
      if (sendMode === "carer") {
        // From application — send to ALL referees on file (up to 2)
        if (!chosenApp) { alert("Please select a carer."); setSending(false); return; }
        if (appRefs.length === 0) { alert("This carer has no referee details on file. Use Manual Entry."); setSending(false); return; }
        const carerName = `${chosenApp.firstName} ${chosenApp.lastName}`;
        const toSend = appRefs.slice(0, 2); // max 2
        for (const ref of toSend) {
          if (!ref.email) continue;
          await createRequest(carerName, ref.name || "Referee", ref.email, ref.org || "", chosenApp.id);
        }
        alert(`✅ Reference requests sent to ${toSend.length} referee(s) for ${carerName}!`);
      } else {
        // Manual — validate at least referee 1
        if (!manualCarerName.trim()) { alert("Please enter the applicant name."); setSending(false); return; }
        if (!referee1.name.trim() || !referee1.email.trim()) { alert("Please fill in Referee 1 name and email."); setSending(false); return; }
        await createRequest(manualCarerName.trim(), referee1.name.trim(), referee1.email.trim(), referee1.org.trim());
        // Send referee 2 if filled in
        if (referee2.name.trim() && referee2.email.trim()) {
          await createRequest(manualCarerName.trim(), referee2.name.trim(), referee2.email.trim(), referee2.org.trim());
          alert(`✅ Reference requests sent to both referees for ${manualCarerName.trim()}!`);
        } else {
          alert(`✅ Reference request sent to ${referee1.name.trim()}!\n\nReferee 2 was left blank — you can send it later.`);
        }
      }
      resetModal();
    } catch (e) {
      console.error(e);
      alert("Failed to send. Please try again.");
    }
    setSending(false);
  };

  return (
    <div style={s.container}>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16, marginBottom: 20 }}>
        {[["Carers in progress", totalCarers], ["Awaiting response", pendingCount], ["Fully referenced", fullyReferenced]].map(([l, v], i) => (
          <div key={l} className="qk-in" style={{ animationDelay: `${i * 0.06}s`, background: "#ffffff", borderRadius: 20, padding: "22px 24px", border: `2px solid ${QK.line}` }}>
            <div className="qk-statnum" style={{ fontSize: 48, lineHeight: 1, fontWeight: 800, color: QK.ink, fontFamily: QK.display, letterSpacing: "-.03em" }}><CountUp value={v} /></div>
            <div style={{ fontSize: 13, color: QK.muted, fontWeight: 800, marginTop: 8 }}>{l}</div>
          </div>
        ))}
      </div>

      <div style={{ ...s.infoBox, marginBottom: 20 }}>
        ℹ️ A carer is <strong>fully referenced</strong> only when both referees have completed and submitted their forms.
      </div>

      <div style={s.card}>
        <div style={s.cardHead}>
          <div style={s.cardTitle}>Reference requests</div>
          <button style={{ ...s.btn, background: QK.purple }} onClick={() => setShowSend(true)}>+ Send request</button>
        </div>
        {loading ? (
          <div style={s.empty}><span className="qk-spin" style={{ color: QK.purple, marginRight: 10 }} />Loading…</div>
        ) : Object.keys(grouped).length === 0 ? (
          <div style={s.empty}><div style={{ fontSize: 40, marginBottom: 10 }}>📬</div><div style={{ fontFamily: QK.display, fontWeight: 800, fontSize: 22, color: QK.ink, marginBottom: 6 }}>No reference requests yet</div>Click "+ Send request" to get started.</div>
        ) : (
          <div className="qk-table-wrap"><table style={s.table}>
            <thead>
              <tr style={{ background: "#FBFAFD" }}>
                {["Applicant", "Progress", "Status", "Actions"].map(h => <th key={h} style={s.th}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {Object.entries(grouped).map(([carerName, refs]) => (
                <CarerReferenceRow key={carerName} carerName={carerName} refs={refs} onViewRef={setViewReq} onResend={handleResend} onEditEmail={handleEditEmail} />
              ))}
            </tbody>
          </table></div>
        )}
      </div>

      {/* Send modal */}
      {showSend && (
        <div style={s.modal} onClick={resetModal}>
          <div className="qk-pop" style={s.modalBox} onClick={e => e.stopPropagation()}>
            <div style={s.modalHead}>
              <div style={s.modalTitle}>Send reference requests</div>
              <button style={{ background: "rgba(255,255,255,.1)", border: "none", fontSize: 20, color: "white", cursor: "pointer", width: 38, height: 38, borderRadius: 12 }} onClick={resetModal}>×</button>
            </div>
            <div style={s.modalBody}>
              {/* Mode toggle */}
              <div style={{ display: "flex", gap: 4, marginBottom: 20, background: GREY, borderRadius: 14, padding: 4 }}>
                {[["carer", "📁 From Application"], ["manual", "✏️ Manual Entry"]].map(([mode, label]) => (
                  <button key={mode} type="button"
                    style={{ flex: 1, padding: "11px 12px", borderRadius: 11, border: "none", background: sendMode === mode ? "white" : "transparent", color: sendMode === mode ? QK.ink : QK.muted, fontSize: 14, fontWeight: 800, cursor: "pointer", boxShadow: sendMode === mode ? "0 2px 8px rgba(14,8,32,.1)" : "none" }}
                    onClick={() => setSendMode(mode)}>{label}</button>
                ))}
              </div>

              {sendMode === "carer" ? (
                <>
                  <div style={s.infoBox}>
                    Select an approved carer — requests will automatically be sent to <strong>both referees</strong> they listed in their application.
                  </div>
                  {approvedApps.length === 0 ? (
                    <div style={{ color: "#A12C2C", fontSize: 14, fontWeight: 700 }}>No approved carers yet. Use Manual Entry instead.</div>
                  ) : (
                    <>
                      <div style={{ marginBottom: 16 }}>
                        <label style={s.label}>Select Carer</label>
                        <select style={s.select} value={selectedApp} onChange={e => setSelectedApp(e.target.value)}>
                          <option value="">Choose carer...</option>
                          {approvedApps.map(a => <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>)}
                        </select>
                      </div>
                      {chosenApp && appRefs.length > 0 && (
                        <div style={{ marginBottom: 16 }}>
                          <div style={s.label}>Referees on file</div>
                          {appRefs.slice(0, 2).map((ref, i) => (
                            <div key={i} style={{ ...s.refBox, marginBottom: 8 }}>
                              <div style={{ fontSize: 14, fontWeight: 800, color: QK.ink }}>Referee {i + 1}: {ref.name || "—"}</div>
                              <div style={{ fontSize: 13, color: QK.muted, marginTop: 2 }}>{ref.email} {ref.org ? `· ${ref.org}` : ""}</div>
                            </div>
                          ))}
                          {appRefs.length === 0 && <div style={{ color: "#A12C2C", fontSize: 14 }}>No referee details on file. Use Manual Entry.</div>}
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                  <div style={s.infoBox}>Fill in both referees and send in one click. Referee 2 is optional — you can send it later.</div>
                  <div style={{ marginBottom: 16 }}>
                    <label style={s.label}>Applicant Name (who the reference is for)</label>
                    <input type="text" style={s.input} placeholder="e.g. John Smith" value={manualCarerName} onChange={e => setManualCarerName(e.target.value)} />
                  </div>

                  <div style={s.refBox}>
                    <div style={s.refBoxTitle}>👤 Referee 1 (required)</div>
                    <div style={s.grid2}>
                      <RefInput label="Name" value={referee1.name} onChange={v => setReferee1(r => ({ ...r, name: v }))} placeholder="Full name" />
                      <RefInput label="Email" type="email" value={referee1.email} onChange={v => setReferee1(r => ({ ...r, email: v }))} placeholder="email@example.com" />
                    </div>
                    <RefInput label="Organisation (optional)" value={referee1.org} onChange={v => setReferee1(r => ({ ...r, org: v }))} placeholder="e.g. NHS, Sunrise Care Home..." />
                  </div>

                  <div style={s.refBox}>
                    <div style={s.refBoxTitle}>👤 Referee 2 <span style={{ color: QK.muted, fontWeight: 600, fontSize: 12 }}>(optional — can be sent later)</span></div>
                    <div style={s.grid2}>
                      <RefInput label="Name" value={referee2.name} onChange={v => setReferee2(r => ({ ...r, name: v }))} placeholder="Full name" />
                      <RefInput label="Email" type="email" value={referee2.email} onChange={v => setReferee2(r => ({ ...r, email: v }))} placeholder="email@example.com" />
                    </div>
                    <RefInput label="Organisation (optional)" value={referee2.org} onChange={v => setReferee2(r => ({ ...r, org: v }))} placeholder="e.g. NHS, Sunrise Care Home..." />
                  </div>
                </>
              )}

              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button style={{ ...s.btn, background: QK.purple, flex: 1, padding: 15, opacity: sending ? 0.7 : 1 }} disabled={sending} onClick={handleSend}>
                  {sending ? <><span className="qk-spin" /> &nbsp;Sending…</> : "Send reference request(s) →"}
                </button>
                <button style={{ ...s.btnOutline, padding: 15 }} onClick={resetModal}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <DetailModal req={viewReq} onClose={() => setViewReq(null)} />
    </div>
  );
}
