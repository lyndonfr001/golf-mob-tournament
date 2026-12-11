// Tiny Upstash Redis client over its REST API (no packages needed).
// Connect a Redis database to this project in Vercel → Storage (Upstash for Redis).
// It adds KV_REST_API_URL + KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
const URL_ = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

export const dbReady = () => !!(URL_() && TOKEN());

async function call(path, body) {
  const r = await fetch(URL_().replace(/\/$/, "") + path, {
    method: "POST",
    headers: { authorization: "Bearer " + TOKEN(), "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error("db_" + r.status);
  return r.json();
}

export async function cmd(...args) {
  const d = await call("", args);
  if (d.error) throw new Error(d.error);
  return d.result;
}

export async function pipe(cmds) {
  const d = await call("/pipeline", cmds);
  return d.map(x => { if (x.error) throw new Error(x.error); return x.result; });
}
