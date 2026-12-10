'use client';

// Crossover shirt cart. Each line = one design + one color + one size + how many.
// The cart lives in localStorage. Checkout posts the lines to the edge function
// `shirt-checkout`, which checks them, sets the prices, and returns a Stripe Checkout URL.
import Image from 'next/image';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Minus, Plus, ShoppingCart, Trash2, X, Check, Loader2 } from 'lucide-react';
import { SHIRT_STORE } from '@/components/CrossoverShirts';

export type CartLine = { design: string; color: string; size: string; qty: number };
const KEY = 'ogn-shirt-cart-v1';
// shirt-checkout lives in the OGN APP Supabase project (same one as event tickets), NOT the site's
// NEXT_PUBLIC_SUPABASE_URL project. It has verify_jwt off, so no key is sent.
const CHECKOUT_URL = `${process.env.NEXT_PUBLIC_OGN_APP_SUPABASE_URL || 'https://ljmzujrzdhwmvvapajlr.supabase.co'}/functions/v1/shirt-checkout`;
const priceOf = (size: string) => SHIRT_STORE.sizes.find(([s]) => s === size)?.[1] ?? 0;
const titleOf = (slug: string) => SHIRT_STORE.designs.find((d) => d.slug === slug)?.title ?? slug;
const imgOf = (slug: string, color: string) =>
  `/images/events/crossover/shirts/${slug}-${color === 'White' ? 'original' : color.toLowerCase()}.jpg`;

type Ctx = {
  lines: CartLine[]; open: boolean; setOpen: (o: boolean) => void;
  add: (l: CartLine) => void; setQty: (i: number, q: number) => void; remove: (i: number) => void; clear: () => void;
};
const CartCtx = createContext<Ctx | null>(null);
const useCart = () => { const c = useContext(CartCtx); if (!c) throw new Error('ShirtCartProvider missing'); return c; };

