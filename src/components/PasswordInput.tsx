'use client';

import { useState, type InputHTMLAttributes } from 'react';

/**
 * A password box with a Show / Hide button (Tom, 7 Dec 2026) -- usually
 * called a "password visibility toggle". Typing a password you can't see
 * is the commonest cause of a failed sign-up on a phone.
 *
 * The button is a word, not an eye icon: it says what it will do, and it
 * needs no icon library. It is type="button" so pressing it never submits
 * the form, and it does not take a Tab stop away from the field order.
 */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [shown, setShown] = useState(false);
  const { className = 'field', id, ...rest } = props;
  return (
    <div className="relative">
      <input
        {...rest}
        id={id}
        type={shown ? 'text' : 'password'}
        className={`${className} !pr-20`}
        // Browsers and password managers still treat it as a password field
        // while it is shown.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-controls={id}
        aria-pressed={shown}
        aria-label={shown ? 'Hide password' : 'Show password'}
        className="t-mono absolute inset-y-0 right-0 flex items-center px-4 text-[11px] uppercase tracking-[0.12em] text-[color:var(--muted)] hover:text-[color:var(--ink)]"
      >
        {shown ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}
