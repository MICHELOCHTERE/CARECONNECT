import { useState, useMemo, useEffect } from "react";
import { db, auth } from "./firebase";
import { doc, updateDoc, onSnapshot } from "firebase/firestore";
import { QK, CountUp } from "./qkTheme";
import { collectExpiries, trainingItems, bucket, describe, WINDOW_DAYS, DBS_RENEW_YEARS } from "./expiry";

const GREY = "#F4F2F8";
const TONES = {
  expired:  { bg: "#FDF0F0", text: "#A12C2C", border: "#F3D3D3", dot: "#E5484D" },
  soon:     { bg: "#FFF6E5", text: "#8A5A00", border: "#F5DDAA", dot: "#F59E0B" },
  upcoming: { bg: GREY,      text: "#4B4560", border: "#E4E0EC", dot: "#A39DB5" },
};
const ICONS = { visa: "🛂", firstAid: "🩹", dbs: "🛡️", training: "🎓" };

function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/* Live training matrix from the agency's document (falls back to an old browser-only copy) */
export function useLiveTraining(agency) {
  const [matrix, setMatrix] = useState(agency.trainingMatrix);
  const agencyUid = agency.uid || (auth && auth.currentUser && auth.currentUser.uid);
  useEffect(() => {
    if (!agencyUid) return undefined;
    return onSnapshot(doc(db, "agencies", agencyUid), snap => {
      if (snap.exists()) setMatrix(snap.data().trainingMatrix);
    }, err => console.error("Training matrix listener:", err));
  }, [agencyUid]);
  return useMemo(() => {
    if (matrix && Array.isArray(matrix.employees)) return trainingItems(matrix);
    try { return trainingItems(localStorage.getItem(`training-matrix-${agency.slug || "default"}`)); } catch (e) { return []; }
  }, [matrix, agency.slug]);
}

/* Count of items that need action now (expired or due within 30 days) — used for the tab badge */
export function useExpiryCount(applications, training = []) {
  return useMemo(() => {
    const approved = applications.filter(a => a.status === "approved");
    return collectExpiries(approved).filter(i => i.days <= 30).length + training.filter(i => i.days <= 30).length;
  }, [applications, training]);
}

