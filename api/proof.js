import { exportKeyOk } from "./_lib.js";
import { dbReady, cmd } from "./_db.js";

// Opens one registration's proof of payment image. GET /api/proof?id=GM27-XXXXX&key=<export key>
export async function GET(request) {
  try {
    const url = new URL(request.url);
    if (!exportKeyOk(url.searchParams.get("key"))) return new Response("Wrong or missing key", { status: 401 });
    if (!dbReady()) return new Response("Database not connected", { status: 503 });
    const id = String(url.searchParams.get("id") || "").replace(/[^A-Z0-9-]/gi, "").slice(0, 20);
    const data = id && await cmd("GET", "gm:proof:" + id);
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(data || "");
    if (!m) return new Response("No proof of payment for " + id, { status: 404 });
    return new Response(Buffer.from(m[2], "base64"), { headers: { "content-type": m[1], "cache-control": "private, no-store" } });
  } catch (e) { console.error(e); return new Response("Server error", { status: 500 }); }
}
