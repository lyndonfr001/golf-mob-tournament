import { json, isAdmin, clip } from "./_lib.js";
import { dbReady, cmd, pipe } from "./_db.js";

// Admin actions, all need ADMIN_PASSWORD: list, proof, status, note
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
  if (action === "proof") return json({ proof: await cmd("GET", "gm:proof:" + id) });

  const raw = await cmd("GET", "gm:reg:" + id);
  if (!raw) return json({ error: "not_found" }, 404);
  const reg = JSON.parse(raw);
  if (action === "status") {
    if (!["prereg", "pending", "paid", "rejected"].includes(b.status)) return json({ error: "bad_status" }, 400);
    reg.status = b.status; reg.updatedAt = Date.now();
  } else if (action === "note") {
    reg.note = clip(b.note, 500);
  } else return json({ error: "bad_action" }, 400);
  await cmd("SET", "gm:reg:" + id, JSON.stringify(reg));
  return json({ reg });
}

export async function POST(request) {
  try { return await handle(request); }
  catch (e) { console.error(e); return json({ error: "server: " + String((e && e.message) || e).slice(0, 200) }, 500); }
}
