import { json, refCode } from "./_lib.js";
import { dbReady, cmd } from "./_db.js";

// GET /api/ref?code=ABC -> { name } for the "Invited by" line on the site.
export async function GET(request) {
  try {
    if (!dbReady()) return json({ error: "not_configured" }, 503);
    const code = refCode(new URL(request.url).searchParams.get("code"));
    const raw = code && await cmd("GET", "gm:aff:" + code);
    if (!raw) return json({ error: "not_found" }, 404);
    return json({ code, name: JSON.parse(raw).name });
  } catch (e) { console.error(e); return json({ error: "server" }, 500); }
}
