import { money, ordinal, totalPot, type Payout, type Prize } from '@/lib/payouts';

/**
 * Payouts and prizes on the event page (039, Tom 10 Dec 2026), set out like
 * the price schedule: bracket on the left with its split by place beneath,
 * its pool on the right, every amount with cents so the column lines up.
 * The old free-text "payout notes" sits under them.
 */
export function PayoutTable({ payouts, prizes, notes }: { payouts: Payout[]; prizes: Prize[]; notes: string | null }) {
  if (!payouts.length && !prizes.length && !notes) return null;
  const pot = totalPot(payouts);

  return (
    <div className="panel p-5">
      {payouts.length > 0 && (
        <>
          <p className="t-kicker text-[color:var(--muted)]">Payouts</p>
          <p className="t-mono mt-1 text-2xl font-bold text-[color:var(--ink)]">
            {money(pot)} <span className="text-sm font-normal text-[color:var(--muted)]">total pot</span>
          </p>
          <ul className="mt-3 space-y-1 text-sm">
            {payouts.map((p, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-[color:var(--ink)]">
                <span className="min-w-0">
                  <span className="font-semibold">{p.bracket_label ?? 'All brackets'}</span>
                  {p.places.length > 0 && (
                    <span className="t-mono block text-xs text-[color:var(--muted)]">
                      {p.places.map((x) => `${ordinal(x.place)} ${money(x.amount_cents)}`).join(' · ')}
                    </span>
                  )}
                </span>
                <span className="t-mono shrink-0 tabular-nums">{money(p.amount_cents)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {prizes.length > 0 && (
        <div className={payouts.length ? 'mt-4 border-t-2 border-[color:var(--line)] pt-4' : ''}>
          <p className="t-kicker text-[color:var(--muted)]">Prizes</p>
          <ul className="mt-2 space-y-1.5 text-sm text-[color:var(--ink)]">
            {prizes.map((p, i) => (
              <li key={i} className="px-2">
                {p.bracket_label && <span className="font-semibold">{p.bracket_label}: </span>}
                {p.description}
              </li>
            ))}
          </ul>
        </div>
      )}

      {notes && (
        <p className={`text-sm text-[color:var(--ink)] ${payouts.length || prizes.length ? 'mt-3 px-2 text-xs text-[color:var(--muted)]' : ''}`}>
          {!payouts.length && !prizes.length && <span className="t-kicker mb-1 block text-[color:var(--muted)]">Payout / prizes</span>}
          {notes}
        </p>
      )}
    </div>
  );
}
