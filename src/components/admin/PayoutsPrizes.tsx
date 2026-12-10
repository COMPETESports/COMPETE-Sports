'use client';

/**
 * Payouts and prizes on the event form (039, Tom 10 Dec 2026), laid out
 * like the price schedule. Payouts: pick a bracket from the event's own
 * brackets, give its share of the pot, then split it by place. Prizes:
 * what's given (backpack, volleyball, merch) and to which bracket.
 *
 * The bracket list is built from the brackets chosen in "Who can play",
 * so it fills in as those are added. A bracket removed later keeps its
 * label here (shown as "no longer a bracket") rather than vanishing.
 */

import { useMemo, useState } from 'react';
import type { BracketGroup, DivisionOption, FormatOption, SubFormatOption } from './BracketBuilder';
import {
  dollarsToCents,
  money,
  ordinal,
  payoutsFromInput,
  prizesFromInput,
  totalPot,
  type PayoutInput,
  type PrizeInput,
} from '@/lib/payouts';

const GENDER: Record<string, string> = {
  mens: "Men's",
  womens: "Women's",
  coed: 'Co-ed',
  reverse_coed: 'Reverse Co-ed',
};
const SIZE: Record<number, string> = { 2: 'Doubles', 3: 'Triples', 4: 'Quads', 6: 'Sixes' };

/** "Men's Doubles · Open", "Co-ed Quads – Gender-blind · BB": one per division of each bracket. */
export function bracketLabels(
  groups: BracketGroup[],
  formats: FormatOption[],
  subFormats: SubFormatOption[],
  divisions: DivisionOption[],
): string[] {
  const out: string[] = [];
  for (const g of groups) {
    const f = formats.find((x) => x.slug === g.format);
    const base = f
      ? [GENDER[f.gender], (f.team_size !== null && SIZE[f.team_size]) || f.name].filter(Boolean).join(' ')
      : g.format;
    const sub = g.subFormat ? subFormats.find((s) => s.slug === g.subFormat)?.name : null;
    const head = sub ? `${base} – ${sub}` : base;
    if (!g.divisions.length) out.push(head);
    for (const d of g.divisions) out.push(`${head} · ${divisions.find((x) => x.slug === d)?.name ?? d}`);
  }
  return [...new Set(out)];
}

