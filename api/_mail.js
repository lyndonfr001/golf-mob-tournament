// Confirmation emails, sent through Gmail.
// Env vars: GMAIL_USER (the Gmail address that sends) and GMAIL_APP_PASSWORD (a Google "app password", not the normal password).
import nodemailer from "nodemailer";

const SITE = "https://golf-mob-tournament.vercel.app";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const peso = n => "₱" + Number(n || 0).toLocaleString("en-PH");

export const mailReady = () => !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

export function buildEmail(reg) {
  const first = String(reg.name).split(" ")[0];
  const row = (k, v) => `<tr><td style="padding:8px 0;color:#a9a29c;font-size:14px;width:130px;vertical-align:top">${k}</td><td style="padding:8px 0;color:#fff;font-size:15px;font-weight:700">${v}</td></tr>`;
  const html = `<!doctype html><html><body style="margin:0;background:#050505;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#050505"><tr><td align="center" style="padding:28px 12px">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0f0f10;border:1px solid #8a0010;border-radius:12px">
<tr><td align="center" style="padding:28px 24px 8px"><img src="${SITE}/logo-email.png" width="138" alt="The Golf Mob" style="display:block"></td></tr>
<tr><td align="center" style="padding:8px 24px 0"><div style="color:#ff1f1f;font-size:13px;font-weight:700;letter-spacing:3px">REGISTRATION CONFIRMED</div>
<h1 style="margin:10px 0 0;color:#fff;font-size:30px;line-height:1.15;font-family:Impact,'Arial Narrow Bold',Arial,sans-serif;font-weight:400;letter-spacing:1px">CONGRATS, ${esc(first).toUpperCase()}!<br>YOU'RE IN THE MOB.</h1></td></tr>
<tr><td style="padding:18px 28px 6px;color:#ddd6d0;font-size:16px;line-height:1.55">Your payment has been confirmed and you are now officially registered for <b style="color:#fff">The Golf Mob Tournament 2027</b>. Get your clubs ready, we'll see you on the tee!</td></tr>
<tr><td style="padding:8px 28px"><table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #262628;border-bottom:1px solid #262628">
${row("Reference no.", esc(reg.id))}
${row("Name", esc(reg.name))}
${row("Entry", esc(reg.pkgName) + (reg.mates ? `<br><span style="font-weight:400;color:#ddd6d0">with ${esc(reg.mates)}</span>` : ""))}
${row("Amount paid", peso(reg.total))}
${row("Date", "Wednesday, February 24, 2027")}
${row("Venue", "Pradera Verde Golf Course<br>Lubao, Pampanga")}
</table></td></tr>
<tr><td style="padding:14px 28px 4px;color:#ddd6d0;font-size:15px;line-height:1.55">Keep this email and your reference number. Tee times and pairings will be posted on the website before the tournament.</td></tr>
<tr><td align="center" style="padding:20px 24px 28px"><a href="${SITE}" style="display:inline-block;background:#ff1f1f;color:#fff;text-decoration:none;font-weight:700;font-size:15px;letter-spacing:2px;padding:14px 28px;border-radius:6px">VIEW TOURNAMENT UPDATES</a></td></tr>
</table>
<div style="color:#6f6a66;font-size:12px;padding:16px 8px">The Golf Mob Tournament 2027 · Powered by Seoul of Manila &amp; Dragons Project</div>
</td></tr></table></body></html>`;
  const text = `Congrats, ${first}! You're in the mob.\n\nYour payment has been confirmed and you are now officially registered for The Golf Mob Tournament 2027.\n\nReference no.: ${reg.id}\nEntry: ${reg.pkgName}${reg.mates ? " (with " + reg.mates + ")" : ""}\nAmount paid: ${peso(reg.total)}\nDate: Wednesday, February 24, 2027\nVenue: Pradera Verde Golf Course, Lubao, Pampanga\n\nTee times and pairings will be posted at ${SITE} before the tournament.\n\nSee you on the tee!`;
  return { subject: "You're registered! The Golf Mob Tournament · Feb 24, 2027", html, text };
}

export async function sendConfirmation(reg) {
  if (!mailReady()) throw new Error("email_not_configured");
  const t = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD } });
  await t.sendMail({ from: `"The Golf Mob" <${process.env.GMAIL_USER}>`, to: reg.email, ...buildEmail(reg) });
}
