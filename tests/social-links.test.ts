import { test } from 'node:test';
import assert from 'node:assert/strict';
import { footprint, socialHref, socialLabel } from '../src/lib/social-links';

test("SSOVA's footprint, as Tom gave it", () => {
  const f = footprint({
    web: 'https://www.ssova.com/',
    facebook: 'https://www.facebook.com/ssovabeachvolleyball',
    instagram: 'https://www.instagram.com/ssovabeachvolleyball/',
    tiktok: 'https://www.tiktok.com/@ssovabeachvolleyball',
  });
  assert.deepEqual(
    f.map((l) => [l.name, l.label]),
    [
      ['Website', 'ssova.com'],
      ['Facebook', 'ssovabeachvolleyball'],
      ['Instagram', '@ssovabeachvolleyball'],
      ['TikTok', '@ssovabeachvolleyball'],
    ],
  );
});

test('handles and bare domains become links; blanks drop out', () => {
  assert.equal(socialHref('instagram', '@club'), 'https://www.instagram.com/club');
  assert.equal(socialHref('tiktok', 'club'), 'https://www.tiktok.com/@club');
  assert.equal(socialHref('instagram', 'instagram.com/club'), 'https://instagram.com/club');
  assert.equal(socialHref('web', 'club.org'), 'https://club.org');
  assert.equal(socialHref('web', 'not a site'), null);
  assert.deepEqual(footprint({ web: '', facebook: null }), []);
  assert.equal(socialLabel('tiktok', 'https://www.tiktok.com/@club'), '@club');
});