export function PayoutsPrizes({
  payouts,
  prizes,
  onPayouts,
  onPrizes,
  brackets,
  error,
}: {
  payouts: PayoutInput[];
  prizes: PrizeInput[];
  onPayouts: (next: PayoutInput[]) => void;
  onPrizes: (next: PrizeInput[]) => void;
  brackets: string[];
  error?: string;
}) {
  const stored = useMemo(() => payoutsFromInput(payouts), [payouts]);
  const assigned = totalPot(stored);
  // The organizer's total pot (Tom, 10 Dec): a calculator only, not saved.
  // What players see is the sum of the brackets, so nothing unassigned is
  // ever shown as prize money. Opens at the saved total when editing.
  const [potText, setPotText] = useState(() => (assigned ? (assigned / 100).toFixed(2) : ''));
  const pot = dollarsToCents(potText);
  const left = pot === null ? null : pot - assigned;

  const setPayout = (i: number, patch: Partial<PayoutInput>) =>
    onPayouts(payouts.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const dropPlace = (i: number, k: number) =>
    setPayout(i, { places: payouts[i].places.filter((_, j) => j !== k) });
  const setPlace = (i: number, k: number, value: string) => {
    const places = [...payouts[i].places];
    places[k] = value;
    setPayout(i, { places });
  };
  const setPrize = (i: number, patch: Partial<PrizeInput>) =>
    onPrizes(prizes.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  const unused = brackets.filter((b) => !payouts.some((p) => p.bracket === b));

  return (
    <>
      <fieldset className="sm:col-span-2">
        <legend className="label">Payouts (cash)</legend>
        <p className="mb-2 text-xs text-[color:var(--muted)]">
          {brackets.length
            ? 'Enter the total pot, then give each bracket its share and split it by place. The pot counts down as you go.'
            : 'Add the brackets under “Who can play” first; they appear here to choose from.'}
        </p>

        <div className="mb-3 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
            Total pot
            <Money label="Total pot" value={potText} onChange={setPotText} placeholder="1,000.00" />
          </label>
          {left !== null && (
            <span
              className={`t-mono text-sm ${
                left < 0 ? 'text-[color:var(--coral-ink)]' : left === 0 ? 'text-[color:var(--surf-ink)]' : 'text-[color:var(--ink)]'
              }`}
            >
              {left === 0
                ? '✓ All of it assigned'
                : left > 0
                  ? `${money(left)} left to assign`
                  : `${money(-left)} over the pot`}
            </span>
          )}
        </div>

        {payouts.length > 0 && (
          <ul className="mb-2 space-y-3">
            {payouts.map((p, i) => {
              const amount = dollarsToCents(p.amount);
              const split = p.places.reduce((s, x) => s + (dollarsToCents(x) ?? 0), 0);
              const over = amount !== null && split > amount;
              const places = p.places.length ? p.places : [''];
              const gone = p.bracket && !brackets.includes(p.bracket);
              return (
                <li key={i} className="border border-[color:var(--line)] p-3">
                  <div className="grid grid-cols-[1fr_8rem_auto] items-center gap-2 max-sm:grid-cols-[1fr_auto]">
                    <select
                      aria-label={`Bracket for payout ${i + 1}`}
                      value={p.bracket}
                      onChange={(e) => setPayout(i, { bracket: e.target.value })}
                      className="field max-sm:col-span-2"
                    >
                      <option value="">Whole event (any bracket)</option>
                      {gone && <option value={p.bracket}>{p.bracket} (no longer a bracket)</option>}
                      {brackets.map((b) => (
                        <option key={b} value={b} disabled={b !== p.bracket && !unused.includes(b)}>
                          {b}
                        </option>
                      ))}
                    </select>
                    <Money
                      label={`Pool for payout ${i + 1}`}
                      value={p.amount}
                      placeholder={split ? (split / 100).toFixed(2) : 'Pool'}
                      onChange={(amount) => setPayout(i, { amount })}
                    />
                    <button
                      type="button"
                      onClick={() => onPayouts(payouts.filter((_, j) => j !== i))}
                      className="t-mono text-[11px] uppercase tracking-wider text-[color:var(--faint)] hover:text-[color:var(--coral-ink)]"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {places.map((x, k) => (
                      <span key={k} className="flex items-center gap-1.5 text-xs text-[color:var(--muted)]">
                        <label className="flex items-center gap-1.5">
                          {ordinal(k + 1)}
                          <Money label={`${ordinal(k + 1)} place, payout ${i + 1}`} value={x} onChange={(v) => setPlace(i, k, v)} small />
                        </label>
                        {/* Any place after 1st can be taken off (Tom, 10 Dec);
                            the places after it move up one. */}
                        {k > 0 && (
                          <button
                            type="button"
                            onClick={() => dropPlace(i, k)}
                            aria-label={`Remove ${ordinal(k + 1)} place from payout ${i + 1}`}
                            className="px-1 text-base leading-none text-[color:var(--faint)] hover:text-[color:var(--coral-ink)]"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                    {places.length < 8 && (
                      <button
                        type="button"
                        onClick={() => setPayout(i, { places: [...places, ''] })}
                        className="t-mono text-[11px] uppercase tracking-wider text-[color:var(--faint)] hover:text-[color:var(--surf-ink)]"
                      >
                        + {ordinal(places.length + 1)} place
                      </button>
                    )}
                  </div>
                  {over && (
                    <p className="t-mono mt-1 text-[10px] uppercase tracking-wider text-[color:var(--coral-ink)]">
                      Places add up to {money(split)}, more than the {money(amount)} pool
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onPayouts([...payouts, { bracket: unused[0] ?? '', amount: '', places: ['', ''] }])}
            className="btn-ghost text-sm"
          >
            + Add {payouts.length ? 'another' : 'a'} payout
          </button>
          {assigned > 0 && (
            <span className="t-mono text-sm text-[color:var(--ink)]">
              Assigned <b>{money(assigned)}</b>
            </span>
          )}
        </div>
        {error && <p className="t-mono mt-2 text-[10px] uppercase tracking-wider text-[color:var(--coral-ink)]">{error}</p>}
        <input type="hidden" name="payouts" value={JSON.stringify(stored)} />
      </fieldset>

      <fieldset className="sm:col-span-2">
        <legend className="label">Prizes (not cash)</legend>
        <p className="mb-2 text-xs text-[color:var(--muted)]">
          What’s given, and to whom: “Backpacks for 1st place”, “Wilson ball for every finalist”.
        </p>
        {prizes.length > 0 && (
          <ul className="mb-2 space-y-2">
            {prizes.map((p, i) => (
              <li key={i} className="grid grid-cols-[14rem_1fr_auto] items-center gap-2 max-sm:grid-cols-1">
                <select
                  aria-label={`Bracket for prize ${i + 1}`}
                  value={p.bracket}
                  onChange={(e) => setPrize(i, { bracket: e.target.value })}
                  className="field"
                >
                  <option value="">Whole event</option>
                  {p.bracket && !brackets.includes(p.bracket) && (
                    <option value={p.bracket}>{p.bracket} (no longer a bracket)</option>
                  )}
                  {brackets.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <input
                  aria-label={`Prize ${i + 1}`}
                  value={p.description}
                  onChange={(e) => setPrize(i, { description: e.target.value })}
                  placeholder="Backpacks for 1st, volleyball for 2nd"
                  maxLength={200}
                  className="field"
                />
                <button
                  type="button"
                  onClick={() => onPrizes(prizes.filter((_, j) => j !== i))}
                  className="t-mono text-[11px] uppercase tracking-wider text-[color:var(--faint)] hover:text-[color:var(--coral-ink)]"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={() => onPrizes([...prizes, { bracket: '', description: '' }])} className="btn-ghost text-sm">
          + Add {prizes.length ? 'another' : 'a'} prize
        </button>
        <input type="hidden" name="prizes" value={JSON.stringify(prizesFromInput(prizes))} />
      </fieldset>
    </>
  );
}

function Money({
  label,
  value,
  onChange,
  placeholder,
  small,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  small?: boolean;
}) {
  return (
    <span className={`relative ${small ? 'w-24' : ''}`}>
      <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--muted)]">
        $
      </span>
      <input
        aria-label={label}
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => {
          const c = dollarsToCents(e.target.value);
          if (c !== null) onChange((c / 100).toFixed(2));
        }}
        className={`field !pl-7 tabular-nums ${small ? '!py-1 text-sm' : ''}`}
      />
    </span>
  );
}
