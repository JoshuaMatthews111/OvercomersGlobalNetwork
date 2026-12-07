'use client';
import Image from 'next/image';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CROSSOVER, checkInTicket, defaultNight, getTicketCount, listTickets, type CheckIn, type TicketCount, type TicketRow } from '@/lib/event-tickets';

const PIN_KEY = 'ogn.door.pin.crossover-2026';
const NIGHT_KEY = 'ogn.door.night.crossover-2026';

export default function DoorPage() {
  return <Suspense fallback={null}><DoorInner /></Suspense>;
}

/** The door: scan a ticket QR (it opens this page with ?code=) or type the code. */
function DoorInner() {
  const paramCode = (useSearchParams().get('code') || '').toUpperCase();
  const [pin, setPin] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [code, setCode] = useState(paramCode);
  const [result, setResult] = useState<CheckIn | null>(null);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState<TicketCount | null>(null);
  const [rows, setRows] = useState<TicketRow[] | null>(null);
  const [showList, setShowList] = useState(false);
  const [night, setNight] = useState<1 | 2>(1);

  useEffect(() => { setPin(localStorage.getItem(PIN_KEY) || ''); const saved = localStorage.getItem(NIGHT_KEY); setNight(saved === '2' ? 2 : saved === '1' ? 1 : defaultNight()); }, []);
  const pickNight = (n: 1 | 2) => { setNight(n); localStorage.setItem(NIGHT_KEY, String(n)); setResult(null); };
  const refresh = useCallback(() => { getTicketCount(CROSSOVER.slug).then(setCount).catch(() => undefined); }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const check = useCallback(async (c: string) => {
    if (!c || !pin) return;
    setBusy(true);
    try {
      const r = await checkInTicket(c, pin, night);
      setResult(r);
      if (r.status === 'bad_pin') { localStorage.removeItem(PIN_KEY); setPin(''); }
      refresh();
    } catch { setResult({ status: 'not_found' }); }
    setBusy(false);
  }, [pin, night, refresh]);

  // A scanned QR lands here with the code: check it in at once.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only on arrival, not when the night toggle changes
  useEffect(() => { if (paramCode && pin) void check(paramCode); }, [paramCode, pin]);

  const savePin = (e: React.FormEvent) => { e.preventDefault(); localStorage.setItem(PIN_KEY, pinInput.trim()); setPin(pinInput.trim()); };
  const loadList = async () => {
    const r = await listTickets(CROSSOVER.slug, pin);
    if (Array.isArray(r)) { setRows(r); setShowList(true); }
  };

  const tone = result?.status === 'ok' ? 'bg-green-600' : result?.status === 'already' ? 'bg-amber-500 text-gray-950' : result ? 'bg-red-600' : 'bg-gray-800';
  const headline = result?.status === 'ok' ? `ADMIT · #${result.ticket_no}` : result?.status === 'already' ? `ALREADY IN TONIGHT · #${result.ticket_no}` : result?.status === 'bad_pin' ? 'WRONG DOOR PIN' : result ? 'NOT A VALID TICKET' : 'Scan or type a ticket';

  return (
    <main className="min-h-screen bg-gray-950 text-white p-5">
      <div className="max-w-md mx-auto">
        <div className="flex items-center gap-3 mb-1"><span className="rounded-xl bg-white p-1.5 shrink-0"><Image src="/images/ogn-logo-transparent.png" alt="Overcomers Global Network" width={44} height={44} /></span><h1 className="text-xl font-bold">Door · {CROSSOVER.title}</h1></div>
        <p className="text-sm text-gray-400 mb-5">{count ? `Night 1: ${count.checked_in} in · Night 2: ${count.checked_in_2} in · ${count.taken} tickets out of ${count.cap}` : '…'}</p>

        {!pin ? (
          <form onSubmit={savePin} className="rounded-2xl bg-white text-gray-950 p-5">
            <p className="font-semibold mb-2">Enter the door PIN once on this phone.</p>
            <input value={pinInput} onChange={(e) => setPinInput(e.target.value)} inputMode="numeric" placeholder="Door PIN" className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-lg mb-3" />
            <button type="submit" className="w-full rounded-xl bg-gray-950 py-3 font-semibold text-white">Save PIN</button>
          </form>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {([1, 2] as const).map((n) => (
                <button key={n} type="button" onClick={() => pickNight(n)} className={`rounded-xl py-3 font-bold ${night === n ? 'bg-amber-500 text-gray-950' : 'border border-gray-700 text-gray-300'}`}>
                  {n === 1 ? 'Night 1 · Tue Dec 30' : 'Night 2 · Wed Dec 31'}
                </button>
              ))}
            </div>
            <div className={`rounded-3xl ${tone} p-8 text-center mb-5 min-h-44 flex flex-col justify-center`}>
              <p className="text-3xl font-black">{busy ? 'Checking…' : headline}</p>
              {result?.name ? <p className="text-xl mt-2 font-semibold">{result.name}</p> : null}
              {result?.status === 'already' && result.checked_in_at ? <p className="text-sm mt-1">at {new Date(result.checked_in_at).toLocaleTimeString()}</p> : null}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); void check(code.trim().toUpperCase()); }} className="flex gap-2 mb-3">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ticket code" autoCapitalize="characters" className="flex-1 rounded-xl border-2 border-gray-700 bg-gray-900 px-4 py-3 font-mono text-lg tracking-widest" />
              <button type="submit" disabled={busy} className="rounded-xl bg-amber-500 px-5 font-bold text-gray-950">Check in</button>
            </form>
            <p className="text-xs text-gray-400 mb-6">Scan the ticket&apos;s QR with the phone camera: it opens this page and checks the person in.</p>
            <div className="flex gap-3">
              <button onClick={loadList} className="rounded-xl border border-gray-700 px-4 py-2 text-sm">{showList ? 'Refresh list' : 'Show ticket list'}</button>
              <button onClick={() => { localStorage.removeItem(PIN_KEY); setPin(''); }} className="rounded-xl border border-gray-700 px-4 py-2 text-sm text-gray-400">Forget PIN</button>
            </div>
            {showList && rows ? (
              <table className="mt-5 w-full text-sm">
                <thead><tr className="text-left text-gray-400"><th className="py-1">#</th><th>Name</th><th>From</th><th>Party</th><th>N1</th><th>N2</th></tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.code} className="border-t border-gray-800"><td className="py-1">{r.ticket_no}</td><td>{r.name}<div className="text-xs text-gray-500">{r.email}</div></td><td>{r.city || ''}</td><td>{(r.adults ?? 1)}A{r.children ? ` ${r.children}C` : ''}</td><td>{r.checked_in_at ? '✓' : ''}</td><td>{r.checked_in_night2_at ? '✓' : ''}</td></tr>
                ))}</tbody>
              </table>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
