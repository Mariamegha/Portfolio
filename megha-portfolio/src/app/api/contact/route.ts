import { NextResponse } from "next/server";

/**
 * Contact form endpoint.
 * Delivers mail through Resend (https://resend.com) when RESEND_API_KEY and
 * CONTACT_TO_EMAIL are set. Otherwise it responds 503 so the UI can honestly
 * tell the visitor to email directly – it never pretends a message was sent.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  const honeypot = String(body.company ?? "");

  if (honeypot) return NextResponse.json({ ok: true }); // silently drop bots
  if (name.length < 2 || name.length > 80) return NextResponse.json({ ok: false, error: "Please enter your name." }, { status: 422 });
  if (!EMAIL_RE.test(email) || email.length > 120) return NextResponse.json({ ok: false, error: "Please enter a valid email." }, { status: 422 });
  if (message.length < 10 || message.length > 4000) return NextResponse.json({ ok: false, error: "Message should be 10–4000 characters." }, { status: 422 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (rateLimited(ip)) return NextResponse.json({ ok: false, error: "Too many messages. Please try again later." }, { status: 429 });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL || "onboarding@resend.dev";
  if (!key || !to) {
    return NextResponse.json({ ok: false, notConfigured: true, error: "The contact form isn't connected yet." }, { status: 503 });
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `Portfolio <${from}>`,
      to: [to],
      reply_to: email,
      subject: `Portfolio message from ${name}`,
      html: `<p><strong>${esc(name)}</strong> &lt;${esc(email)}&gt; wrote:</p><p style="white-space:pre-wrap">${esc(message)}</p>`,
      text: `${name} <${email}> wrote:\n\n${message}`,
    }),
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: "Delivery failed. Please email directly." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
