import { useState, useEffect, useRef, useCallback } from "react";
import { db, auth } from "./firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { QK, QkGlobal, Logo } from "./qkTheme";

// Training records are saved on the agency's own document: agencies/{uid}.trainingMatrix
// (they used to live only in this browser's localStorage — those are imported automatically).

const TEMPLATE_COURSES = [
  ['Communication, Handling Information and Confidentiality', 24],
  ['Personal Development', 24],
  ['Duty of Care', 24],
  ['Equality and Diversity', 24],
  ['Work in a Person Centred Way', 24],
  ['Privacy and Dignity', 24],
  ['Role of the Care Worker & Org. Policies & Procedures', 24],
  ['Safe Handling of Medicines Awareness', 24],
  ['Mental Health Awareness, Dementia and Learning Disability', 24],
  ['Safeguarding Adults', 24],
  ['Safeguarding Children', 24],
  ['Personal Care and Continence Awareness', 24],
  ['Pressure Sore Awareness', 24],
  ['Promoting Independence and Reflective Practice', 24],
  ['Health and Safety', 24],
  ['Infection Prevention and Control', 24],
  ['Food Hygiene', 24],
  ['Basic Life Support', 12],
  ['Moving and Handling of People', 12],
];

function uid() { return Math.random().toString(36).slice(2, 9); }

function addMonths(iso, months) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  if (dt.getUTCDate() !== d) dt.setUTCDate(0); // e.g. 31 Jan + 1 month → 28/29 Feb
  return dt.toISOString().slice(0, 10);
}

function computeStatus(course) {
  if (!course.nextDue) return 'none';
  const due = new Date(course.nextDue);
  const diff = (due - new Date()) / (1000 * 60 * 60 * 24);
  if (diff < 0) return 'expired';
  if (diff <= 60) return 'expiring';
  return 'valid';
}

const STATUS_LABEL = { valid: 'Valid', expiring: 'Due soon', expired: 'Overdue', none: 'No record' };
const STATUS_COLOR = {
  valid:    { bg: '#EAF7EF', text: '#17663A', border: '#CDEBD8', dot: '#3DB86B' },
  expiring: { bg: '#FFF6E5', text: '#8A5A00', border: '#F5DDAA', dot: '#F59E0B' },
  expired:  { bg: '#FDF0F0', text: '#A12C2C', border: '#F3D3D3', dot: '#E5484D' },
  none:     { bg: '#F4F2F8', text: '#6B6385', border: '#E4E0EC', dot: '#A39DB5' },
};

