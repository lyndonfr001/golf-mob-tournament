// Shared helpers for the Golf Mob Tournament site.
// Env vars (Vercel → Project → Settings → Environment Variables):
//   ADMIN_PASSWORD – your password for /admin.html (required)
// Database: Vercel → Storage → Upstash for Redis, connected to this project.
import crypto from "node:crypto";

export function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

export function isAdmin(pass) {
  const real = process.env.ADMIN_PASSWORD || "";
  pass = String(pass || "");
  return !!real && pass.length === real.length && crypto.timingSafeEqual(Buffer.from(pass), Buffer.from(real));
}

export const clip = (v, n) => String(v == null ? "" : v).trim().slice(0, n);

export const FEE = 10000;
export const PACKAGES = { solo: { name: "1 player", players: 1 }, flight: { name: "Flight of 4", players: 4 } };

// Affiliate codes: letters, numbers and dashes, stored uppercase.
export const refCode = v => String(v || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
