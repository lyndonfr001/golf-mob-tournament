import { json, clip, FEE, PACKAGES, refCode } from "./_lib.js";
import { dbReady, cmd, pipe } from "./_db.js";

// Saves one registration. "pay" mode needs a proof of payment (status "pending" until confirmed in /admin.html);
// "prereg" mode saves the slot with no payment yet (status "prereg").
async function handle(request) {
  if (!dbReady()) return json({ error: "not_configured" }, 503);
  let b = {};
  try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const pkg = PACKAGES[b.pkg] ? b.pkg : null;
  const name = clip(b.name, 80), email = clip(b.email, 120), phone = clip(b.phone, 30);
  if (!pkg || !name || !email || !phone) return json({ error: "missing_fields" }, 400);
  const prereg = b.mode === "prereg";
  const proof = String(b.proof || "");
  if (!prereg && (!/^data:image\/(jpeg|png|webp);base64,/.test(proof) || proof.length > 900000)) return json({ error: "bad_proof" }, 400);

  const id = "GM27-" + Math.random().toString(36).slice(2, 7).toUpperCase();
  const reg = {
    id, createdAt: Date.now(), status: prereg ? "prereg" : "pending", hasProof: !prereg,
    pkg, pkgName: PACKAGES[pkg].name, total: FEE * PACKAGES[pkg].players,
    name, email, phone,
    handicap: clip(b.handicap, 4), txn: clip(b.txn, 40), mates: clip(b.mates, 300), size: clip(b.size, 4),
    method: ["gcash", "bdo", "gotyme"].includes(b.method) ? b.method : "gotyme",
  };
  // Affiliate referral: only kept if the code belongs to a real affiliate
  const code = refCode(b.ref);
  if (code) {
    const aff = await cmd("GET", "gm:aff:" + code);
    if (aff) { reg.ref = code; reg.refName = JSON.parse(aff).name; }
  }
  const ops = [["SET", "gm:reg:" + id, JSON.stringify(reg)], ["ZADD", "gm:regs", reg.createdAt, id]];
  if (!prereg) ops.push(["SET", "gm:proof:" + id, proof]);
  await pipe(ops);
  return json({ ok: true, id, total: reg.total });
}

export async function POST(request) {
  try { return await handle(request); }
  catch (e) { console.error(e); return json({ error: "server" }, 500); }
}