const s = {
  wrap:    { minHeight: '100vh', background: QK.paper, color: QK.ink, fontFamily: QK.body, fontSize: 14 },
  header:  { background: QK.ink, padding: '14px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', position: 'sticky', top: 0, zIndex: 50 },
  btn:     { fontSize: 13, fontWeight: 800, background: '#fff', color: QK.ink, border: `2px solid ${QK.line}`, borderRadius: 12, padding: '9px 14px', cursor: 'pointer' },
  btnDark: { fontSize: 13, fontWeight: 800, background: QK.ink, color: '#fff', border: 'none', borderRadius: 12, padding: '10px 16px', cursor: 'pointer' },
  btnHeader: { fontSize: 13, fontWeight: 800, background: 'transparent', color: '#fff', border: '2px solid rgba(255,255,255,.3)', borderRadius: 12, padding: '7px 14px', cursor: 'pointer' },
  layout:  { display: 'flex', gap: 20, padding: '28px 24px 60px', alignItems: 'flex-start', maxWidth: 1400, margin: '0 auto', flexWrap: 'wrap' },
  sidebar: { width: 270, flex: '1 1 240px', maxWidth: 320, background: '#fff', border: `2px solid ${QK.line}`, borderRadius: 20, overflow: 'hidden' },
  sideHead:{ padding: '14px 16px', borderBottom: `2px solid ${QK.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800 },
  main:    { flex: '999 1 600px', minWidth: 0 },
  card:    { background: '#fff', border: `2px solid ${QK.line}`, borderRadius: 20, overflow: 'hidden' },
  th:      { position: 'sticky', top: 0, background: '#FBFAFD', borderBottom: `2px solid ${QK.line}`, padding: '12px 12px', textAlign: 'left', fontSize: 11, color: QK.muted, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 800, whiteSpace: 'nowrap', zIndex: 2 },
  td:      { borderBottom: `1px solid ${QK.line}`, padding: '10px 12px', verticalAlign: 'middle' },
  input:   { background: '#fff', border: `2px solid ${QK.line}`, borderRadius: 10, padding: '8px 10px', color: QK.ink, fontSize: 13, width: '100%', minWidth: 130, outline: 'none', boxSizing: 'border-box' },
};

function StatusChip({ status }) {
  const c = STATUS_COLOR[status];
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800, border: `1px solid ${c.border}`, background: c.bg, color: c.text, whiteSpace: 'nowrap' }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: c.dot }} />{STATUS_LABEL[status]}
    </span>
  );
}

const esc = (v) => String(v || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ukDate = (iso) => {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : esc(iso);
};

// Opens a print-ready page (A4 landscape) — the browser's "Save as PDF" turns it into a PDF.
function printTrainingPDF(staff, agencyName) {
  const PDF_COLORS = { valid: ['#EAF7EF', '#17663A'], expiring: ['#FFF6E5', '#8A5A00'], expired: ['#FDF0F0', '#A12C2C'], none: ['#F4F2F8', '#6B6385'] };
  const generated = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const pages = staff.map(emp => {
    const counts = { valid: 0, expiring: 0, expired: 0, none: 0 };
    emp.courses.forEach(c => { counts[computeStatus(c)]++; });
    const rows = emp.courses.map(c => {
      const st = computeStatus(c);
      const [bg, fg] = PDF_COLORS[st];
      return `<tr>
        <td class="course">${esc(c.name)}<div class="sub">Renews every ${esc(c.validityMonths)} months</div></td>
        <td>${ukDate(c.trainingDate)}</td>
        <td>${ukDate(c.nextDue)}</td>
        <td>${ukDate(c.competencyDate)}</td>
        <td><span class="pill" style="background:${bg};color:${fg}">${STATUS_LABEL[st]}</span></td>
        <td class="sig">${esc(c.employeeSignature) || '&nbsp;'}</td>
        <td class="sig">${esc(c.managerSignature) || '&nbsp;'}</td>
      </tr>`;
    }).join('');
    return `<section class="page">
      <header>
        <div>
          <div class="brand">${esc(agencyName)}</div>
          <h1>Training record — ${esc(emp.name)}</h1>
          <div class="meta">${emp.role ? esc(emp.role) + ' · ' : ''}${emp.courses.length} courses · Generated ${generated}</div>
        </div>
        <div class="summary">
          <div><b>${counts.valid}</b>Valid</div>
          <div><b>${counts.expiring}</b>Due soon</div>
          <div><b>${counts.expired}</b>Overdue</div>
          <div><b>${counts.none}</b>No record</div>
        </div>
      </header>
      ${emp.courses.length ? `<table>
        <thead><tr><th>Course</th><th>Date of training</th><th>Next due</th><th>Competency achieved</th><th>Status</th><th>Employee signature</th><th>Manager signature</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>` : '<p class="empty">No courses recorded.</p>'}
      <footer>
        <div class="line">Reviewed by (manager): ______________________________</div>
        <div class="line">Date: ____________________</div>
        <div class="by">Produced with Quikcare · quikcare.co.uk</div>
      </footer>
    </section>`;
  }).join('');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Training matrix — ${esc(agencyName)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0E0820; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page { page-break-after: always; }
    .page:last-child { page-break-after: auto; }
    header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border-bottom: 3px solid #0E0820; padding-bottom: 10px; margin-bottom: 12px; }
    .brand { font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #6C3FC5; }
    h1 { font-size: 22px; margin: 4px 0 2px; }
    .meta { font-size: 11px; color: #6B6385; }
    .summary { display: flex; gap: 8px; }
    .summary div { border: 1px solid #E8E0F5; border-radius: 8px; padding: 6px 10px; font-size: 10px; color: #6B6385; text-align: center; min-width: 64px; }
    .summary b { display: block; font-size: 18px; color: #0E0820; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th { text-align: left; background: #F4F2F8; color: #6B6385; font-size: 9px; text-transform: uppercase; letter-spacing: .06em; padding: 6px; border-bottom: 2px solid #E8E0F5; }
    td { padding: 6px; border-bottom: 1px solid #E8E0F5; vertical-align: top; }
    tr { page-break-inside: avoid; }
    td.course { font-weight: 700; width: 28%; }
    .sub { font-weight: 400; font-size: 9px; color: #6B6385; margin-top: 2px; }
    td.sig { font-style: italic; width: 13%; }
    .pill { display: inline-block; padding: 2px 8px; border-radius: 99px; font-weight: 700; font-size: 9.5px; white-space: nowrap; }
    .empty { color: #6B6385; }
    footer { display: flex; gap: 40px; align-items: flex-end; margin-top: 18px; font-size: 11px; }
    footer .by { margin-left: auto; color: #A39DB5; font-size: 9px; }
  </style></head><body>${pages}</body></html>`;

  const win = window.open('', '_blank');
  if (!win) { alert('Please allow pop-ups for quikcare.co.uk to download the PDF.'); return; }
  win.document.write(html);
  win.document.close();
  setTimeout(() => { win.focus(); win.print(); }, 500);
}

export default function TrainingMatrix({ agency, onBack }) {
  const [employees, setEmployees] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
  const [notice, setNotice] = useState('');
  const timer = useRef(null);
  const pending = useRef(null);

  const agencyUid = agency?.uid || auth?.currentUser?.uid;
  const storageKey = `training-matrix-${agency?.slug || 'default'}`;

  const writeNow = useCallback(async (emps) => {
    if (!agencyUid) return;
    setSaveState('saving');
    try {
      await updateDoc(doc(db, 'agencies', agencyUid), { trainingMatrix: { employees: emps, updatedAt: new Date().toISOString() } });
      pending.current = null;
      setSaveState('saved');
    } catch (e) {
      console.error('Training matrix save failed:', e);
      setSaveState('error');
    }
  }, [agencyUid]);

  // Load from the database; import from this browser the first time if the database is empty
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let local = null;
      try { const raw = localStorage.getItem(storageKey); if (raw) local = JSON.parse(raw); } catch (e) {}
      try {
        const snap = agencyUid ? await getDoc(doc(db, 'agencies', agencyUid)) : null;
        const remote = snap && snap.exists() ? snap.data().trainingMatrix : undefined;
        if (cancelled) return;
        if (remote && Array.isArray(remote.employees)) {
          setEmployees(remote.employees);
          setActiveId(remote.employees[0]?.id || null);
        } else if (local && Array.isArray(local.employees) && local.employees.length) {
          setEmployees(local.employees);
          setActiveId(local.activeId || local.employees[0]?.id || null);
          setNotice(`Imported ${local.employees.length} staff record${local.employees.length === 1 ? '' : 's'} from this browser. They're now saved to your account.`);
          await writeNow(local.employees);
        }
      } catch (e) {
        console.error('Training matrix load failed:', e);
        if (!cancelled && local && Array.isArray(local.employees)) {
          setEmployees(local.employees); setActiveId(local.activeId || null);
          setNotice('Could not reach your account — showing the copy saved in this browser.');
        }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [agencyUid, storageKey, writeNow]);

  // Save any unsaved change if the page is closed or the user navigates away
  useEffect(() => {
    const flush = () => { if (pending.current) { clearTimeout(timer.current); writeNow(pending.current); } };
    window.addEventListener('beforeunload', flush);
    return () => { window.removeEventListener('beforeunload', flush); flush(); };
  }, [writeNow]);

  // Every change: update screen, keep a browser backup, save to the database shortly after typing stops
  const save = (emps, aid) => {
    setEmployees(emps);
    setActiveId(aid);
    try { localStorage.setItem(storageKey, JSON.stringify({ employees: emps, activeId: aid })); } catch (e) {}
    pending.current = emps;
    setSaveState('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => writeNow(emps), 700);
  };

  const addEmployee = () => {
    const name = prompt('Staff member name:');
    if (!name?.trim()) return;
    const role = prompt('Job role (e.g. Care Worker):') || '';
    const id = uid();
    const courses = TEMPLATE_COURSES.map(([cname, validityMonths]) => ({ id: uid(), name: cname, validityMonths, trainingDate: '', nextDue: '', competencyDate: '', employeeSignature: '', managerSignature: '' }));
    save([...employees, { id, name: name.trim(), role, courses }], id);
  };

  const removeEmployee = (id) => {
    if (!window.confirm('Remove this staff member and all their training records?')) return;
    const updated = employees.filter(e => e.id !== id);
    save(updated, updated.length ? updated[0].id : null);
  };

  const addCourse = () => {
    if (!employees.find(e => e.id === activeId)) { alert('Select a staff member first.'); return; }
    const name = prompt('Course name:');
    if (!name?.trim()) return;
    const months = parseInt(prompt('Renewal period (months):', '24'), 10) || 24;
    const course = { id: uid(), name: name.trim(), validityMonths: months, trainingDate: '', nextDue: '', competencyDate: '', employeeSignature: '', managerSignature: '' };
    save(employees.map(e => e.id === activeId ? { ...e, courses: [...e.courses, course] } : e), activeId);
  };

  const removeCourse = (courseId) => {
    if (!window.confirm('Remove this course from the matrix?')) return;
    save(employees.map(e => e.id === activeId ? { ...e, courses: e.courses.filter(c => c.id !== courseId) } : e), activeId);
  };

  const updateField = (courseId, field, value) => {
    const updated = employees.map(e => e.id === activeId ? {
      ...e, courses: e.courses.map(c => {
        if (c.id !== courseId) return c;
        const next = { ...c, [field]: value };
        // Filling in the training date works out the next due date automatically (still editable)
        if (field === 'trainingDate' && value && c.validityMonths) next.nextDue = addMonths(value, c.validityMonths);
        return next;
      })
    } : e);
    save(updated, activeId);
  };

  const exportCSV = () => {
    const emp = employees.find(e => e.id === activeId);
    if (!emp) return;
    const rows = [['Course', 'Training Date', 'Next Due', 'Competency Date', 'Status', 'Employee Sig', 'Manager Sig']];
    emp.courses.forEach(c => rows.push([c.name, c.trainingDate, c.nextDue, c.competencyDate, STATUS_LABEL[computeStatus(c)], c.employeeSignature, c.managerSignature]));
    const csv = rows.map(r => r.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `${emp.name.replace(/ /g, '_')}_training_matrix.csv`;
    a.click();
  };

  const summary = (emp) => ({
    expired: emp.courses.filter(c => computeStatus(c) === 'expired').length,
    expiring: emp.courses.filter(c => computeStatus(c) === 'expiring').length,
    valid: emp.courses.filter(c => computeStatus(c) === 'valid').length,
  });

  const activeEmp = employees.find(e => e.id === activeId);
  const saveLabel = { idle: '', saving: 'Saving…', saved: '✓ All changes saved', error: "⚠️ Couldn't save — click Save to try again" }[saveState];

  return (
    <div className="qkx" style={s.wrap}>
      <QkGlobal />
      <div style={s.header}>
        <Logo dark size={34} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          {saveLabel && saveState !== 'saving' && (
            <span key={saveState} className="qk-pop" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, padding: '7px 12px', borderRadius: 12,
              background: saveState === 'error' ? '#FDF0F0' : saveState === 'saved' ? 'rgba(61,184,107,.15)' : 'rgba(255,255,255,.08)',
              color: saveState === 'error' ? '#A12C2C' : saveState === 'saved' ? '#7FE0A4' : 'rgba(255,255,255,.75)' }}>
              {saveState === 'saving' && <span className="qk-spin" style={{ width: 12, height: 12, borderWidth: 2 }} />}{saveLabel}
            </span>
          )}
          <button
            onClick={() => { clearTimeout(timer.current); writeNow(employees); }}
            disabled={saveState === 'saving' || loading}
            style={{ fontSize: 14, fontWeight: 800, background: QK.lime, color: QK.ink, border: 'none', borderRadius: 12, padding: '9px 20px', cursor: 'pointer', opacity: saveState === 'saving' ? 0.7 : 1 }}>
            {saveState === 'saving' ? 'Saving…' : '💾 Save'}
          </button>
          <button style={s.btnHeader} onClick={onBack}>← Back to dashboard</button>
        </div>
      </div>

      <div style={{ background: QK.ink, color: '#fff', padding: '22px 28px 30px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 className="qk-h qk-in" style={{ fontSize: 'clamp(30px,4.5vw,48px)', lineHeight: 1, margin: '0 0 6px' }}>Training matrix</h1>
            <div style={{ color: 'rgba(255,255,255,.6)', fontSize: 15 }}>Staff training & induction tracker · {agency?.agencyName}</div>
          </div>
        </div>
      </div>

      {notice && (
        <div className="qk-in" style={{ maxWidth: 1352, margin: '20px auto 0', padding: '0 24px' }}>
          <div style={{ background: '#EAF7EF', border: '1px solid #CDEBD8', color: '#17663A', borderRadius: 14, padding: '12px 16px', fontWeight: 700, fontSize: 14, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span>✓ {notice}</span>
            <button onClick={() => setNotice('')} style={{ background: 'none', border: 'none', color: '#17663A', cursor: 'pointer', fontWeight: 800 }}>✕</button>
          </div>
        </div>
      )}
      {saveState === 'error' && (
        <div style={{ maxWidth: 1352, margin: '20px auto 0', padding: '0 24px' }}>
          <div style={{ background: '#FDF0F0', border: '1px solid #F3D3D3', color: '#A12C2C', borderRadius: 14, padding: '12px 16px', fontWeight: 700, fontSize: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span>Your latest changes haven't been saved to your account yet. A copy is kept in this browser.</span>
            <button onClick={() => writeNow(employees)} style={{ ...s.btn, borderColor: '#F3D3D3' }}>Try again</button>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 80, color: QK.muted, fontWeight: 700 }}><span className="qk-spin" style={{ color: QK.purple, marginRight: 10 }} />Loading training records…</div>
      ) : (
      <div style={s.layout}>
        {/* Staff list */}
        <div style={s.sidebar}>
          <div style={s.sideHead}>
            <span>Staff ({employees.length})</span>
            <button style={{ ...s.btnDark, padding: '7px 12px' }} onClick={addEmployee}>+ Add</button>
          </div>
          {employees.length > 0 && (
            <div style={{ padding: '10px 10px 0' }}>
              <button style={{ ...s.btn, width: '100%' }} onClick={() => printTrainingPDF(employees, agency?.agencyName || '')}>⬇ PDF — all staff</button>
            </div>
          )}
          {employees.length === 0 ? (
            <div style={{ padding: '24px 16px', color: QK.muted, fontSize: 14 }}>No staff yet. Click "+ Add" to start a training record.</div>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 8, maxHeight: '65vh', overflowY: 'auto' }}>
              {employees.map(emp => {
                const sm = summary(emp);
                const on = emp.id === activeId;
                return (
                  <li key={emp.id} onClick={() => setActiveId(emp.id)}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 12, cursor: 'pointer', marginBottom: 4, background: on ? QK.ink : 'transparent', color: on ? '#fff' : QK.ink, transition: 'background .15s' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{emp.name}</div>
                      {emp.role && <div style={{ fontSize: 12, opacity: .65 }}>{emp.role}</div>}
                      <div style={{ display: 'flex', gap: 6, marginTop: 5, flexWrap: 'wrap' }}>
                        {sm.expired > 0 && <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 99, background: '#FDF0F0', color: '#A12C2C' }}>{sm.expired} overdue</span>}
                        {sm.expiring > 0 && <span style={{ fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 99, background: '#FFF6E5', color: '#8A5A00' }}>{sm.expiring} due soon</span>}
                        <span style={{ fontSize: 11, fontWeight: 700, opacity: .65 }}>{sm.valid} valid</span>
                      </div>
                    </div>
                    <button onClick={e => { e.stopPropagation(); removeEmployee(emp.id); }} title="Remove"
                      style={{ background: 'none', border: 'none', color: 'inherit', opacity: .5, cursor: 'pointer', fontSize: 14, padding: '0 4px' }}>✕</button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Matrix */}
        <div style={s.main}>
          {!activeEmp ? (
            <div style={{ ...s.card, textAlign: 'center', padding: '60px 20px', color: QK.muted }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>🎓</div>
              <div className="qk-h" style={{ fontSize: 22, color: QK.ink, marginBottom: 6 }}>Select or add a staff member</div>
              Each person gets the full Care Certificate course list to fill in.
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div className="qk-h" style={{ fontSize: 28, lineHeight: 1.1 }}>{activeEmp.name}</div>
                  <div style={{ color: QK.muted, fontSize: 13, marginTop: 2 }}>{activeEmp.role ? `${activeEmp.role} · ` : ''}{activeEmp.courses.length} course{activeEmp.courses.length === 1 ? '' : 's'}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button style={s.btn} onClick={addCourse}>+ Course</button>
                  <button style={s.btn} onClick={exportCSV}>⬇ Export CSV</button>
                  <button style={s.btnDark} onClick={() => printTrainingPDF([activeEmp], agency?.agencyName || '')}>⬇ PDF</button>
                </div>
              </div>

              {activeEmp.courses.length === 0 ? (
                <div style={{ ...s.card, textAlign: 'center', padding: '50px 20px', color: QK.muted }}>No courses yet. Click "+ Course" to add one.</div>
              ) : (
                <div style={{ ...s.card, overflowX: 'auto', maxHeight: '68vh', overflowY: 'auto' }}>
                  <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                    <thead>
                      <tr>
                        {['Course', 'Date of training', 'Next due', 'Competency achieved', 'Status', 'Employee signature', 'Manager signature'].map(h => (
                          <th key={h} style={h === 'Course' ? { ...s.th, left: 0, zIndex: 3, minWidth: 240 } : s.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeEmp.courses.map(course => {
                        const status = computeStatus(course);
                        return (
                          <tr key={course.id}>
                            <td style={{ ...s.td, position: 'sticky', left: 0, background: '#fff', zIndex: 1, minWidth: 240 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.35 }}>{course.name}</div>
                                  <div style={{ fontSize: 11, color: QK.muted, marginTop: 2 }}>Renews every {course.validityMonths} months</div>
                                </div>
                                <button onClick={() => removeCourse(course.id)} title="Remove course" style={{ background: 'none', border: 'none', color: QK.muted, cursor: 'pointer', fontSize: 13, alignSelf: 'flex-start' }}>✕</button>
                              </div>
                            </td>
                            <td style={s.td}><input type="date" style={s.input} value={course.trainingDate || ''} onChange={e => updateField(course.id, 'trainingDate', e.target.value)} /></td>
                            <td style={s.td}><input type="date" style={s.input} value={course.nextDue || ''} onChange={e => updateField(course.id, 'nextDue', e.target.value)} /></td>
                            <td style={s.td}><input type="date" style={s.input} value={course.competencyDate || ''} onChange={e => updateField(course.id, 'competencyDate', e.target.value)} /></td>
                            <td style={s.td}><StatusChip status={status} /></td>
                            <td style={s.td}><input type="text" style={s.input} placeholder="Type to sign" value={course.employeeSignature || ''} onChange={e => updateField(course.id, 'employeeSignature', e.target.value)} /></td>
                            <td style={s.td}><input type="text" style={s.input} placeholder="Type to sign" value={course.managerSignature || ''} onChange={e => updateField(course.id, 'managerSignature', e.target.value)} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <div style={{ fontSize: 12, color: QK.muted, marginTop: 12 }}>Changes save automatically as you type — or click 💾 Save at the top. Tip: enter the training date and the next due date fills itself in. Overdue and due-soon courses also appear in your Expiries tab and reminder emails.</div>
            </>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
