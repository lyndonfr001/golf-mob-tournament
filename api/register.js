import { json, clip, FEE, PACKAGES } from "./_lib.js";
import { dbReady, cmd, pipe } from "./_db.js";

// Saves one registration with its proof of payment. Status starts as "pending" until you confirm it in /admin.html.
async function handle(request) {
  if (!dbReady()) return json({ error: "not_configured" }, 503);
  let b = {};
  try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const pkg = PACKAGES[b.pkg] ? b.pkg : null;
  const name = clip(b.name, 80), email = clip(b.email, 120), phone = clip(b.phone, 30);
  if (!pkg || !name || !email || !phone) return json({ error: "missing_fields" }, 400);
  const proof = String(b.proof || "");
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(proof) || proof.length > 900000) return json({ error: "bad_proof" }, 400);

  const id = "GM27-" + Math.random().toString(36).slice(2, 7).toUpperCase();
  const reg = {
    id, createdAt: Date.now(), status: "pending",
    pkg, pkgName: PACKAGES[pkg].name, total: FEE * PACKAGES[pkg].players,
    name, email, phone,
    handicap: clip(b.handicap, 4), mates: clip(b.mates, 300), size: clip(b.size, 4),
    method: ["gcash", "maya", "bank"].includes(b.method) ? b.method : "gcash",
  };
  await pipe([
    ["SET", "gm:reg:" + id, JSON.stringify(reg)],
    ["SET", "gm:proof:" + id, proof],
    ["ZADD", "gm:regs", reg.createdAt, id],
  ]);
  return json({ ok: true, id, total: reg.total });
}

export async function POST(request) {
  try { return await handle(request); }
  catch (e) { console.error(e); return json({ error: "server" }, 500); }
}
