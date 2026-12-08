import { describe, expect, it } from 'vitest';
import { LONG_TRAILS } from '@/lib/long-trails';
import { getTrailGuide, hasTrailGuide } from '@/lib/trail-guides';

describe('trail guides', () => {
  it('has a guide with an official source for every catalog trail', () => {
    const missing = LONG_TRAILS.filter((trail) => !hasTrailGuide(trail.id)).map((trail) => trail.id);
    expect(missing).toEqual([]);

    for (const trail of LONG_TRAILS) {
      const guide = getTrailGuide(trail.id);
      expect(guide?.stops.length, trail.id).toBeGreaterThanOrEqual(2);
      expect(guide?.sourceUrl, trail.id).toMatch(/^https:\/\//);
      expect(guide?.sourceName, trail.id).toBeTruthy();
    }
  });
});
