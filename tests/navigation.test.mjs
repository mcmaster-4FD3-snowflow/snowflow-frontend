import assert from 'node:assert/strict';
import test from 'node:test';

import { getNavigationUrl } from '../src/features/routes/routeMap.ts';

const destination = { latitude: 43.2557, longitude: -79.8711 };

test('opens platform-appropriate driving directions to the selected destination', () => {
  assert.equal(getNavigationUrl(destination, 'ios'), 'https://maps.apple.com/?daddr=43.2557,-79.8711&dirflg=d');
  assert.equal(getNavigationUrl(destination, 'android'), 'google.navigation:q=43.2557,-79.8711&mode=d');
  assert.equal(
    getNavigationUrl(destination, 'web'),
    'https://www.google.com/maps/dir/?api=1&destination=43.2557,-79.8711&travelmode=driving'
  );
});

test('does not invent an origin or reject valid zero coordinates', () => {
  const url = getNavigationUrl({ latitude: 0, longitude: 0 }, 'web');
  assert.match(url, /destination=0,0/);
  assert.doesNotMatch(url, /origin/);
});

test('rejects invalid destinations instead of launching navigation', () => {
  for (const point of [
    { latitude: NaN, longitude: 0 },
    { latitude: 0, longitude: Infinity },
    { latitude: 91, longitude: 0 },
    { latitude: 0, longitude: -181 },
  ]) {
    assert.throws(() => getNavigationUrl(point, 'android'), /invalid location/);
  }
});
