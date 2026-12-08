import { ImageResponse } from 'next/og';

/**
 * The COMPETE wordmark as a PNG, for the top of every email (Tom, 7 Dec
 * 2026: "Where's the company logo?").
 *
 * Email can't use the site's CSS: most mail apps (Gmail above all) ignore
 * web fonts and strip text-shadow, so the extruded Titan One lettering only
 * survives as a picture. It is drawn here from the same font and the same
 * four colour planes as `.t-3d`, so it can't drift from the site.
 *
 * Drawn at 3x and shown at 240 x 60 in the email, so it stays sharp on a
 * phone. Titan One is SIL Open Font License, which allows this.
 */
export const runtime = 'edge';

const font = fetch(new URL('./titan-one.woff', import.meta.url)).then((r) => r.arrayBuffer());

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0b0711',
        }}
      >
        <div
          style={{
            fontFamily: 'Titan One',
            fontSize: 112,
            color: '#f7f2ea',
            letterSpacing: 2,
            textShadow:
              '3px 3px 0 #0b0711, 7px 7px 0 #b14aff, 12px 12px 0 #ff7a1a, 17px 17px 0 #22c8ff',
          }}
        >
          COMPETE
        </div>
      </div>
    ),
    {
      width: 720,
      height: 180,
      fonts: [{ name: 'Titan One', data: await font, weight: 400, style: 'normal' }],
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' },
    },
  );
}
