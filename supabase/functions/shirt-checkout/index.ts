// shirt-checkout
// The website cart posts { items: [{ design, color, size, qty }] } here.
// We check every line against the catalog below (prices are set HERE, never by the browser),
// create a Stripe Checkout Session with one line per shirt ("Divine Favor – Pink – Adult L"),
// and return its URL. shirt-order-webhook records the paid order (metadata.source = ogn-shirt-cart).
// Secret: STRIPE_SECRET_KEY. verify_jwt is off: the page is public.
const SITE = 'https://overcomersglobalnetwork.com';
const DESIGNS: Record<string, string> = {
  'divine-favor': 'I Am Surrounded by Divine Favor',
  'year-of-abundance': 'This Is My Year of Abundance',
  'appointed-time-of-favor': 'My Appointed Time of Favor Has Come',
};
const COLORS = ['White', 'Black', 'Pink'];
const SIZES: Record<string, number> = {
  'Kids Small': 2000,
  'Adult S': 3000, 'Adult M': 3000, 'Adult L': 3000, 'Adult XL': 3000,
  '2X': 3500, '3X': 3500, '4X': 3500, '5X': 3500,
};
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
  const raw = Array.isArray(body?.items) ? body.items : [];
  if (!raw.length || raw.length > 30) return json({ error: 'Your cart is empty.' }, 400);

  const lines: { design: string; color: string; size: string; qty: number; cents: number; name: string }[] = [];
  for (const it of raw) {
    const title = DESIGNS[it?.design]; const cents = SIZES[it?.size];
    const qty = Math.floor(Number(it?.qty));
    if (!title || cents === undefined || !COLORS.includes(it?.color) || !(qty >= 1 && qty <= 50))
      return json({ error: 'One item in your cart is not valid. Please remove it and add it again.' }, 400);
    lines.push({ design: it.design, color: it.color, size: it.size, qty, cents, name: `${title} – ${it.color} – ${it.size}` });
  }

  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) return json({ error: 'Checkout is not set up yet.' }, 500);
  const f = new URLSearchParams();
  f.set('mode', 'payment');
  f.set('success_url', `${SITE}/store/shirts?ordered=1`);
  f.set('cancel_url', `${SITE}/store/shirts`);
  f.set('phone_number_collection[enabled]', 'true');
  f.set('billing_address_collection', 'auto');
  f.set('metadata[source]', 'ogn-shirt-cart');
  f.set('metadata[cart]', lines.map((l) => `${l.qty}x ${l.design}/${l.color}/${l.size}`).join('; ').slice(0, 490));
  f.set('payment_intent_data[description]', 'Crossover to 2027 shirts');
  lines.forEach((l, i) => {
    f.set(`line_items[${i}][quantity]`, String(l.qty));
    f.set(`line_items[${i}][price_data][currency]`, 'usd');
    f.set(`line_items[${i}][price_data][unit_amount]`, String(l.cents));
    f.set(`line_items[${i}][price_data][product_data][name]`, l.name);
    f.set(`line_items[${i}][price_data][product_data][description]`, 'Crossover to 2027 shirt. Pick up Dec 27 or at the event, Mentor, Ohio.');
  });
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: f,
  });
  const s = await r.json();
  if (!r.ok || !s.url) { console.error('stripe', s?.error?.message); return json({ error: 'Could not start checkout. Please try again.' }, 502); }
  return json({ url: s.url });
});
