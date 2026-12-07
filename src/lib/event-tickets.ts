// Free event tickets with a hard cap (2026-12-04, Crossover night: 100 tickets).
// The count, the cap and the door check-in live in the OGN app's Supabase
// project as SECURITY DEFINER functions, so this static site can call them
// with the public key and the cap is enforced in one place, under a lock.
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_OGN_APP_SUPABASE_URL || 'https://ljmzujrzdhwmvvapajlr.supabase.co';
const anon = process.env.NEXT_PUBLIC_OGN_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxqbXp1anJ6ZGh3bXZ2YXBhamxyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEzOTM1NTUsImV4cCI6MjA5Njk2OTU1NX0.WdtYmTX0ll-mYJyusd7nxCb33GO4n6cLqcqb3ktRMLI';
const supabase = createClient(url, anon, { auth: { persistSession: false } });

export const CROSSOVER = {
  slug: 'crossover-2026',
  title: 'Crossover Service 2026 → 2027',
  date: 'Tue Dec 30 @ 7:00 PM · Wed Dec 31 @ 8:00 PM, 2026',
  time: 'Two nights · Entering into the Years of Abundance',
  location: '7519 Mentor Ave, Suite A106, Mentor, OH 44060',
  cap: 100,
  image: '/images/events/crossover-2026-12-31.jpg',
  href: '/events/crossover',
};

export type TicketCount = { taken: number; cap: number; checked_in: number; checked_in_2: number };
export type Ticket = { code: string; ticket_no: number; name: string; city?: string | null; adults?: number; children?: number; already?: boolean };
export type TicketDetail = Ticket & { event_slug: string; title: string; city?: string | null; adults?: number; children?: number; checked_in_at: string | null; checked_in_night2_at: string | null; cap: number };
export type CheckIn = { status: 'ok' | 'already' | 'not_found' | 'bad_pin'; ticket_no?: number; name?: string; checked_in_at?: string; night?: number };
export type TicketRow = { ticket_no: number; name: string; email: string; phone: string | null; code: string; city?: string | null; adults?: number; children?: number; checked_in_at: string | null; checked_in_night2_at: string | null };

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const getTicketCount = (slug: string) => rpc<TicketCount>('event_ticket_count', { p_slug: slug });
export type Party = { city: string; adults: number; children: number };
export const claimTicket = (slug: string, name: string, email: string, phone: string, party: Party = { city: '', adults: 1, children: 0 }) =>
  rpc<Ticket | { error: string }>('claim_event_ticket', { p_slug: slug, p_name: name, p_email: email, p_phone: phone, p_city: party.city, p_adults: party.adults, p_children: party.children });
/** "2 adults · 1 child" */
export const partyLabel = (t: { adults?: number; children?: number }) => {
  const a = t.adults ?? 1, c = t.children ?? 0;
  return `${a} adult${a === 1 ? '' : 's'}${c ? ` · ${c} child${c === 1 ? '' : 'ren'}` : ''}`;
};
export const getTicket = (code: string) => rpc<TicketDetail | null>('get_event_ticket', { p_code: code });
export const findTicket = (slug: string, email: string) => rpc<Ticket | null>('find_event_ticket', { p_slug: slug, p_email: email });
export const checkInTicket = (code: string, pin: string, night: 1 | 2) => rpc<CheckIn>('check_in_event_ticket', { p_code: code, p_pin: pin, p_night: night });
/** Night 1 is Tue Dec 30; night 2 is Wed Dec 31. Before Dec 31 the door defaults to night 1. */
export const defaultNight = (): 1 | 2 => { const d = new Date(); return d.getMonth() === 11 && d.getDate() >= 31 ? 2 : 1; };
export const listTickets = (slug: string, pin: string) => rpc<TicketRow[] | { error: string }>('list_event_tickets', { p_slug: slug, p_pin: pin });

/** The QR on a ticket opens the door page with the code filled in. */
export const ticketQrUrl = (code: string) => `https://overcomersglobalnetwork.com/events/crossover/door/?code=${encodeURIComponent(code)}`;
