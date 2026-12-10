'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { SHIRT_STORE } from '@/components/CrossoverShirts';
import { ShirtCartProvider, ShirtPicker, ShirtCartDrawer, OrderThanks } from '@/components/ShirtCart';
import { ArrowRight, Phone } from 'lucide-react';

export default function ShirtStorePage() {
  return (
    <ShirtCartProvider>
    <main className="min-h-screen bg-white">
      <Navigation />
      <section className="pt-32 pb-14 bg-gradient-to-b from-gray-900 to-gray-800 text-white">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <span className="text-amber-400 font-semibold text-sm tracking-wider uppercase">OGN Store · Crossover to 2027</span>
          <h1 className="text-4xl md:text-5xl font-bold mt-3 mb-5">Special Event <span className="gold-shimmer">Shirts</span></h1>
          <p className="text-lg text-gray-300 mb-7">Three designs. White, black or pink. Everyone will wear these shirts the nights of December 30th and 31st.</p>
          <a href="#shop" className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-8 py-4 text-lg font-bold text-gray-950">Shop the shirts</a>
          <p className="mt-4 text-sm text-gray-400">Pick your design, color and size. Add as many as you want to your cart, then check out.</p>
        </div>
      </section>

      <section className="py-14">
        <div className="container mx-auto px-4 max-w-6xl">
          <OrderThanks />
          <div className="grid grid-cols-3 gap-3 md:gap-5 mb-12">
            {SHIRT_STORE.prices.map(([who, price]) => (
              <div key={who} className="rounded-2xl border border-gray-100 bg-gray-50 p-5 text-center">
                <p className="text-xs md:text-sm font-semibold uppercase text-gray-500">{who}</p>
                <p className="text-3xl md:text-4xl font-black text-amber-600">{price}</p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-[1fr_1.2fr] gap-6 mb-12 items-center">
            <div className="relative aspect-[1086/1448] rounded-3xl overflow-hidden shadow-lg"><Image src={SHIRT_STORE.flyerPink} alt="Crossover to 2027 shirts, now in pink, for the girls" fill sizes="(min-width: 768px) 40vw, 92vw" className="object-cover" /></div>
            <div>
              <p className="text-pink-600 font-semibold uppercase tracking-widest text-sm mb-2">For the girls</p>
              <h2 className="text-3xl font-extrabold text-gray-950 mb-3">Now in pink</h2>
              <p className="text-gray-600 mb-5">All three designs now come in soft pink too. Just tap the pink color on any shirt below.</p>
              <a href="#shop" className="inline-flex items-center justify-center gap-2 rounded-xl bg-pink-500 hover:bg-pink-600 px-6 py-3 font-bold text-white">Shop pink shirts</a>
            </div>
          </div>

          <div id="shop" className="scroll-mt-28 mb-12">
            <h2 className="text-3xl font-extrabold text-gray-950 mb-2">Pick your shirts</h2>
            <p className="text-gray-600 mb-6">Choose a color and a size, then tap Add to cart. Each shirt in your cart keeps its own design, color and size.</p>
            <div className="grid md:grid-cols-3 gap-6">
              {SHIRT_STORE.designs.map((d) => <ShirtPicker key={d.slug} design={d} />)}
            </div>
          </div>

          <div className="rounded-3xl bg-gray-950 text-white p-6 md:p-8 grid md:grid-cols-[1fr_auto] gap-6 items-center">
            <div>
              <h2 className="text-2xl font-bold mb-2">Pickup</h2>
              <p className="text-gray-300">Pick up your shirt on December 27 or at the Crossover Service on December 30 and 31, 7519 Mentor Ave Suite A106, Mentor, Ohio.</p>
              <p className="text-gray-300 mt-2">To arrange pickup, call or text <a href={`tel:${SHIRT_STORE.phone.replace(/\D/g, '')}`} className="font-semibold text-amber-400 inline-flex items-center gap-1"><Phone className="h-4 w-4" />{SHIRT_STORE.phone}</a>.</p>
            </div>
            <Link href="/events/crossover" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 font-semibold hover:bg-white/10">Get your free event ticket <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>
      <Footer />
      <ShirtCartDrawer />
    </main>
    </ShirtCartProvider>
  );
}
