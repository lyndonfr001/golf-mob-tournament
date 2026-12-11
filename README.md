# The Golf Mob Tournament 2027

Tournament website for The Golf Mob — February 24, 2027, Pradera Verde Golf Course, Lubao, Pampanga.
Powered by Seoul of Manila & Dragons Project.

- `public/index.html` — the website (hero, prizes, schedule, updates, sponsors, registration)
- `public/admin.html` — your registrations dashboard (password protected)
- `api/register.js` — saves each registration + proof of payment
- `api/admin.js` — list registrations, view proof, mark paid / rejected

## Setup on Vercel (one time)

1. Vercel → Add New → Project → import this GitHub repo → Deploy. No build settings needed.
2. Vercel → Storage → Create → **Upstash for Redis** → connect it to this project.
3. Vercel → Project → Settings → Environment Variables → add `ADMIN_PASSWORD` (your own password).
4. Redeploy once so the settings take effect.

Then open `/admin.html` on your site and log in with your password.

## Updating content

- Updates feed: the `UP` list near the bottom of `public/index.html`
- Sponsors: the `SP` list in `public/index.html`
- Payment accounts: the `PI` list in `public/index.html`
- Fee: `FEE` in `api/_lib.js` and the prices in the Register section of `public/index.html`
