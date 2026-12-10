'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import QRCode from 'qrcode';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { CROSSOVER, getTicket, partyLabel, ticketQrUrl, type TicketDetail } from '@/lib/event-tickets';
import { Calendar, Clock, Download, MapPin, Share2 } from 'lucide-react';
import { ShirtOfferCard } from '@/components/CrossoverShirts';

export default function TicketPage() {
  return <Suspense fallback={null}><TicketInner /></Suspense>;
}

function TicketInner() {
  const code = (useSearchParams().get('code') || '').toUpperCase();
  const [ticket, setTicket] = useState<TicketDetail | null | undefined>(undefined);
  const [qr, setQr] = useState('');
  const [saving, setSaving] = useState(false);

  /** Draw a ticket picture (logo + number + name + QR) and hand it to the phone. */
  async function saveToPhone() {
    if (!ticket || !qr) return;
    setSaving(true);
    try {
      const load = (src: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new window.Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
      const [logo, qrImg] = await Promise.all([load('/images/ogn-logo-transparent.png'), load(qr)]);
      const W = 900, H = 1400;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      const grad = g.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, '#f59e0b'); grad.addColorStop(1, '#ca8a04');
      g.fillStyle = grad; g.fillRect(0, 0, W, 230);
      g.drawImage(logo, 40, 35, 160, 160);
      g.fillStyle = '#0a0a0a'; g.textBaseline = 'top';
      g.font = 'bold 26px Helvetica, Arial, sans-serif'; g.fillText('ADMIT ONE · OVERCOMERS GLOBAL NETWORK', 230, 60);
      g.font = '900 48px Helvetica, Arial, sans-serif'; g.fillText(CROSSOVER.title, 230, 105);
      g.textAlign = 'center';
      g.fillStyle = '#6b7280'; g.font = 'bold 28px Helvetica, Arial, sans-serif'; g.fillText('TICKET', W / 2, 270);
      g.fillStyle = '#d97706'; g.font = '900 120px Helvetica, Arial, sans-serif'; g.fillText(`#${String(ticket.ticket_no).padStart(3, '0')}`, W / 2, 305);
      g.fillStyle = '#0a0a0a'; g.font = 'bold 44px Helvetica, Arial, sans-serif'; g.fillText(ticket.name, W / 2, 450);
      g.fillStyle = '#6b6b6b'; g.font = '26px Helvetica, Arial, sans-serif'; g.fillText(partyLabel(ticket) + (ticket.city ? ` · from ${ticket.city}` : ''), W / 2, 492);
      g.drawImage(qrImg, (W - 520) / 2, 530, 520, 520);
      // The OGN seal sits in the middle of the QR (error level H leaves room for it).
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(W / 2, 790, 62, 0, Math.PI * 2); g.fill();
      g.drawImage(logo, W / 2 - 50, 740, 100, 100);
      g.font = '36px Menlo, Courier, monospace'; g.fillText(ticket.code, W / 2, 1075);
      g.fillStyle = '#374151'; g.font = '30px Helvetica, Arial, sans-serif';
      g.fillText(CROSSOVER.date, W / 2, 1160);
      g.fillText(CROSSOVER.location, W / 2, 1210);
      g.fillStyle = '#9ca3af'; g.font = '26px Helvetica, Arial, sans-serif'; g.fillText('Show this ticket at the door', W / 2, 1300);
      const blob: Blob = await new Promise((ok) => c.toBlob((b) => ok(b!), 'image/png'));
      const file = new File([blob], `crossover-ticket-${ticket.ticket_no}.png`, { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.share && nav.canShare?.({ files: [file] })) {
        try { await nav.share({ files: [file], title: 'Crossover ticket' }); return; } catch { /* user closed the sheet: fall through to download */ }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } finally { setSaving(false); }
  }

  useEffect(() => {
    if (!code) { setTicket(null); return; }
    getTicket(code).then(setTicket).catch(() => setTicket(null));
    QRCode.toDataURL(ticketQrUrl(code), { width: 480, margin: 1, errorCorrectionLevel: 'H', color: { dark: '#0a0a0a', light: '#ffffff' } }).then(setQr).catch(() => undefined);
  }, [code]);

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      <Navigation />
      <section className="pt-28 pb-20">
        <div className="container mx-auto px-4 max-w-3xl">
          {ticket === undefined ? <p className="text-center text-gray-300">Loading your ticket…</p> : null}
          {ticket === null ? (
            <div className="rounded-2xl bg-white text-gray-950 p-8 text-center">
              <h1 className="text-2xl font-bold mb-2">Ticket not found</h1>
              <p className="text-gray-600 mb-6">This link has no ticket on it. Get one or find yours by email.</p>
              <Link href="/events/crossover" className="inline-block rounded-xl bg-gray-950 px-6 py-3 font-semibold text-white">Go to Crossover tickets</Link>
            </div>
          ) : null}
          {ticket ? (
            <div className="rounded-3xl bg-white text-gray-950 overflow-hidden shadow-2xl max-w-lg mx-auto">
              <div className="bg-gradient-to-r from-amber-500 to-yellow-600 p-5 text-gray-950 flex items-center gap-4">
                <Image src="/images/ogn-logo-transparent.png" alt="Overcomers Global Network" width={56} height={56} />
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest">Admit one · Overcomers Global Network</p>
                  <h1 className="text-2xl font-extrabold leading-tight">{CROSSOVER.title}</h1>
                </div>
              </div>
              <div className="p-6 text-center">
                <p className="text-sm font-semibold uppercase text-gray-500">Ticket</p>
                <p className="text-5xl font-black text-amber-600 mb-1">#{String(ticket.ticket_no).padStart(3, '0')}<span className="text-xl text-gray-400"> / {ticket.cap}</span></p>
                <p className="text-xl font-bold">{ticket.name}</p>
                <p className="text-sm text-gray-500 mb-5">{partyLabel(ticket)}{ticket.city ? ` · from ${ticket.city}` : ''}</p>
                {qr ? (
                  <div className="relative mx-auto w-60 h-60">
                    <img src={qr} alt={`Ticket QR ${ticket.code}`} className="w-60 h-60 rounded-xl border border-gray-200" />
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 items-center justify-center rounded-full bg-white">
                      <Image src="/images/ogn-logo-transparent.png" alt="" width={46} height={46} />
                    </span>
                  </div>
                ) : null}
                <p className="mt-3 font-mono text-lg tracking-widest">{ticket.code}</p>
                {ticket.checked_in_at || ticket.checked_in_night2_at ? (
                  <p className="mt-3 inline-block rounded-full bg-green-100 px-4 py-1 text-sm font-semibold text-green-800">{ticket.checked_in_at ? 'Night 1 ✓ ' : ''}{ticket.checked_in_night2_at ? 'Night 2 ✓' : ''}</p>
                ) : null}
                {!(ticket.checked_in_at && ticket.checked_in_night2_at) ? (
                  <p className="mt-3 text-sm text-gray-600">Show this at the door each night. One ticket covers both nights. Save it to your phone now so you have it without signal.</p>
                ) : null}
                <button type="button" onClick={saveToPhone} disabled={!qr || saving} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gray-950 px-6 py-3 font-semibold text-white disabled:opacity-50">
                  {typeof navigator !== 'undefined' && 'share' in navigator ? <Share2 className="h-5 w-5" /> : <Download className="h-5 w-5" />}
                  {saving ? 'Making your ticket…' : 'Save ticket to my phone'}
                </button>
              </div>
              <div className="border-t border-dashed border-gray-300 p-6 grid gap-3 text-sm">
                <p className="flex items-center gap-2"><Calendar className="h-4 w-4 text-amber-600" /> {CROSSOVER.date}</p>
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-amber-600" /> {CROSSOVER.time}</p>
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-amber-600" /> {CROSSOVER.location}</p>
              </div>
            </div>
          ) : null}
          {ticket ? (
            <div className="mt-10">
              <p className="text-center text-amber-300 font-semibold uppercase tracking-widest text-sm mb-4">One more thing · your event shirt</p>
              <ShirtOfferCard dark />
            </div>
          ) : null}
        </div>
      </section>
      <Footer />
    </main>
  );
}
