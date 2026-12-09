'use client';

import { useState } from 'react';
import { MAP_VIEWBOX, US_STATES } from '@/lib/us-states';
import { BUCKETS, EMPTY_STEP, dormantStep, stepFor } from '@/lib/map-scale';
import { MAP_REGIONS } from '@/lib/map-regions';
import type { StateCount } from '@/lib/queries';

/**
 * The US map: homepage and Communities.
 *
 * Each state with anything to show is a real link, so the map works
 * without JavaScript, is crawlable, and is reachable by keyboard in one
 * tab sequence. JavaScript only adds the hover card.
 *
 * Rebuilt 10 Nov 2026 to Tom's brief:
 * - The ranked state list beside the map is GONE, so the map gets the
 *   full width. The list was the answer to a choropleth flattering big
 *   empty states -- Rhode Island can out-play Montana and still look like
 *   nothing. What covers that now: every state with events prints its
 *   count, hover and keyboard focus name it, and clicking it shows the
 *   events themselves.
 * - States are coloured by REGION, brightening with event count. See
 *   map-scale.ts for the palette and its measured contrast.
 * - On the homepage the counts follow the filters, and a state links to
 *   its events as cards (`linkQuery`). Communities keeps its venue map.
 */
export function StateMap({
  sport,
  counts,
  linkQuery,
  filtered = false,
  showLegend = true,
}: {
  sport: string;
  counts: StateCount[];
  /**
   * When set, a state links to /events?state=XX plus this query -- the
   * homepage's filters, carried through so the cards match the number
   * that was on the map. When absent, it links to the Communities page.
   */
  linkQuery?: string;
  /** Filters are applied, so "nothing here" means "nothing that matches". */
  filtered?: boolean;
  /** The homepage hides the region and shade key (Tom, 19 Nov); Communities keeps it. */
  showLegend?: boolean;
}) {
  const [active, setActive] = useState<string | null>(null);

  const byState = new Map(counts.map((c) => [c.state, c]));
  const href = (code: string) =>
    linkQuery !== undefined
      ? `/events?state=${code}${linkQuery ? `&${linkQuery}` : ''}`
      : `/communities/${sport}/${code.toLowerCase()}`;

  const describe = (upcoming: number, total: number): string => {
    if (upcoming > 0)
      return `${upcoming} ${filtered ? 'matching' : 'upcoming'} ${upcoming === 1 ? 'event' : 'events'}`;
    if (total > 0) return filtered ? 'no events match your filters' : 'no events scheduled right now';
    return 'no events listed';
  };

  const activeCount = active ? byState.get(active) : undefined;
  const activeName = active ? US_STATES.find((s) => s.code === active)?.name : undefined;

  return (
    <div>
      <div className="panel relative p-2 sm:p-4">
        <svg
          viewBox={VIEWBOX}
          className="h-auto w-full"
          role="group"
          aria-label={`Map of the United States. Select a state to see its ${sport} events.`}
        >
          {US_STATES.map((shape) => {
            const count = byState.get(shape.code);
            const upcoming = count?.upcoming ?? 0;
            const total = count?.total ?? 0;
            const step = stepFor(upcoming, total, shape.code);
            const isActive = active === shape.code;
            // A state with matches links to them. One with a scene but no
            // matches still links on Communities (its venue page has
            // history); on the homepage it would only open an empty list.
            const linked = linkQuery !== undefined ? upcoming > 0 : total > 0;

            const shapeEl = (
              <path
                d={shape.d}
                fill={step.fill}
                stroke={isActive ? '#ffffff' : step.stroke}
                strokeWidth={isActive ? 2 : step.strokeWidth}
                strokeLinejoin="round"
                className="transition-[fill,stroke] duration-100"
              />
            );

            if (!linked) {
              return (
                <g key={shape.code} aria-hidden>
                  {shapeEl}
                </g>
              );
            }

            return (
              <a
                key={shape.code}
                href={href(shape.code)}
                aria-label={`${shape.name} — ${describe(upcoming, total)}`}
                onMouseEnter={() => setActive(shape.code)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(shape.code)}
                onBlur={() => setActive(null)}
                className="cursor-pointer outline-none [&:focus-visible>path]:stroke-[3] [&:focus-visible>path]:stroke-white"
              >
                {shapeEl}
                <title>{`${shape.name} — ${describe(upcoming, total)}`}</title>
              </a>
            );
          })}

          {/* Counts, white, at the centre of each state (Tom, 9 Dec 2026).
              LABEL_AT moves a few labels whose
              geometric centre falls in water or on a thin edge. */}
          {US_STATES.map((shape) => {
            const count = byState.get(shape.code);
            if (!count || count.upcoming === 0 || shape.small) return null;
            const [x, y] = LABEL_AT[shape.code] ?? [shape.cx, shape.cy];
            return (
              <text
                key={`label-${shape.code}`}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                className="pointer-events-none t-mono"
                fontSize={14}
                fontWeight={600}
                fill="#ffffff"
                // A thin, half-transparent edge rather than the bold outline
                // (Tom, 9 Dec: that looked goofy). Without any edge, white
                // vanishes on the lemon Midwest fills.
                stroke="rgba(11,7,17,0.55)"
                strokeWidth={2.5}
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {count.upcoming}
              </text>
            );
          })}

          {/* The small north-east states can't hold a number, so theirs sit
              in a column out in the Atlantic, each tied to its state by a
              leader line. Each one is a link with the same hover card. */}
          {callouts(counts).map((c) => (
            <a
              key={`callout-${c.code}`}
              href={href(c.code)}
              aria-label={`${c.name} — ${describe(c.upcoming, c.total)}`}
              onMouseEnter={() => setActive(c.code)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(c.code)}
              onBlur={() => setActive(null)}
              className="cursor-pointer outline-none"
            >
              <line
                x1={c.cx}
                y1={c.cy}
                x2={CALLOUT_X - 4}
                y2={c.y}
                stroke={active === c.code ? '#ffffff' : 'var(--muted)'}
                strokeWidth={1}
              />
              <circle cx={c.cx} cy={c.cy} r={2} fill="#ffffff" />
              <text
                x={CALLOUT_X}
                y={c.y}
                dominantBaseline="central"
                className="t-mono"
                fontSize={12}
                fontWeight={600}
                fill="#ffffff"
              >
                <tspan fill={active === c.code ? '#ffffff' : 'var(--muted)'}>{c.code}</tspan> {c.upcoming}
              </text>
            </a>
          ))}
        </svg>

        {/* Hover card. Pinned rather than following the cursor, so it
            never covers the state being read. */}
        {activeCount && activeName && (
          <div
            role="status"
            className="pointer-events-none absolute left-4 top-4 border-2 border-[color:var(--surf-ink)] bg-[color:var(--surface)] px-3 py-2"
          >
            <p className="t-head text-sm">{activeName}</p>
            <p className="t-mono mt-0.5 text-[11px] text-[color:var(--surf-ink)]">
              {describe(activeCount.upcoming, activeCount.total)}
            </p>
            {activeCount.organizers > 0 && (
              <p className="t-mono text-[10px] text-[color:var(--faint)]">
                {activeCount.organizers} {activeCount.organizers === 1 ? 'organizer' : 'organizers'}
              </p>
            )}
          </div>
        )}
      </div>

      {showLegend && <Legend filtered={filtered} />}
    </div>
  );
}

