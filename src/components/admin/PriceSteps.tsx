'use client';

/**
 * Earlier prices for an event (038, Tom 8 Dec 2026): "Early bird $100 per
 * team if registered by 12/12, $125 by 12/19, then $150." The Entry fee
 * box above holds the regular price; each row here is a cheaper price and
 * the last day it applies. The site shows whichever applies today.
 */

export interface PriceStepInput {
  label: string;
  /** Dollars as typed, e.g. "100" or "46.50". */
  price: string;
  /** "YYYY-MM-DD": the last day this price applies. */
  ends_on: string;
}

const LABELS = ['Super early bird', 'Early bird', 'Price increase 1', 'Price increase 2'];

export function priceStepsJson(steps: PriceStepInput[]): string {
  return JSON.stringify(
    steps
      .filter((s) => s.price.trim() || s.ends_on)
      .map((s) => {
        const n = Number(s.price.replace(/[$,\s]/g, ''));
        return {
          label: s.label.trim() || null,
          price_cents: s.price.trim() && Number.isFinite(n) ? Math.round(n * 100) : null,
          ends_on: s.ends_on || null,
        };
      }),
  );
}

export function PriceSteps({
  steps,
  onChange,
  startsOn,
  basis,
  error,
}: {
  steps: PriceStepInput[];
  onChange: (next: PriceStepInput[]) => void;
  startsOn: string;
  basis: string;
  error?: string;
}) {
  const update = (i: number, patch: Partial<PriceStepInput>) =>
    onChange(steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const remove = (i: number) => onChange(steps.filter((_, j) => j !== i));
  const add = () =>
    onChange([...steps, { label: steps.length ? '' : 'Early bird', price: '', ends_on: '' }]);
  const per = basis === 'per_team' ? 'per team' : 'per player';

  return (
    <fieldset className="sm:col-span-2">
      <legend className="label">Entry fee schedule</legend>
      <p className="mb-2 text-xs text-[color:var(--muted)]">
        {steps.length
          ? `Entry fee above is the regular price, after the last date here. Players always see today’s price.`
          : 'Early bird or other lower prices before a date? Add each one; the price players see changes by itself.'}
      </p>

      {steps.length > 0 && (
        <ul className="mb-2 space-y-2">
          {steps.map((s, i) => (
            <li key={i} className="grid grid-cols-[1fr_7rem_10rem_auto] items-center gap-2 max-sm:grid-cols-2">
              <input
                aria-label={`Name of price ${i + 1}`}
                list="price-step-labels"
                value={s.label}
                onChange={(e) => update(i, { label: e.target.value })}
                placeholder="Early bird"
                maxLength={60}
                className="field"
              />
              <div className="relative">
                <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--muted)]">$</span>
                <input
                  aria-label={`Price ${i + 1} (${per})`}
                  value={s.price}
                  onChange={(e) => update(i, { price: e.target.value })}
                  onBlur={(e) => {
                    const n = Number(e.target.value.replace(/[$,\s]/g, ''));
                    if (e.target.value.trim() && Number.isFinite(n) && n >= 0) update(i, { price: n.toFixed(2) });
                  }}
                  inputMode="decimal"
                  placeholder="0.00"
                  className="field !pl-7 tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[color:var(--muted)]">
                <span className="shrink-0">by</span>
                <input
                  type="date"
                  aria-label={`Registered by, price ${i + 1}`}
                  value={s.ends_on}
                  max={startsOn || undefined}
                  onChange={(e) => update(i, { ends_on: e.target.value })}
                  className="field"
                />
              </label>
              <button type="button" onClick={() => remove(i)} className="btn-ghost text-xs" aria-label={`Remove price ${i + 1}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <datalist id="price-step-labels">
        {LABELS.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>

      <button type="button" onClick={add} className="btn-ghost text-sm">
        + Add {steps.length ? 'another' : 'an earlier'} price
      </button>
      {error && <p className="t-mono mt-2 text-[10px] uppercase tracking-wider text-[color:var(--coral-ink)]">{error}</p>}
      <input type="hidden" name="price_tiers" value={priceStepsJson(steps)} />
    </fieldset>
  );
}
