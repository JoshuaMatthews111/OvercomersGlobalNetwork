// shirt-order-webhook
// Stripe calls this when a Crossover shirt payment link is paid.
// We never trust the webhook body. We take only the session id from it,
// ask Stripe directly for that session, and act only on what Stripe returns.
// Then: save the order in shirt_orders and post a note in the Crossover room.
// Secrets: STRIPE_SECRET_KEY (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY injected)
import { createClient } from 'jsr:@supabase/supabase-js@2';

const PAYMENT_LINK = 'plink_1UkwDFJxIpzb2nsmA57BGTcw';
const JOSHUA = 'c0a99901-d555-4fe1-99b9-a60d4352d127';
const CROSSOVER_ROOM = '0c0c42ad-9b9f-48c5-9cef-21f86d4fecb1';

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false }, 405);
  let evt: any;
  try { evt = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
  if (evt?.type !== 'checkout.session.completed') return json({ ok: true, skipped: evt?.type });
  const sessionId = evt?.data?.object?.id;
  if (typeof sessionId !== 'string' || !sessionId.startsWith('cs_')) return json({ error: 'no session' }, 400);

  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) return json({ error: 'not configured' }, 500);
  const r = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=line_items`,
    { headers: { Authorization: `Bearer ${key}` } });
  if (!r.ok) return json({ error: 'stripe lookup failed' }, 502);
  const s = await r.json();
  if (s.payment_status !== 'paid') return json({ ok: true, skipped: 'unpaid' });
  if (s.payment_link !== PAYMENT_LINK) return json({ ok: true, skipped: 'other link' });

  const name = s.customer_details?.name ?? 'Someone';
  const email = s.customer_details?.email ?? null;
  const phone = s.customer_details?.phone ?? null;
  const details = (s.custom_fields ?? []).map((f: any) => f.text?.value).filter(Boolean).join(' | ') || null;
  const items = (s.line_items?.data ?? []).map((li: any) => ({ desc: li.description, qty: li.quantity, cents: li.amount_total }));
  const total = s.amount_total ?? 0;

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: ins, error } = await sb.from('shirt_orders')
    .insert({ stripe_session_id: s.id, name, email, phone, details, items, total_cents: total })
    .select('id').maybeSingle();
  if (error) {
    if (error.code === '23505') return json({ ok: true, skipped: 'already posted' });
    return json({ error: error.message }, 500);
  }

  const lines = items.map((i: any) => `• ${i.qty} x ${String(i.desc).replace('Crossover 2026 Shirt - ', '')}`).join('\n');
  const body = `👕 SHIRT ORDER: ${name} just bought a Crossover shirt!\n${lines}\nTotal: $${(total / 100).toFixed(2)}` +
    (details ? `\nDetails: ${details}` : '') + (phone ? `\nPhone: ${phone}` : '') +
    `\nPick up on Dec 27 or at the event.`;
  await sb.from('chat_messages').insert({ channel_id: CROSSOVER_ROOM, user_id: JOSHUA, body });
  return json({ ok: true, order: ins?.id });
});
