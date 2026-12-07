'use client';

import { useOptimistic, useTransition } from 'react';
import { toggleFollow } from '@/app/organizers/actions';

/**
 * Follow an organizer. The count is shown because it is a real number we
 * measure -- the same kind of signal as "47 players saved this", and the
 * one organizers told Tom they want to see grow.
 */
export function FollowButton({
  organizerId,
  slug,
  following,
  count,
}: {
  organizerId: string;
  slug: string;
  following: boolean;
  count: number;
}) {
  const [pending, start] = useTransition();
  const [state, setState] = useOptimistic({ following, count });

  const flip = () =>
    start(async () => {
      const next = !state.following;
      setState({ following: next, count: state.count + (next ? 1 : -1) });
      await toggleFollow(organizerId, next, slug);
    });

  return (
    <button
      type="button"
      onClick={flip}
      disabled={pending}
      aria-pressed={state.following}
      className={state.following ? 'btn-ghost' : 'btn-primary'}
    >
      {state.following ? '✓ Following' : '+ Follow'}
      {state.count > 0 && <span className="ml-2 opacity-70">{state.count}</span>}
    </button>
  );
}