export default function ExpiryPanel({ agency, applications, training = [], onOpenApplicant }) {
  const [filter, setFilter] = useState("action");
  const [editing, setEditing] = useState(null);
  const [newDate, setNewDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [emailsOn, setEmailsOn] = useState(agency.expiryEmails !== false);
  const [savedKey, setSavedKey] = useState(null);

  const approved = useMemo(() => applications.filter(a => a.status === "approved"), [applications]);
  const items = useMemo(() => collectExpiries(approved), [approved]);
  const all = useMemo(() => [...items, ...training].sort((a, b) => a.days - b.days), [items, training]);

  const counts = {
    expired: all.filter(i => i.days < 0).length,
    soon: all.filter(i => i.days >= 0 && i.days <= 30).length,
    upcoming: all.filter(i => i.days > 30).length,
  };
  const shown = all.filter(i => filter === "all" ? true : filter === "action" ? i.days <= 30 : bucket(i.days) === filter);

  const agencyUid = agency.uid || (auth && auth.currentUser && auth.currentUser.uid);

  const toggleEmails = async () => {
    const next = !emailsOn;
    setEmailsOn(next);
    try { if (agencyUid) await updateDoc(doc(db, "agencies", agencyUid), { expiryEmails: next }); }
    catch (e) { console.error("Could not save email setting:", e); setEmailsOn(!next); alert("Could not save this setting. Please try again."); }
  };

  const saveDate = async (item) => {
    if (!newDate) return;
    setSaving(true);
    try {
      // DBS rows show the renewal date, but what we store is the new issue date
      await updateDoc(doc(db, "applications", item.appId), { [`compliance.overrides.${item.field}`]: newDate });
      setSavedKey(item.key);
      setTimeout(() => setSavedKey(null), 2500);
      setEditing(null); setNewDate("");
    } catch (e) {
      console.error("Could not update date:", e);
      alert("Could not save the new date. Please try again.");
    }
    setSaving(false);
  };

  const CARDS = [
    { key: "expired", label: "Expired", value: counts.expired },
    { key: "soon", label: "Due in 30 days", value: counts.soon },
    { key: "upcoming", label: `Due in 31–${WINDOW_DAYS} days`, value: counts.upcoming },
  ];

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "32px 20px 60px" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 22 }}>
        <div>
          <h2 style={{ fontFamily: QK.display, fontWeight: 800, letterSpacing: "-.03em", fontSize: 34, lineHeight: 1, color: QK.ink, margin: "0 0 6px" }}>Expiry alerts</h2>
          <p style={{ fontSize: 14, color: QK.muted, margin: 0 }}>Visas, DBS renewals, first aid and training for your approved carers — next {WINDOW_DAYS} days.</p>
        </div>
        {/* Email toggle */}
        <button onClick={toggleEmails} style={{ display: "flex", alignItems: "center", gap: 12, background: "#fff", border: `2px solid ${QK.line}`, borderRadius: 16, padding: "10px 14px", cursor: "pointer", textAlign: "left" }}>
          <span style={{ position: "relative", width: 44, height: 26, borderRadius: 99, background: emailsOn ? QK.purple : "#D6D2E0", transition: "background .2s", flex: "none" }}>
            <span style={{ position: "absolute", top: 3, left: emailsOn ? 21 : 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "left .2s", boxShadow: "0 1px 3px rgba(0,0,0,.2)" }} />
          </span>
          <span>
            <span style={{ display: "block", fontWeight: 800, fontSize: 14, color: QK.ink }}>Email reminders {emailsOn ? "on" : "off"}</span>
            <span style={{ display: "block", fontSize: 12, color: QK.muted }}>{agency.email ? `To ${agency.email} · ` : ""}60, 30 and 7 days before, and on the day</span>
          </span>
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16, marginBottom: 22 }}>
        {CARDS.map((c, i) => {
          const active = filter === c.key;
          const tone = TONES[c.key];
          return (
            <button key={c.key} className="qk-in" onClick={() => setFilter(active ? "action" : c.key)}
              style={{ animationDelay: `${i * 0.06}s`, textAlign: "left", background: active ? QK.ink : "#fff", border: `2px solid ${active ? QK.ink : QK.line}`, borderRadius: 20, padding: "22px 24px", cursor: "pointer", position: "relative", fontFamily: "inherit" }}>
              <div className="qk-statnum" style={{ fontSize: 48, lineHeight: 1, fontWeight: 800, fontFamily: QK.display, letterSpacing: "-.03em", color: active ? "white" : QK.ink }}><CountUp value={c.value} /></div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 800, marginTop: 8, color: active ? "rgba(255,255,255,.7)" : QK.muted }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: tone.dot }} />{c.label}
              </div>
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {[["action", "Needs action"], ["all", "Everything"], ["expired", "Expired"], ["soon", "Next 30 days"], ["upcoming", `31–${WINDOW_DAYS} days`]].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} style={{ padding: "10px 14px", borderRadius: 12, border: `2px solid ${filter === k ? QK.ink : QK.line}`, background: filter === k ? QK.ink : "#fff", color: filter === k ? "white" : QK.ink, fontSize: 13, fontWeight: 800, cursor: "pointer" }}>{l}</button>
        ))}
      </div>

      <div style={{ background: "#fff", border: `2px solid ${QK.line}`, borderRadius: 20, overflow: "hidden" }}>
        {shown.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px", color: QK.muted, fontSize: 15 }}>
            <div style={{ fontSize: 40, marginBottom: 10 }}>✅</div>
            <div style={{ fontFamily: QK.display, fontWeight: 800, fontSize: 22, color: QK.ink, marginBottom: 6 }}>{all.length === 0 ? "Nothing expiring" : "Nothing in this view"}</div>
            {all.length === 0
              ? (approved.length === 0 ? "Expiry dates appear here once you approve carers." : `None of your approved carers have anything due in the next ${WINDOW_DAYS} days.`)
              : "Try another filter."}
          </div>
        ) : (
          <div className="qk-table-wrap">
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
              <thead>
                <tr style={{ background: "#FBFAFD" }}>
                  {["Carer", "What", "Date", "Status", ""].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "14px 20px", fontSize: 12, color: QK.muted, textTransform: "uppercase", letterSpacing: "0.1em", borderBottom: `2px solid ${QK.line}`, fontWeight: 800 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((item, i) => {
                  const tone = TONES[bucket(item.days)];
                  const isEditing = editing === item.key;
                  const app = item.appId ? applications.find(a => a.id === item.appId) : null;
                  const td = { padding: "16px 20px", borderBottom: `1px solid ${QK.line}`, fontSize: 14, color: QK.ink, verticalAlign: "middle" };
                  return (
                    <tr key={item.key} className="qk-in" style={{ animationDelay: `${Math.min(i, 10) * 0.03}s`, background: savedKey === item.key ? "#EAF7EF" : "transparent", transition: "background .4s" }}>
                      <td style={td}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{ flex: "none", width: 38, height: 38, borderRadius: 12, background: "#EEEBF5", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>
                            {item.carerName.split(" ").map(w => w[0]).slice(0, 2).join("")}
                          </div>
                          <div style={{ fontWeight: 800 }}>{item.carerName}</div>
                        </div>
                      </td>
                      <td style={td}>
                        <div style={{ fontWeight: 700 }}>{ICONS[item.type]} {item.label}</div>
                        {item.note && <div style={{ fontSize: 12, color: QK.muted, marginTop: 3 }}>{item.note}</div>}
                      </td>
                      <td style={{ ...td, fontWeight: 700, whiteSpace: "nowrap" }}>{formatDate(item.date)}</td>
                      <td style={td}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 999, fontSize: 12, fontWeight: 800, background: tone.bg, color: tone.text, border: `1px solid ${tone.border}`, whiteSpace: "nowrap" }}>
                          <span style={{ width: 7, height: 7, borderRadius: "50%", background: tone.dot }} />{describe(item.days)}
                        </span>
                      </td>
                      <td style={{ ...td, textAlign: "right" }}>
                        {savedKey === item.key ? (
                          <span className="qk-pop" style={{ fontWeight: 800, color: "#17663A", fontSize: 13 }}>✓ Updated</span>
                        ) : isEditing ? (
                          <div className="qk-pop" style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
                            <span style={{ fontSize: 12, color: QK.muted, fontWeight: 700 }}>{item.type === "dbs" ? "New issue date" : "New expiry date"}</span>
                            <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} autoFocus
                              style={{ padding: "8px 10px", border: `2px solid ${QK.line}`, borderRadius: 10, fontSize: 13, outline: "none" }} />
                            <button disabled={saving || !newDate} onClick={() => saveDate(item)} style={{ padding: "9px 14px", borderRadius: 10, border: "none", background: QK.purple, color: "white", fontWeight: 800, fontSize: 13, cursor: "pointer", opacity: !newDate ? 0.5 : 1 }}>{saving ? "Saving…" : "Save"}</button>
                            <button onClick={() => { setEditing(null); setNewDate(""); }} style={{ padding: "9px 12px", borderRadius: 10, border: `2px solid ${QK.line}`, background: "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>✕</button>
                          </div>
                        ) : (
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            {item.field && <button onClick={() => { setEditing(item.key); setNewDate(""); }} style={{ padding: "9px 14px", borderRadius: 10, border: "none", background: QK.ink, color: "white", fontWeight: 800, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>Mark renewed</button>}
                            {app && <button onClick={() => onOpenApplicant(app)} style={{ padding: "9px 14px", borderRadius: 10, border: `2px solid ${QK.line}`, background: "#fff", color: QK.ink, fontWeight: 800, fontSize: 13, cursor: "pointer" }}>View</button>}
                            {item.type === "training" && <button onClick={() => { window.history.pushState({}, "", "/training"); window.dispatchEvent(new PopStateEvent("popstate", { state: {} })); }} style={{ padding: "9px 14px", borderRadius: 10, border: `2px solid ${QK.line}`, background: "#fff", color: QK.ink, fontWeight: 800, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>Open matrix</button>}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ marginTop: 16, fontSize: 13, color: QK.muted, lineHeight: 1.6 }}>
        Only approved carers are included. DBS certificates don't legally expire — carers not on the DBS Update Service are flagged for renewal {DBS_RENEW_YEARS} years after issue.
        {" "}Training dates come from your Training Matrix.
      </div>
    </div>
  );
}
