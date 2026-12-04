'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import QRCode from 'qrcode';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { CROSSOVER, getTicket, ticketQrUrl, type TicketDetail } from '@/lib/event-tickets';
import { Calendar, Clock, MapPin } from 'lucide-react';

export default function TicketPage() {
  return <Suspense fallback={null}><TicketInner /></Suspense>;
}

function TicketInner() {
  const code = (useSearchParams().get('code') || '').toUpperCase();
  const [ticket, setTicket] = useState<TicketDetail | null | undefined>(undefined);
  const [qr, setQr] = useState('');

  useEffect(() => {
    if (!code) { setTicket(null); return; }
    getTicket(code).then(setTicket).catch(() => setTicket(null));
    QRCode.toDataURL(ticketQrUrl(code), { width: 480, margin: 1, color: { dark: '#0a0a0a', light: '#ffffff' } }).then(setQr).catch(() => undefined);
  }, [code]);

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      <Navigation />
      <section className="pt-28 pb-20">
        <div className="container mx-auto px-4 max-w-lg">
          {ticket === undefined ? <p className="text-center text-gray-300">Loading your ticket…</p> : null}
          {ticket === null ? (
            <div className="rounded-2xl bg-white text-gray-950 p-8 text-center">
              <h1 className="text-2xl font-bold mb-2">Ticket not found</h1>
              <p className="text-gray-600 mb-6">This link has no ticket on it. Get one or find yours by email.</p>
              <Link href="/events/crossover" className="inline-block rounded-xl bg-gray-950 px-6 py-3 font-semibold text-white">Go to Crossover tickets</Link>
            </div>
          ) : null}
          {ticket ? (
            <div className="rounded-3xl bg-white text-gray-950 overflow-hidden shadow-2xl">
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
                <p className="text-xl font-bold mb-5">{ticket.name}</p>
                {qr ? <img src={qr} alt={`Ticket QR ${ticket.code}`} className="mx-auto w-60 h-60 rounded-xl border border-gray-200" /> : null}
                <p className="mt-3 font-mono text-lg tracking-widest">{ticket.code}</p>
                {ticket.checked_in_at ? (
                  <p className="mt-3 inline-block rounded-full bg-green-100 px-4 py-1 text-sm font-semibold text-green-800">Checked in</p>
                ) : (
                  <p className="mt-3 text-sm text-gray-600">Show this screen at the door. Take a screenshot now so you have it without signal.</p>
                )}
              </div>
              <div className="border-t border-dashed border-gray-300 p-6 grid gap-3 text-sm">
                <p className="flex items-center gap-2"><Calendar className="h-4 w-4 text-amber-600" /> {CROSSOVER.date}</p>
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-amber-600" /> {CROSSOVER.time}</p>
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-amber-600" /> {CROSSOVER.location}</p>
              </div>
            </div>
          ) : null}
        </div>
      </section>
      <Footer />
    </main>
  );
}
