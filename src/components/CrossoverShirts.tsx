'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ShoppingBag, Phone } from 'lucide-react';

/** One place for the Crossover shirt store facts.
 *  Buying happens in the cart on /store/shirts (ShirtCart.tsx) -> edge function shirt-checkout -> Stripe.
 *  buyUrl is the OLD all-in-one Stripe link; kept working on Stripe's side but no longer linked from the site. */
export const SHIRT_STORE = {
  buyUrl: 'https://buy.stripe.com/7sYbJ2d0e9Xz9g5bg5co00f',
  colors: ['White', 'Black', 'Pink'] as const,
  sizes: [
    ['Kids Small', 20], ['Adult S', 30], ['Adult M', 30], ['Adult L', 30], ['Adult XL', 30],
    ['2X', 35], ['3X', 35], ['4X', 35], ['5X', 35],
  ] as [string, number][],
  phone: '(443) 254-0757',
  flyer: '/images/events/crossover/shirts/shirt-collection-flyer.jpg',
  flyerPink: '/images/events/crossover/shirts/shirt-collection-flyer-pink.jpg',
  prices: [
    ['Kids (Small)', '$20'],
    ['Adults (up to XL)', '$30'],
    ['2X and above', '$35'],
  ],
  designs: [
    { slug: 'divine-favor', title: 'I Am Surrounded by Divine Favor', verse: 'Psalm 5:12' },
    { slug: 'year-of-abundance', title: 'This Is My Year of Abundance', verse: 'Psalm 65:11' },
    { slug: 'appointed-time-of-favor', title: 'My Appointed Time of Favor Has Come', verse: 'Psalm 102:13' },
  ],
};

/** Sends people to the shirt shop, where they pick design, color and size and add to cart. */
export function BuyShirtButton({ className = '' }: { className?: string }) {
  return (
    <Link href="/store/shirts#shop"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-6 py-3 font-bold text-gray-950 transition-all ${className}`}>
      <ShoppingBag className="h-5 w-5" /> Buy your shirt
    </Link>
  );
}

/** Compact offer card. Shown on the Crossover page and right after someone gets a ticket. */
export function ShirtOfferCard({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`rounded-3xl overflow-hidden shadow-xl ${dark ? 'bg-gray-900 text-white border border-white/10' : 'bg-white text-gray-950 border border-gray-100'}`}>
      <div className="grid md:grid-cols-[0.9fr_1.1fr]">
        <div className="relative aspect-[1199/1312] bg-black">
          <Image src={SHIRT_STORE.flyer} alt="Crossover to 2027 special event shirts" fill sizes="(min-width: 768px) 40vw, 92vw" className="object-contain" />
        </div>
        <div className="p-6 md:p-8 flex flex-col justify-center">
          <p className="text-amber-500 font-semibold uppercase tracking-widest text-sm mb-2">Special event shirts</p>
          <h3 className="text-2xl md:text-3xl font-extrabold leading-tight mb-3">Get your Crossover to 2027 shirt</h3>
          <p className={`${dark ? 'text-gray-300' : 'text-gray-600'} mb-4`}>
            Everyone will wear these shirts the nights of December 30th and 31st. Three designs, in white, black or pink.
          </p>
          <ul className="grid grid-cols-3 gap-2 mb-5">
            {SHIRT_STORE.prices.map(([who, price]) => (
              <li key={who} className={`rounded-xl p-3 text-center ${dark ? 'bg-white/10' : 'bg-gray-50'}`}>
                <p className="text-xs font-semibold uppercase opacity-70">{who}</p>
                <p className="text-2xl font-black text-amber-500">{price}</p>
              </li>
            ))}
          </ul>
          <BuyShirtButton className="w-full sm:w-auto" />
          <p className={`mt-4 text-sm ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
            Pick up December 27 or at the event. To arrange pickup, call or text{' '}
            <a href={`tel:${SHIRT_STORE.phone.replace(/\D/g, '')}`} className="font-semibold text-amber-500 inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{SHIRT_STORE.phone}</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