/**
 * The map's own frame, widened to the right of MAP_VIEWBOX so the
 * north-east callouts have room. Only the width grows; every coordinate
 * (venues included) stays in the same space.
 */
const [, , VB_W, VB_H] = MAP_VIEWBOX.split(' ').map(Number);
const VIEWBOX = `0 0 ${VB_W + 45} ${VB_H}`;
const CALLOUT_X = VB_W - 5;

/** Label spots for states whose geometric centre reads badly. */
const LABEL_AT: Record<string, [number, number]> = {
  MI: [688, 205], // lower peninsula, not Lake Michigan
  FL: [790, 520], // the peninsula, not the panhandle's pull into the Gulf
  LA: [560, 470],
  KY: [700, 318],
  VA: [812, 300],
  ID: [196, 170],
  HI: [300, 560],
};

/** Callout rows for the small states that have events, spaced apart. */
function callouts(counts: StateCount[]) {
  const byCode = new Map(counts.map((c) => [c.state, c]));
  const rows = US_STATES.filter((s) => s.small && (byCode.get(s.code)?.upcoming ?? 0) > 0)
    .sort((a, b) => a.cy - b.cy)
    .map((s) => ({ ...s, ...byCode.get(s.code)!, y: 0 }));
  let prev = 150;
  for (const r of rows) {
    r.y = Math.max(r.cy, prev + 17);
    prev = r.y;
  }
  return rows;
}

/**
 * Two rows: which colour is which region, then what the shades mean.
 * The shade row is drawn in one region's ramp only as an example -- the
 * same four steps apply in every colour.
 */
function Legend({ filtered }: { filtered: boolean }) {
  const sample = MAP_REGIONS.find((r) => r.slug === 'midwest') ?? MAP_REGIONS[0];
  const dormant = dormantStep(sample);
  return (
    <div className="mt-3 space-y-2">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Regions">
        {MAP_REGIONS.map((r) => (
          <li key={r.slug} className="flex items-center gap-1.5">
            <span aria-hidden className="h-3 w-3" style={{ background: r.ramp[0] }} />
            <span className="t-mono text-[10px] uppercase tracking-wider text-[color:var(--muted)]">
              {r.name}
            </span>
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Shades">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-3 w-3 border"
            style={{ background: EMPTY_STEP.fill, borderColor: EMPTY_STEP.stroke }}
          />
          <span className="t-mono text-[10px] uppercase tracking-wider text-[color:var(--faint)]">
            {EMPTY_STEP.label}
          </span>
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-3 w-3 border-2"
            style={{ background: dormant.fill, borderColor: dormant.stroke }}
          />
          <span className="t-mono text-[10px] uppercase tracking-wider text-[color:var(--faint)]">
            {filtered ? 'Events here, none match' : 'Community here, nothing scheduled'}
          </span>
        </li>
        {[...BUCKETS].reverse().map((b, i) => (
          <li key={b.label} className="flex items-center gap-1.5">
            <span aria-hidden className="h-3 w-3" style={{ background: sample.ramp[i] }} />
            <span className="t-mono text-[10px] uppercase tracking-wider text-[color:var(--faint)]">
              {b.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
