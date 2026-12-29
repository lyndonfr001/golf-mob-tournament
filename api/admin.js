import { json, isAdmin, clip, refCode, exportKey } from "./_lib.js";
import { dbReady, cmd, pipe } from "./_db.js";
import { sendConfirmation } from "./_mail.js";

// Admin actions, all need ADMIN_PASSWORD: list, proof, status, note, aff_list, aff_save, aff_delete
async function handle(request) {
  let b = {};
  try { b = await request.json(); } catch {}
  if (!isAdmin(b.password)) return json({ error: "wrong_password" }, 401);
  if (!dbReady()) return json({ error: "not_configured" }, 503);
  const action = String(b.action || "list");
  const id = clip(b.id, 20);

  if (action === "list") {
    const ids = await cmd("ZRANGE", "gm:regs", 0, 999, "REV");
    if (!ids || !ids.length) return json({ regs: [] });
    const rows = await pipe(ids.map(i => ["GET", "gm:reg:" + i]));
    return json({ regs: rows.filter(Boolean).map(r => JSON.parse(r)) });
  }
  if (action === "aff_list") {
    const codes = await cmd("SMEMBERS", "gm:affs") || [];
    if (!codes.length) return json({ affs: [] });
    const rows = await pipe(codes.map(c => ["GET", "gm:aff:" + c]));
    return json({ affs: rows.filter(Boolean).map(r => JSON.parse(r)) });
  }
  if (action === "aff_save") {
    const code = refCode(b.code), name = clip(b.name, 80);
    if (!code || !name) return json({ error: "missing_fields" }, 400);
    const prev = await cmd("GET", "gm:aff:" + code);
    if (prev && !b.edit) return json({ error: "code_taken" }, 409);
    const aff = { ...(prev ? JSON.parse(prev) : { createdAt: Date.now() }), code, name, contact: clip(b.contact, 120), rate: Math.max(0, Math.round(Number(b.rate) || 0)) };
    await pipe([["SET", "gm:aff:" + code, JSON.stringify(aff)], ["SADD", "gm:affs", code]]);
    return json({ aff });
  }
  if (action === "aff_delete") {
    const code = refCode(b.code);
    await pipe([["DEL", "gm:aff:" + code], ["SREM", "gm:affs", code]]);
    return json({ ok: true });
  }
  if (action === "export_link") return json({ key: exportKey() });
  if (action === "proof") return json({ proof: await cmd("GET", "gm:proof:" + id) });

  const raw = await cmd("GET", "gm:reg:" + id);
  if (!raw) return json({ error: "not_found" }, 404);
  const reg = JSON.parse(raw);
  if (action === "status") {
    if (!["prereg", "pending", "paid", "rejected"].includes(b.status)) return json({ error: "bad_status" }, 400);
    reg.status = b.status; reg.updatedAt = Date.now();
  }
  let mail = null;
  // Confirmation email: sent the first time a registration is marked paid, or on "resend"
  if ((action === "status" && b.status === "paid" && !reg.emailedAt) || action === "resend") {
    try { await sendConfirmation(reg); reg.emailedAt = Date.now(); reg.emailError = ""; mail = "sent"; }
    catch (e) { reg.emailError = String((e && e.message) || e).slice(0, 160); mail = "failed"; }
  }
  if (action === "status" || action === "resend") {
  } else if (action === "txn") {
    reg.txn = clip(b.txn, 40);
  } else if (action === "note") {
    reg.note = clip(b.note, 500);
  } else return json({ error: "bad_action" }, 400);
  await cmd("SET", "gm:reg:" + id, JSON.stringify(reg));
  return json({ reg, mail });
}

export async function POST(request) {
  try { return await handle(request); }
  catch (e) { console.error(e); return json({ error: "server: " + String((e && e.message) || e).slice(0, 200) }, 500); }
}
