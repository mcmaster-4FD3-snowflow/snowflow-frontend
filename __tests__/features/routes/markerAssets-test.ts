import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const markersDir = join(__dirname, '..', '..', '..', 'assets', 'images', 'markers');

test.each(['job-current', 'job-selected', 'job-other', 'depot'])(
  '%s marker has correct 1x through 4x resolutions and a scalable vector version',
  (name) => {
    for (let scale = 1; scale <= 4; scale++) {
      const suffix = scale === 1 ? '' : `@${scale}x`;
      const image = readFileSync(join(markersDir, `${name}${suffix}.png`));
      expect(image.subarray(1, 4).toString()).toBe('PNG');
      expect(image.readUInt32BE(16)).toBe(40 * scale);
      expect(image.readUInt32BE(20)).toBe(52 * scale);
    }
    const svg = readFileSync(join(markersDir, `${name}.svg`), 'utf8');
    expect(svg).toMatch(/viewBox="0 0 40 52"/);
    expect(svg).toMatch(/<path/);
  }
);

test.each([
  ['job-current', '#6246F5'],
  ['job-selected', '#6246F5'],
  ['job-other', '#374151'],
])('%s marker vector uses %s', (name, color) => {
  expect(readFileSync(join(markersDir, `${name}.svg`), 'utf8')).toContain(color);
});
