// Daily expiry reminder emails for agencies.
// Runs every morning via the cron in vercel.json. For each agency it finds approved
// carers whose visa, first aid or DBS renewal — or any Training Matrix course — is within 60 days (or already expired)
// and sends ONE summary email. Each reminder is sent once per threshold
// (60, 30, 7 days and on/after the day) — tracked in `expiryAlertsSent` on the application
// (or on the agency document for training courses).
//
// Required env vars on Vercel: CRON_SECRET, RESEND_API_KEY, FIREBASE_PROJECT_ID,
// FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY.
// Manual test (no emails sent):  curl -H "Authorization: Bearer $CRON_SECRET" "https://quikcare.co.uk/api/expiry-alerts?dryRun=1"

import { Resend } from "resend";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { itemsForApplication, trainingItems, thresholdFor, describe, WINDOW_DAYS } from "./_expiry.js";

const FROM_EMAIL = "hello@quikcare.co.uk";

if (!getApps().length) {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.REACT_APP_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawKey = process.env.FIREBASE_PRIVATE_KEY;
  const privateKey = rawKey ? rawKey.replace(/\\n/g, "\n") : undefined;
  if (projectId && clientEmail && privateKey) {
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  }
}

const esc = (s) => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function fmt(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function emailHtml(agencyName, items) {
  const expired = items.filter(i => i.days < 0).length;
  const rows = items.map(i => {
    const tone = i.days < 0 ? ["#FDF0F0", "#A12C2C"] : i.days <= 30 ? ["#FFF6E5", "#8A5A00"] : ["#F4F2F8", "#4B4560"];
    return `<tr>
      <td style="padding:12px 10px;border-bottom:1px solid #E8E0F5;font-size:14px;color:#0E0820;font-weight:700;">${esc(i.carerName)}</td>
      <td style="padding:12px 10px;border-bottom:1px solid #E8E0F5;font-size:14px;color:#0E0820;">${esc(i.label)}</td>
      <td style="padding:12px 10px;border-bottom:1px solid #E8E0F5;font-size:14px;color:#0E0820;white-space:nowrap;">${fmt(i.date)}</td>
      <td style="padding:12px 10px;border-bottom:1px solid #E8E0F5;"><span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${tone[0]};color:${tone[1]};font-size:12px;font-weight:700;white-space:nowrap;">${esc(describe(i.days))}</span></td>
    </tr>`;
  }).join("");
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;background:#FAF8FF;padding:32px 16px;">
    <div style="background:#ffffff;border-radius:20px;padding:32px;border:1px solid #E8E0F5;">
      <div style="font-size:22px;font-weight:800;color:#0E0820;margin-bottom:24px;">
        <span style="display:inline-block;width:34px;height:34px;line-height:34px;text-align:center;border-radius:10px;background:#C6FF3D;color:#0E0820;margin-right:8px;">Q</span>Quikcare
      </div>
      <h1 style="font-size:24px;line-height:1.2;color:#0E0820;margin:0 0 8px;">${items.length} document${items.length === 1 ? "" : "s"} need${items.length === 1 ? "s" : ""} attention</h1>
      <p style="font-size:15px;color:#6B6385;line-height:1.6;margin:0 0 20px;">
        Hi ${esc(agencyName)}, ${expired > 0 ? `<strong style="color:#A12C2C;">${expired} ha${expired === 1 ? "s" : "ve"} already expired.</strong> ` : ""}Here's what's coming up for your approved carers in the next ${WINDOW_DAYS} days.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
        <thead><tr>
          ${["Carer", "What", "Date", "Status"].map(h => `<th style="text-align:left;padding:8px 10px;font-size:11px;color:#6B6385;text-transform:uppercase;letter-spacing:.08em;border-bottom:2px solid #E8E0F5;">${h}</th>`).join("")}
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="text-align:center;margin-bottom:20px;">
        <a href="https://quikcare.co.uk/agency/dashboard" style="display:inline-block;padding:14px 28px;background:#6C3FC5;border-radius:12px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">Review in your dashboard →</a>
      </div>
      <p style="font-size:12px;color:#6B6385;line-height:1.6;margin:0;border-top:1px solid #E8E0F5;padding-top:16px;">
        You'll get a reminder 60, 30 and 7 days before each date, and once on the day. Once a document is renewed, click "Mark renewed" in the Expiries tab (or update the date in your Training Matrix) and the reminders stop.
        You can turn these emails off in the Expiries tab.<br/>Quikcare Ltd · Company No. 17206901
      </p>
    </div>
  </div>`;
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(500).json({ error: "CRON_SECRET is not set on Vercel" });
  if (req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "Unauthorized" });
  if (!getApps().length) return res.status(500).json({ error: "Firebase credentials missing" });

  const dryRun = req.query && (req.query.dryRun === "1" || req.query.dryRun === "true");
  const db = getFirestore();
  const resend = dryRun ? null : new Resend(process.env.RESEND_API_KEY);
  const now = new Date();
  const summary = { dryRun, agencies: 0, emailsSent: 0, itemsNotified: 0, skipped: [], errors: [], preview: [] };

  const agencies = await db.collection("agencies").get();
  for (const agencyDoc of agencies.docs) {
    const agency = agencyDoc.data();
    const label = agency.agencyName || agency.slug || agencyDoc.id;
    if (agency.expiryEmails === false) { summary.skipped.push(`${label}: reminders turned off`); continue; }
    if (agency.status === "cancelled") { summary.skipped.push(`${label}: subscription cancelled`); continue; }
    if (!agency.email || !agency.slug) { summary.skipped.push(`${label}: no email or slug`); continue; }
    summary.agencies++;

    try {
      const apps = await db.collection("applications")
        .where("agencySlug", "==", agency.slug)
        .where("status", "==", "approved")
        .get();

      const toSend = [];   // items for the email
      const marks = [];    // [docRef, sentKey]
      apps.docs.forEach(appDoc => {
        const data = appDoc.data();
        const already = data.expiryAlertsSent || {};
        itemsForApplication({ id: appDoc.id, ...data }, now)
          .filter(i => i.days <= WINDOW_DAYS)
          .forEach(i => {
            const t = thresholdFor(i.days);
            if (t === null) return;
            const sentKey = `${i.type}_${i.date.replace(/-/g, "")}_${t}`;
            if (already[sentKey]) return;
            toSend.push(i);
            marks.push([appDoc.ref, sentKey]);
          });
      });

      // Training Matrix courses (saved on the agency document)
      const agencySent = agency.expiryAlertsSent || {};
      const agencyMarks = [];
      trainingItems(agency.trainingMatrix || {}, { now }).forEach(i => {
        const t = thresholdFor(i.days);
        if (t === null) return;
        const sentKey = `${i.key.replace(/[^a-zA-Z0-9]/g, "_")}_${i.date.replace(/-/g, "")}_${t}`;
        if (agencySent[sentKey]) return;
        toSend.push(i);
        agencyMarks.push(sentKey);
      });

      if (toSend.length === 0) continue;
      toSend.sort((a, b) => a.days - b.days);

      if (dryRun) {
        summary.preview.push({ agency: label, to: agency.email, items: toSend.map(i => `${i.carerName} — ${i.label} — ${i.date} (${describe(i.days)})`) });
        continue;
      }

      const { error } = await resend.emails.send({
        from: `Quikcare <${FROM_EMAIL}>`,
        to: agency.email,
        subject: `⏰ ${toSend.length} carer document${toSend.length === 1 ? "" : "s"} need${toSend.length === 1 ? "s" : ""} attention`,
        html: emailHtml(label, toSend),
      });
      if (error) throw new Error(error.message || JSON.stringify(error));

      // Record what we sent so we don't repeat it tomorrow
      const batch = db.batch();
      const stamp = new Date().toISOString();
      marks.forEach(([ref, key]) => batch.set(ref, { expiryAlertsSent: { [key]: stamp } }, { merge: true }));
      if (agencyMarks.length) {
        batch.set(agencyDoc.ref, { expiryAlertsSent: Object.fromEntries(agencyMarks.map(k => [k, stamp])) }, { merge: true });
      }
      await batch.commit();

      summary.emailsSent++;
      summary.itemsNotified += toSend.length;
    } catch (e) {
      console.error(`Expiry alerts failed for ${label}:`, e);
      summary.errors.push(`${label}: ${e.message}`);
    }
  }

  return res.status(200).json(summary);
}