export function ShirtCartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(v)) setLines(v); } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem(KEY, JSON.stringify(lines)); }, [lines, loaded]);
  const value = useMemo<Ctx>(() => ({
    lines, open, setOpen,
    add: (l) => setLines((cur) => {
      const i = cur.findIndex((c) => c.design === l.design && c.color === l.color && c.size === l.size);
      if (i < 0) return [...cur, l];
      const next = [...cur]; next[i] = { ...next[i], qty: Math.min(50, next[i].qty + l.qty) }; return next;
    }),
    setQty: (i, q) => setLines((cur) => cur.map((c, j) => (j === i ? { ...c, qty: Math.max(1, Math.min(50, q)) } : c))),
    remove: (i) => setLines((cur) => cur.filter((_, j) => j !== i)),
    clear: () => setLines([]),
  }), [lines, open]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

/** One shirt design: pick color, size, how many -> Add to cart. */
export function ShirtPicker({ design }: { design: { slug: string; title: string; verse: string } }) {
  const { add, setOpen } = useCart();
  const [color, setColor] = useState<string>('White');
  const [size, setSize] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [needSize, setNeedSize] = useState(false);
  const swatch: Record<string, string> = { White: 'bg-white border-gray-300', Black: 'bg-gray-950 border-gray-950', Pink: 'bg-pink-300 border-pink-300' };

  const onAdd = () => {
    if (!size) { setNeedSize(true); return; }
    add({ design: design.slug, color, size, qty });
    setAdded(true); setTimeout(() => setAdded(false), 1800); setOpen(true);
  };

  return (
    <article className="rounded-3xl border border-gray-100 overflow-hidden shadow-sm bg-white flex flex-col">
      <div className={`relative aspect-square ${color === 'Black' ? 'bg-gray-900' : color === 'Pink' ? 'bg-pink-50' : 'bg-gray-100'}`}>
        <Image src={imgOf(design.slug, color)} alt={`${design.title} – ${color}`} fill sizes="(min-width: 768px) 33vw, 92vw" className="object-cover" />
      </div>
      <div className="p-5 flex flex-col gap-4 flex-1">
        <div>
          <h3 className="font-bold text-lg text-gray-950 leading-snug">{design.title}</h3>
          <p className="text-sm text-gray-500">{design.verse}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-500 mb-2">Color: <span className="text-gray-900">{color}</span></p>
          <div className="flex gap-2">
            {SHIRT_STORE.colors.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} aria-label={c} aria-pressed={color === c}
                className={`h-9 w-9 rounded-full border-2 ${swatch[c]} ${color === c ? 'ring-2 ring-offset-2 ring-amber-500' : ''}`} />
            ))}
          </div>
        </div>
        <div>
          <p className={`text-xs font-semibold uppercase mb-2 ${needSize && !size ? 'text-red-600' : 'text-gray-500'}`}>
            Size{needSize && !size ? ' – please pick a size' : ''}
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {SHIRT_STORE.sizes.map(([s, p]) => (
              <button key={s} type="button" onClick={() => { setSize(s); setNeedSize(false); }} aria-pressed={size === s}
                className={`rounded-lg border px-1 py-2 text-xs font-semibold leading-tight ${size === s ? 'bg-gray-950 text-white border-gray-950' : 'border-gray-200 text-gray-800 hover:border-gray-400'}`}>
                {s.replace('Adult ', '')}<span className="block text-[10px] font-normal opacity-70">${p}</span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-gray-400 mt-1">S–XL are adult sizes.</p>
        </div>
        <div className="flex items-center gap-3 mt-auto">
          <div className="flex items-center rounded-xl border border-gray-200">
            <button type="button" aria-label="Less" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-2.5"><Minus className="h-4 w-4" /></button>
            <span className="w-8 text-center font-bold">{qty}</span>
            <button type="button" aria-label="More" onClick={() => setQty((q) => Math.min(50, q + 1))} className="p-2.5"><Plus className="h-4 w-4" /></button>
          </div>
          <button type="button" onClick={onAdd}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-3 font-bold text-gray-950">
            {added ? <><Check className="h-5 w-5" /> Added</> : <><ShoppingCart className="h-5 w-5" /> Add to cart{size ? ` · $${priceOf(size) * qty}` : ''}</>}
          </button>
        </div>
      </div>
    </article>
  );
}

/** Floating cart button + slide-in cart with checkout. */
export function ShirtCartDrawer() {
  const { lines, open, setOpen, setQty, remove } = useCart();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.qty * priceOf(l.size), 0);

  const checkout = async () => {
    setBusy(true); setErr('');
    try {
      const r = await fetch(CHECKOUT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: lines }),
      });
      const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error || 'Could not start checkout.');
      window.location.href = j.url;
    } catch (e: any) { setErr(e?.message || 'Could not start checkout. Please try again.'); setBusy(false); }
  };

  return (
    <>
      {count > 0 && !open && (
        <button type="button" onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gray-950 text-white px-5 py-3.5 font-bold shadow-2xl">
          <ShoppingCart className="h-5 w-5 text-amber-400" /> Cart ({count}) · ${total}
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button type="button" aria-label="Close cart" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-full max-w-md bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-xl font-bold text-gray-950">Your cart ({count})</h2>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="p-2"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {lines.length === 0 && <p className="text-gray-500">Your cart is empty. Pick a shirt, a color and a size.</p>}
              {lines.map((l, i) => (
                <div key={`${l.design}-${l.color}-${l.size}`} className="flex gap-3">
                  <div className="relative h-20 w-20 shrink-0 rounded-xl overflow-hidden bg-gray-100">
                    <Image src={imgOf(l.design, l.color)} alt="" fill sizes="80px" className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-950 text-sm leading-snug">{titleOf(l.design)}</p>
                    <p className="text-sm text-gray-600">{l.color} · {l.size}</p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <div className="flex items-center rounded-lg border border-gray-200">
                        <button type="button" aria-label="Less" onClick={() => setQty(i, l.qty - 1)} className="p-1.5"><Minus className="h-3.5 w-3.5" /></button>
                        <span className="w-7 text-center text-sm font-bold">{l.qty}</span>
                        <button type="button" aria-label="More" onClick={() => setQty(i, l.qty + 1)} className="p-1.5"><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                      <button type="button" aria-label="Remove" onClick={() => remove(i)} className="text-gray-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <p className="font-bold text-gray-950">${l.qty * priceOf(l.size)}</p>
                </div>
              ))}
            </div>
            <div className="border-t p-5 space-y-3">
              <div className="flex justify-between text-lg font-bold text-gray-950"><span>Total</span><span>${total}</span></div>
              <p className="text-xs text-gray-500">Pick up Dec 27 or at the Crossover Service, Mentor, Ohio. Questions: {SHIRT_STORE.phone}.</p>
              {err && <p className="text-sm text-red-600">{err}</p>}
              <button type="button" disabled={!lines.length || busy} onClick={checkout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 px-6 py-4 font-bold text-gray-950">
                {busy ? <><Loader2 className="h-5 w-5 animate-spin" /> Opening secure checkout…</> : <>Checkout · ${total}</>}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="w-full text-sm font-semibold text-gray-600 py-1">Keep shopping</button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

/** After Stripe sends people back with ?ordered=1: thank them and empty the cart. */
export function OrderThanks() {
  const { clear } = useCart();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('ordered') === '1') { setShow(true); clear(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!show) return null;
  return (
    <div className="rounded-2xl bg-green-50 border border-green-200 p-5 mb-8 text-green-900">
      <p className="font-bold text-lg">Thank you! Your shirt order is in.</p>
      <p className="text-sm mt-1">You will get a receipt by email. Pick up on December 27 or at the Crossover Service. Questions: call or text {SHIRT_STORE.phone}.</p>
    </div>
  );
}
