import { useState, useEffect } from "react";
import { db } from "./firebase";
import { collection, query, where, getDocs, updateDoc, doc, serverTimestamp } from "firebase/firestore";

const s = {
  wrap: { minHeight: "100vh", background: "#f8f5ff", fontFamily: "'DM Sans', sans-serif", padding: "32px 16px" },
  box: { background: "#ffffff", border: "1px solid #e8e0f5", borderRadius: 16, padding: "32px 28px", width: "100%", maxWidth: 640, margin: "0 auto" },
  logo: { width: 44, height: 44, borderRadius: 10, background: "#6C3FC5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, color: "white", fontFamily: "serif", margin: "0 auto 16px" },
  title: { fontFamily: "'DM Serif Display', serif", fontSize: 26, color: "#6C3FC5", textAlign: "center", marginBottom: 6 },
  sub: { color: "#9b7fd4", fontSize: 14, textAlign: "center", marginBottom: 28, lineHeight: 1.6 },
  section: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#6C3FC5", borderBottom: "1px solid #e8e0f5", paddingBottom: 8, marginBottom: 16, marginTop: 28 },
  label: { display: "block", color: "#6C3FC5", fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 },
  input: { width: "100%", background: "#f8f5ff", border: "1px solid #c5b3e8", borderRadius: 8, padding: "11px 14px", color: "#1a1a2e", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 14 },
  select: { width: "100%", background: "#f8f5ff", border: "1px solid #c5b3e8", borderRadius: 8, padding: "11px 14px", color: "#1a1a2e", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 14 },
  textarea: { width: "100%", background: "#f8f5ff", border: "1px solid #c5b3e8", borderRadius: 8, padding: "11px 14px", color: "#1a1a2e", fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 14, minHeight: 90, resize: "vertical" },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  btn: { width: "100%", padding: "13px", background: "#6C3FC5", border: "none", borderRadius: 8, color: "white", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 8 },
  infoBox: { background: "#f0ebff", border: "1px solid #c5b3e8", borderRadius: 10, padding: "14px 16px", fontSize: 13, color: "#6C3FC5", marginBottom: 20, lineHeight: 1.6 },
  errorBox: { background: "#fff0f0", border: "1px solid #ffb3b3", borderRadius: 10, padding: "14px 16px", fontSize: 13, color: "#cc0000", marginBottom: 20 },
  successBox: { background: "#e8f5eb", border: "1px solid #a3d9b1", borderRadius: 16, padding: "40px 32px", maxWidth: 480, margin: "80px auto", textAlign: "center" },
  ratingRow: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  ratingBtn: (selected) => ({
    padding: "7px 14px", borderRadius: 999, fontSize: 12, fontWeight: 600, cursor: "pointer",
    border: selected ? "2px solid #6C3FC5" : "1px solid #c5b3e8",
    background: selected ? "#6C3FC5" : "#f8f5ff",
    color: selected ? "white" : "#9b7fd4",
  }),
};

const ATTRIBUTES = [
  "Reliability & Punctuality",
  "Communication Skills",
  "Compassion & Empathy",
  "Professionalism",
  "Teamwork",
  "Initiative & Problem Solving",
  "Attention to Detail",
  "Time Management",
];

const RATINGS = ["Excellent", "Very Good", "Good", "Satisfactory", "Poor"];

// Defined OUTSIDE the component to prevent remount on each render
function FieldInput({ label, value, onChange, type = "text", placeholder, required }) {
  return (
    <div>
      <label style={s.label}>{label}{required && " *"}</label>
      <input
        type={type}
        style={s.input}
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

function FieldSelect({ label, value, onChange, options, placeholder }) {
  return (
    <div>
      <label style={s.label}>{label}</label>
      <select style={s.select} value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{placeholder || "Select..."}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

export default function ReferenceForm({ token }) {
  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState(null);
  const [docId, setDocId] = useState(null);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [ratings, setRatings] = useState({});
  const [knownHowLong, setKnownHowLong] = useState("");
  const [knownCapacity, setKnownCapacity] = useState("");
  const [sickDays, setSickDays] = useState("");
  const [reemploy, setReemploy] = useState("");
  const [reemployReason, setReemployReason] = useState("");
  const [criminalConvictions, setCriminalConvictions] = useState("");
  const [criminalDetails, setCriminalDetails] = useState("");
  const [additionalComments, setAdditionalComments] = useState("");
  const [refName, setRefName] = useState("");
  const [refPosition, setRefPosition] = useState("");
  const [refCompany, setRefCompany] = useState("");
  const [refContact, setRefContact] = useState("");
  const [refSignature, setRefSignature] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const q = query(collection(db, "referenceRequests"), where("token", "==", token));
        const snap = await getDocs(q);
        if (snap.empty) {
          setError("This reference link is invalid or has expired. Please contact the agency for a new link.");
        } else {
          const d = snap.docs[0];
          const data = { id: d.id, ...d.data() };
          setRequest(data);
          setDocId(d.id);
          if (data.status === "completed") {
            setSubmitted(true);
          }
        }
      } catch (e) {
        console.error(e);
        setError("Failed to load. Please try again or contact the agency.");
      }
      setLoading(false);
    };
    if (token) load();
    else setError("No reference token provided.");
  }, [token]);

  const handleRating = (attr, val) => {
    setRatings(prev => ({ ...prev, [attr]: val }));
  };

  const handleSubmit = async () => {
    // Validate required fields
    const missingRatings = ATTRIBUTES.filter(a => !ratings[a]);
    if (missingRatings.length > 0) {
      alert(`Please rate all attributes. Missing: ${missingRatings.join(", ")}`);
      return;
    }
    if (!knownHowLong || !knownCapacity) {
      alert("Please fill in how long and in what capacity you know the applicant.");
      return;
    }
    if (!reemploy) {
      alert("Please indicate whether you would re-employ this person.");
      return;
    }
    if (!criminalConvictions) {
      alert("Please answer the criminal convictions question.");
      return;
    }
    if (!refName || !refPosition || !refSignature) {
      alert("Please fill in your name, position, and signature.");
      return;
    }

    setSubmitting(true);
    try {
      await updateDoc(doc(db, "referenceRequests", docId), {
        status: "completed",
        ratings,
        knownHowLong,
        knownCapacity,
        sickDays,
        reemploy,
        reemployReason,
        criminalConvictions,
        criminalDetails,
        additionalComments,
        refName,
        refPosition,
        refCompany,
        refContact,
        refSignature,
        refDate: new Date().toLocaleDateString("en-GB"),
        completedAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (e) {
      console.error(e);
      alert("Failed to submit. Please try again.");
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div style={{ ...s.wrap, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
        <div style={{ color: "#6C3FC5", fontSize: 16 }}>Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ ...s.wrap, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
        <div style={{ ...s.box, maxWidth: 480, textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>⚠️</div>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, color: "#6C3FC5", marginBottom: 12 }}>Link not found</div>
          <div style={{ color: "#9b7fd4", fontSize: 14, lineHeight: 1.6 }}>{error}</div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={s.wrap}>
        <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
        <div style={s.successBox}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: "#1a7a3a", marginBottom: 10 }}>Reference Submitted</div>
          <div style={{ color: "#4a7a5a", fontSize: 14, lineHeight: 1.6 }}>
            Thank you for completing this reference for <strong>{request?.carerName}</strong>.
            Your response has been received by <strong>{request?.agencyName}</strong>.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={s.wrap}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
      <div style={s.box}>
        <div style={s.logo}>Q</div>
        <div style={s.title}>Professional Reference</div>
        <div style={s.sub}>
          You have been asked to provide a reference for <strong>{request?.carerName}</strong>
          {request?.agencyName ? ` on behalf of ${request.agencyName}` : ""}.
        </div>

        <div style={s.infoBox}>
          ℹ️ Please complete all sections honestly. Your response will be treated in confidence and used to assess the applicant's suitability for a care role.
        </div>

        {/* Personal Attributes */}
        <div style={s.section}>⭐ Personal Attributes</div>
        <p style={{ color: "#9b7fd4", fontSize: 13, marginBottom: 16 }}>Rate the applicant on each of the following attributes:</p>
        {ATTRIBUTES.map(attr => (
          <div key={attr} style={{ marginBottom: 18 }}>
            <label style={s.label}>{attr} *</label>
            <div style={s.ratingRow}>
              {RATINGS.map(r => (
                <button key={r} type="button" style={s.ratingBtn(ratings[attr] === r)} onClick={() => handleRating(attr, r)}>{r}</button>
              ))}
            </div>
          </div>
        ))}

        {/* Additional Information */}
        <div style={s.section}>📋 Additional Information</div>
        <div style={s.grid2}>
          <FieldInput label="How long have you known the applicant?" value={knownHowLong} onChange={setKnownHowLong} placeholder="e.g. 3 years" required />
          <FieldInput label="In what capacity?" value={knownCapacity} onChange={setKnownCapacity} placeholder="e.g. Direct Manager" required />
        </div>
        <FieldInput label="Number of sick days in last 2 years" value={sickDays} onChange={setSickDays} placeholder="e.g. 2" />
        <FieldSelect
          label="Would you re-employ this person? *"
          value={reemploy}
          onChange={setReemploy}
          options={["Yes", "No", "Yes with reservations"]}
        />
        {(reemploy === "No" || reemploy === "Yes with reservations") && (
          <div>
            <label style={s.label}>Please give reason</label>
            <textarea style={s.textarea} placeholder="Please explain..." value={reemployReason} onChange={e => setReemployReason(e.target.value)} />
          </div>
        )}
        <FieldSelect
          label="Are you aware of any criminal convictions? *"
          value={criminalConvictions}
          onChange={setCriminalConvictions}
          options={["No", "Yes"]}
        />
        {criminalConvictions === "Yes" && (
          <div>
            <label style={s.label}>Please provide details</label>
            <textarea style={s.textarea} placeholder="Please provide details..." value={criminalDetails} onChange={e => setCriminalDetails(e.target.value)} />
          </div>
        )}
        <div>
          <label style={s.label}>Additional Comments (optional)</label>
          <textarea style={s.textarea} placeholder="Any other comments about the applicant..." value={additionalComments} onChange={e => setAdditionalComments(e.target.value)} />
        </div>

        {/* Referee Details */}
        <div style={s.section}>✍️ Referee Details</div>
        <div style={s.grid2}>
          <FieldInput label="Your Full Name *" value={refName} onChange={setRefName} placeholder="Full name" required />
          <FieldInput label="Your Position / Job Title *" value={refPosition} onChange={setRefPosition} placeholder="e.g. Care Manager" required />
        </div>
        <div style={s.grid2}>
          <FieldInput label="Company / Organisation" value={refCompany} onChange={setRefCompany} placeholder="e.g. NHS Trust" />
          <FieldInput label="Contact Number / Email" value={refContact} onChange={setRefContact} placeholder="Phone or email" />
        </div>
        <div>
          <label style={s.label}>Signature (type your full name) *</label>
          <input
            type="text"
            style={{ ...s.input, fontStyle: "italic", fontSize: 18, fontFamily: "Georgia, serif" }}
            placeholder="Type your full name as signature"
            value={refSignature}
            onChange={e => setRefSignature(e.target.value)}
          />
        </div>

        <button
          style={{ ...s.btn, opacity: submitting ? 0.6 : 1 }}
          disabled={submitting}
          onClick={handleSubmit}
        >
          {submitting ? "Submitting..." : "Submit Reference →"}
        </button>
      </div>
    </div>
  );
}
