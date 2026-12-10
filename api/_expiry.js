// Quikcare expiry logic — shared by the dashboard and the daily email job.
// This is a copy of src/expiry.js for the server (Vercel functions can't import from src/).
// If you change one, change the other.

// How many years after the issue date a DBS should be renewed when the carer
// is NOT on the DBS Update Service. DBS certificates don't legally expire;
// 3 years is a common agency policy — change it here if yours differs.
export const DBS_RENEW_YEARS = 3;

// Items are flagged once they are this many days (or fewer) away.
export const WINDOW_DAYS = 60;

// Email reminders are sent when an item first crosses each of these points.
export const EMAIL_THRESHOLDS = [60, 30, 7, 0];

const DAY = 24 * 60 * 60 * 1000;

// Accepts "2027-03-14", "14/03/2027", "14-03-2027", "14.03.2027", "2027-03" (month input).
export function parseDate(value) {
  if (!value || typeof value !== "string") return null;
  const v = value.trim();
  let y, m, d;
  let r = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (r) { y = +r[1]; m = +r[2]; d = +r[3]; }
  else if ((r = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) { d = +r[1]; m = +r[2]; y = +r[3]; }
  else if ((r = v.match(/^(\d{4})-(\d{1,2})$/))) { y = +r[1]; m = +r[2]; d = new Date(Date.UTC(y, m, 0)).getUTCDate(); } // end of month
  else return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null; // e.g. 31/02
  return dt;
}

export function toISO(date) {
  return date ? date.toISOString().slice(0, 10) : "";
}

function addYears(date, years) {
  const d = new Date(date.getTime());
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d;
}

function todayUTC(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function daysUntil(date, now = new Date()) {
  return Math.round((date.getTime() - todayUTC(now).getTime()) / DAY);
}

// Status buckets used for colours and filters
export function bucket(days) {
  if (days < 0) return "expired";
  if (days <= 30) return "soon";
  return "upcoming";
}

export function describe(days) {
  if (days < 0) return `Expired ${-days} day${days === -1 ? "" : "s"} ago`;
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  return `Due in ${days} days`;
}

// Pull the fields we need from either the flat (normalised) shape the dashboard
// uses or the raw Firestore shape (p3 / p7 / p8) the server sees.
function readFields(app) {
  const p3 = app.p3 || {}, p7 = app.p7 || {}, p8 = app.p8 || {};
  const o = (app.compliance && app.compliance.overrides) || {};
  const pick = (key, ...fallbacks) => (o[key] !== undefined && o[key] !== "" ? o[key] : fallbacks.find(v => v) || "");
  return {
    visaExpiry: pick("visaExpiry", app.visaExpiry, p7.visaExpiry),
    firstAidExpiry: pick("firstAidExpiry", app.firstAidExpiry, p3.firstAidExpiry),
    dbsDate: pick("dbsDate", app.dbsDate, p8.dbsDate),
    updateService: pick("updateService", app.updateService, p8.dbsUpdateService),
    firstName: app.firstName || (app.p1 && app.p1.firstName) || "",
    lastName: app.lastName || (app.p1 && app.p1.lastName) || "",
  };
}

// Returns every dated item for one application (expired, soon, upcoming or far away).
export function itemsForApplication(app, now = new Date()) {
  const f = readFields(app);
  const name = `${f.firstName} ${f.lastName}`.trim() || "Unnamed carer";
  const out = [];
  const push = (type, label, field, date, note) => {
    if (!date) return;
    out.push({ key: `${app.id}:${type}`, appId: app.id, carerName: name, type, label, field, date: toISO(date), days: daysUntil(date, now), note: note || "" });
  };

  push("visa", "Visa / right to work", "visaExpiry", parseDate(f.visaExpiry));
  push("firstAid", "First aid certificate", "firstAidExpiry", parseDate(f.firstAidExpiry));

  const onUpdateService = String(f.updateService).toLowerCase().startsWith("y");
  const dbsIssued = parseDate(f.dbsDate);
  if (dbsIssued && !onUpdateService) {
    push("dbs", "DBS renewal", "dbsDate", addYears(dbsIssued, DBS_RENEW_YEARS), `Issued ${toISO(dbsIssued)} · ${DBS_RENEW_YEARS}-year renewal, not on Update Service`);
  }
  return out;
}

// All items within the window (including expired), soonest first.
export function collectExpiries(applications, { now = new Date(), windowDays = WINDOW_DAYS } = {}) {
  return applications
    .flatMap(a => itemsForApplication(a, now))
    .filter(i => i.days <= windowDays)
    .sort((a, b) => a.days - b.days);
}

// Training matrix courses (stored in this browser by TrainingMatrix.js)
export function trainingItems(storageValue, { now = new Date(), windowDays = WINDOW_DAYS } = {}) {
  try {
    const data = typeof storageValue === "string" ? JSON.parse(storageValue) : storageValue;
    const out = [];
    (data && data.employees ? data.employees : []).forEach(emp => {
      (emp.courses || []).forEach(c => {
        const due = parseDate(c.nextDue);
        if (!due) return;
        const days = daysUntil(due, now);
        if (days > windowDays) return;
        out.push({ key: `training:${emp.id}:${c.id}`, appId: null, carerName: emp.name || "Staff member", type: "training", label: `Training: ${c.name}`, field: null, date: toISO(due), days, note: "From Training Matrix" });
      });
    });
    return out.sort((a, b) => a.days - b.days);
  } catch (e) {
    return [];
  }
}

// Which email threshold (if any) an item has reached: the smallest threshold >= days.
export function thresholdFor(days) {
  const hits = EMAIL_THRESHOLDS.filter(t => days <= t);
  return hits.length ? Math.min(...hits) : null;
}
