// Formulaire de contact : chaque message part par mail via Resend
const TO = process.env.CONTACT_EMAIL ?? "mohaaaaecom@gmail.com";
const hits = new Map<string, number[]>(); // limite simple : 3 messages par 10 min et par IP (par instance)

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim();
  const message = String(body?.message ?? "").trim();
  if (body?.website) return new Response(null, { status: 204 }); // champ piège anti-robots
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200 || message.length < 5 || message.length > 4000)
    return new Response(null, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "?";
  const recent = (hits.get(ip) ?? []).filter((t) => Date.now() - t < 600_000);
  if (recent.length >= 3) return new Response(null, { status: 429 });
  hits.set(ip, [...recent, Date.now()]);

  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return new Response(null, { status: 503 });
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: TO, reply_to: email, subject: `SeedAI : message de ${email}`, text: message }),
  }).catch(() => null);
  if (!res?.ok) console.error("Contact non envoyé :", res?.status);
  return new Response(null, { status: res?.ok ? 204 : 502 });
}
