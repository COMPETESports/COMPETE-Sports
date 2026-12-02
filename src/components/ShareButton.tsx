'use client';

import { useState } from 'react';

/**
 * "Share" on an event page (Tom, 1 Dec).
 *
 * On a phone it opens the native share sheet — Messages, WhatsApp, the
 * group chat where the team is actually being put together. On a computer
 * it copies the link and says so.
 *
 * Why not "use navigator.share whenever it exists": desktop Safari and
 * Chrome on Windows/macOS also have it, and there it opens a small system
 * panel most people have never seen, when what they wanted was the link
 * in their clipboard. So the share sheet is used only on a touch screen
 * (`pointer: coarse`), which is the thing that actually separates "phone"
 * from "computer" here.
 *
 * The link preview people see in the chat (title + picture) is the page's
 * Open Graph data, already built — this only hands over the URL.
 */
export function ShareButton({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function share() {
    const touch = window.matchMedia?.('(pointer: coarse)').matches;
    if (touch && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        // Closing the sheet without picking an app is an AbortError, not a
        // failure — do nothing. Anything else falls through to copying.
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    if (await copyText(url)) {
      setFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      setFailed(true);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={share} className="btn-ghost">
        {copied ? 'Link copied ✓' : 'Share'}
      </button>
      {/* Announced to screen readers; the visible change is on the button. */}
      <span className="sr-only" aria-live="polite">
        {copied ? 'Link copied' : ''}
      </span>
      {failed && (
        // Rare (clipboard blocked by the browser). Show the link so it can
        // still be copied by hand rather than failing silently.
        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Event link"
          className="field w-64 text-sm"
        />
      )}
    </span>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or a page not served over https: the old way.
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
