'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { CROSSOVER, claimTicket, findTicket, getTicketCount, type TicketCount } from '@/lib/event-tickets';
import { ArrowRight, Calendar, Clock, Loader2, MapPin, Ticket, Users } from 'lucide-react';
import { ShirtOfferCard } from '@/components/CrossoverShirts';

const fieldClass = 'w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-gray-950 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-500/15';

export default function CrossoverPage() {
  const [count, setCount] = useState<TicketCount | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', adults: 1, children: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lostEmail, setLostEmail] = useState('');
  const [lostNote, setLostNote] = useState('');

  useEffect(() => {
    let alive = true;
    const load = () => getTicketCount(CROSSOVER.slug).then((c) => { if (alive) setCount(c); }).catch(() => undefined);
    load();
    const t = setInterval(load, 30_000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const left = count ? Math.max(0, count.cap - count.taken) : null;
  const soldOut = left === 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const answer = await claimTicket(CROSSOVER.slug, form.name.trim(), form.email.trim(), form.phone.trim(), { city: form.city.trim(), adults: form.adults, children: form.children });
      if ('error' in answer) {
        setError(answer.error === 'sold_out' ? 'All 100 tickets are gone. Thank you for the interest — join us online in the OGN app.'
          : answer.error === 'email' ? 'Please enter a working email address.'
          : answer.error === 'name' ? 'Please enter your full name.'
          : 'We could not make your ticket. Please try again.');
        setBusy(false);
        return;
      }
      window.location.href = `/events/crossover/ticket/?code=${encodeURIComponent(answer.code)}`;
    } catch {
      setError('We could not reach the ticket desk. Check your connection and try again.');
      setBusy(false);
    }
  };

  const lost = async (e: React.FormEvent) => {
    e.preventDefault();
    setLostNote('Looking…');
    try {
      const t = await findTicket(CROSSOVER.slug, lostEmail.trim());
      if (!t) { setLostNote('No ticket under that email yet. Get one above.'); return; }
      window.location.href = `/events/crossover/ticket/?code=${encodeURIComponent(t.code)}`;
    } catch { setLostNote('Could not look that up right now.'); }
  };

  return (
    <main className="min-h-screen bg-white">
      <Navigation />
      <section className="pt-28 pb-16 bg-gray-950 text-white">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-[0.92fr_1.08fr] gap-10 items-center max-w-6xl mx-auto">
            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black">
              <Image src={CROSSOVER.image} alt={CROSSOVER.title} fill priority sizes="(min-width: 1024px) 44vw, 92vw" className="object-contain" />
            </div>
            <div>
              <p className="text-amber-300 font-semibold uppercase tracking-widest text-sm mb-3">Crossover Service · Dec 30 &amp; 31 · Free event</p>
              <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-5">Crossover Service 2026 → 2027</h1>
              <p className="text-lg md:text-xl text-gray-200 leading-relaxed mb-8">
                Entering into the Years of Abundance. Theme: Entering into the Days of Plenty. Two nights of worship, the Word and prophecy with Prophet Joshua Matthews and the Overcomers family. Seats are limited to 100 — get your free ticket and show it at the door both nights.
              </p>
              <div className="grid sm:grid-cols-2 gap-4 mb-8">
                <Detail icon={<Calendar className="h-5 w-5" />} label="Date" value={CROSSOVER.date} />
                <Detail icon={<Clock className="h-5 w-5" />} label="Time" value={CROSSOVER.time} />
                <Detail icon={<MapPin className="h-5 w-5" />} label="Location" value={CROSSOVER.location} />
                <Detail icon={<Users className="h-5 w-5" />} label="Tickets" value={count ? `${left} of ${count.cap} left` : '100 only'} />
              </div>

              <div className="rounded-2xl bg-white text-gray-950 p-6 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-2xl font-bold">Get your free ticket</h2>
                    <p className="text-sm text-gray-600">One ticket per person. Your ticket has a QR code — show it at the door.</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold uppercase text-gray-500">Tickets left</div>
                    <div className={`text-3xl font-bold ${soldOut ? 'text-red-600' : 'text-amber-600'}`}>{left ?? '…'}<span className="text-base text-gray-500"> / {count?.cap ?? 100}</span></div>
                  </div>
                </div>
                {soldOut ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 font-semibold text-red-700">All 100 tickets are gone. Join the night live in the OGN app.</div>
                ) : (
                  <form onSubmit={submit} className="space-y-4">
                    <input name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Full name" className={fieldClass} />
                    <div className="grid sm:grid-cols-2 gap-4">
                      <input name="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required type="email" placeholder="Email" className={fieldClass} />
                      <input name="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} type="tel" placeholder="Phone (optional)" className={fieldClass} />
                    </div>
                    <input name="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required placeholder="City you are coming from (e.g. Mentor, OH)" className={fieldClass} />
                    <div className="grid grid-cols-2 gap-4">
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold uppercase text-gray-500">Adults</span>
                        <select name="adults" value={form.adults} onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })} className={fieldClass}>
                          {[1,2,3,4,5,6,7,8,9,10].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold uppercase text-gray-500">Children</span>
                        <select name="children" value={form.children} onChange={(e) => setForm({ ...form, children: Number(e.target.value) })} className={fieldClass}>
                          {[0,1,2,3,4,5,6,7,8,9,10].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </label>
                    </div>
                    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</div>}
                    <button type="submit" disabled={busy} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gray-950 px-6 py-4 font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60">
                      {busy ? <><Loader2 className="h-5 w-5 animate-spin" /> Making your ticket</> : <><Ticket className="h-5 w-5" /> Get my free ticket</>}
                    </button>
                  </form>
                )}
                <form onSubmit={lost} className="mt-5 border-t border-gray-100 pt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-2">Already have a ticket? Find it by email.</p>
                  <div className="flex gap-2">
                    <input value={lostEmail} onChange={(e) => setLostEmail(e.target.value)} type="email" required placeholder="Email you used" className={`${fieldClass} py-2`} />
                    <button type="submit" className="rounded-xl border-2 border-gray-950 px-4 font-semibold text-gray-950 hover:bg-gray-100">Find</button>
                  </div>
                  {lostNote && <p className="text-sm text-gray-600 mt-2">{lostNote}</p>}
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="shirts" className="py-14 bg-gray-50">
        <div className="container mx-auto px-4 max-w-5xl">
          <ShirtOfferCard />
        </div>
      </section>

      <section className="py-14 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto grid md:grid-cols-4 gap-4">
            {[
              ['Tue Dec 30', 'Night one · 7:00 PM'],
              ['Wed Dec 31', 'Night two · 8:00 PM'],
              ['Theme', 'Entering into the Days of Plenty'],
              ['12:00 AM', 'Crossover into 2027'],
            ].map(([time, label]) => (
              <div key={label} className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
                <p className="text-amber-600 font-bold">{time}</p>
                <p className="text-gray-950 font-semibold">{label}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link href="/events" className="inline-flex items-center gap-2 text-amber-700 font-semibold hover:text-amber-800">
              Back to all events <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
      <div className="flex items-center gap-3 text-amber-300 mb-2">{icon}<span className="text-sm font-semibold uppercase">{label}</span></div>
      <p className="font-semibold text-white">{value}</p>
    </div>
  );
}
