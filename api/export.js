import { exportKeyOk } from "./_lib.js";
import { dbReady, cmd, pipe } from "./_db.js";

// Live spreadsheet feed (CSV) of all registrations, for Google Sheets =IMPORTDATA(...) or Excel "From Web".
// GET /api/export?key=<key shown in /admin.html>
const STATUS = { prereg: "Pre-registered (not paid)", pending: "Paid - to check", paid: "Paid - confirmed", rejected: "Rejected" };
const METHOD = { gcash: "GCash", bdo: "BDO", gotyme: "GoTyme / InstaPay" };
const q = v => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
// Keep digit-only values (mobile, transaction no.) as text so sheets keep leading zeros and long numbers.
const txt = v => { v = String(v ?? ""); return /^\+?\d[\d ]{5,}$/.test(v) ? "\u200B" + v : v; };
const ph = t => t ? new Date(t).toLocaleString("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";

export async function GET(request) {
  try {
    const url = new URL(request.url), key = url.searchParams.get("key");
    if (!exportKeyOk(key)) return new Response("Wrong or missing key", { status: 401 });
    if (!dbReady()) return new Response("Database not connected", { status: 503 });
    const ids = (await cmd("ZRANGE", "gm:regs", 0, -1)) || [];
    const rows = ids.length ? (await pipe(ids.map(i => ["GET", "gm:reg:" + i]))).filter(Boolean).map(r => JSON.parse(r)) : [];
    const head = ["Ref no.", "Registered (PH time)", "Status", "Name", "Entry", "Players", "Flight mates", "Amount (PHP)", "Payment method", "Transaction / ref no.", "Proof of payment", "Email", "Mobile", "Handicap", "Shirt", "Referred by", "Affiliate code", "Confirmation email"];
    const lines = [head.map(q).join(",")];
    for (const r of rows) {
      const proof = r.status !== "prereg" && r.hasProof !== false ? `${url.origin}/api/proof?id=${encodeURIComponent(r.id)}&key=${encodeURIComponent(key)}` : "";
      lines.push([r.id, ph(r.createdAt), STATUS[r.status] || r.status, r.name, r.pkgName, r.pkg === "flight" ? 4 : 1, r.mates, r.total,
        METHOD[r.method] || r.method || "", txt(r.txn), proof, r.email, txt(r.phone), r.handicap, r.size, r.refName || "", r.ref || "",
        r.emailedAt ? "Sent " + ph(r.emailedAt) : (r.emailError ? "Failed" : "")].map(q).join(","));
    }
    return new Response("\ufeff" + lines.join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "cache-control": "no-store", "content-disposition": 'inline; filename="golf-mob-registrations.csv"' } });
  } catch (e) { console.error(e); return new Response("Server error", { status: 500 }); }
}
