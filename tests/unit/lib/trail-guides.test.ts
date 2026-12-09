import { describe, expect, it } from 'vitest';
import { LONG_TRAILS } from '@/lib/long-trails';
import { getTrailGuide, guideListStops, hasTrailGuide } from '@/lib/trail-guides';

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

  it('keeps AT resupply, water, and camping as separate lists from official sources', () => {
    const at = getTrailGuide('at');
    expect(at).toBeTruthy();
    const lists = guideListStops(at!.stops);
    const resupplyIds = new Set(lists.resupply.map((s) => s.id));
    expect(lists.resupply.length).toBeGreaterThan(10);
    expect(lists.camping.length).toBeGreaterThan(100);
    expect(lists.water.length).toBeGreaterThan(100);
    expect(lists.camping.some((s) => /Partnership Shelter/i.test(s.name))).toBe(true);
    expect(lists.camping.every((s) => s.mile != null)).toBe(true);
    expect(lists.water.every((s) => s.mile != null)).toBe(true);
    expect(lists.water.every((s) => !resupplyIds.has(s.id))).toBe(true);
    expect(lists.camping.every((s) => s.kind !== 'resupply')).toBe(true);
  });
});
