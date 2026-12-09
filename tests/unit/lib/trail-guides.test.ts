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

  it('keeps PCT resupply, water, and camping as separate lists from official sources', () => {
    const pct = getTrailGuide('pct');
    expect(pct).toBeTruthy();
    expect(pct!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|cache:/i);
    const lists = guideListStops(pct!.stops);
    expect(lists.resupply.length).toBe(106);
    for (const list of [lists.resupply, lists.camping, lists.water]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(lists.camping.length).toBeGreaterThanOrEqual(20);
    expect(lists.water.length).toBeGreaterThanOrEqual(80);
    expect(lists.resupply.every((s) => s.mile != null && s.kind === 'resupply')).toBe(true);
    expect(lists.camping.every((s) => s.mile != null && s.kind === 'camping')).toBe(true);
    expect(lists.water.every((s) => s.mile != null && s.kind === 'water')).toBe(true);
    expect(lists.resupply.some((s) => s.name === 'Kennedy Meadows South')).toBe(true);
    expect(lists.camping.some((s) => s.name === 'Six Mile Camp')).toBe(true);
    expect(lists.water.some((s) => /Hat Creek Rim/i.test(s.name))).toBe(true);
    expect(lists.water.some((s) => s.name === 'Barrel Spring')).toBe(true);
    const barrel = lists.water.find((s) => s.name === 'Barrel Spring');
    expect(barrel?.mile).toBeGreaterThan(40);
    expect(barrel?.mile).toBeLessThan(200);
    expect(lists.water.some((s) => /Poison Spring|Terminal Geyser|Hot Spring|Warm Spring/i.test(s.name))).toBe(false);
    expect(lists.water.some((s) => /Scissors|Crabtree|cache/i.test(s.name))).toBe(false);
    expect(lists.water.filter((s) => /USGS GNIS/.test(s.note)).every((s) => /Treat/.test(s.note))).toBe(true);
    const miles = lists.resupply.map((s) => s.mile ?? 0);
    expect(Math.min(...miles)).toBeLessThan(30);
    expect(Math.max(...miles)).toBeGreaterThan(2500);
  });

  it('keeps CDT resupply, water, and camping as separate lists from CDTC sources', () => {
    const cdt = getTrailGuide('cdt');
    expect(cdt).toBeTruthy();
    expect(cdt!.synopsis).not.toMatch(/[—–]|Yogi|Guthook|FarOut|cache:/i);
    const lists = guideListStops(cdt!.stops);
    expect(lists.resupply.length).toBe(37);
    for (const list of [lists.resupply, lists.camping, lists.water]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(list.every((s) => s.mile != null && s.kind === list[0].kind)).toBe(true);
    }
    expect(lists.water.length).toBe(7);
    expect(lists.camping.length).toBeGreaterThan(40);
    expect(lists.resupply.some((s) => s.name === 'Lordsburg')).toBe(true);
    expect(lists.resupply.some((s) => s.name === 'Pie Town')).toBe(true);
    expect(lists.resupply.some((s) => s.name === 'East Glacier Village')).toBe(true);
    expect(lists.water.some((s) => s.name === 'Sheridan Canyon Cache Box')).toBe(true);
    expect(lists.water.some((s) => s.name === 'Bridger Pass Road Cache Box')).toBe(true);
    expect(lists.camping.some((s) => s.name === 'Goat Haunt Shelters')).toBe(true);
    const lordsburg = lists.resupply.find((s) => s.name === 'Lordsburg');
    const east = lists.resupply.find((s) => s.name === 'East Glacier Village');
    expect(lordsburg?.mile).toBeGreaterThan(50);
    expect(lordsburg?.mile).toBeLessThan(250);
    expect(east?.mile).toBeGreaterThan(2800);
    expect(lists.resupply.some((s) => /Yogi|FarOut/i.test(s.note))).toBe(false);
  });

  it('keeps NCT resupply, water, and camping as separate lists from NCTA sources', () => {
    const nct = getTrailGuide('nct');
    expect(nct).toBeTruthy();
    expect(nct!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|cache:/i);
    const lists = guideListStops(nct!.stops);
    expect(lists.resupply.length).toBe(49);
    expect(lists.water.length).toBe(530);
    expect(lists.camping.length).toBe(544);
    for (const list of [lists.resupply, lists.camping, lists.water]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(list.every((s) => s.mile != null && s.kind === list[0].kind)).toBe(true);
    }
    expect(lists.resupply.some((s) => s.name === 'Ely')).toBe(true);
    expect(lists.resupply.some((s) => s.name === 'Lowell')).toBe(true);
    expect(lists.resupply.some((s) => s.name === 'North Creek')).toBe(true);
    expect(lists.water.some((s) => /livestock/i.test(s.name))).toBe(false);
    expect(lists.camping.some((s) => /no overnight/i.test(s.name))).toBe(false);
    expect(lists.water.some((s) => s.name === 'Western terminus')).toBe(false);
    const ely = lists.resupply.find((s) => s.name === 'Ely');
    const solon = lists.resupply.find((s) => s.name === 'Solon Springs');
    const defiance = lists.resupply.find((s) => s.name === 'Defiance');
    const napoleon = lists.resupply.find((s) => s.name === 'Napoleon');
    const milford = lists.resupply.find((s) => s.name === 'Milford');
    const springs = lists.resupply.find((s) => s.name === 'Yellow Springs');
    expect(ely?.mile).toBeLessThan(solon?.mile ?? 0);
    expect(defiance?.mile).toBeLessThan(napoleon?.mile ?? 0);
    expect(milford?.mile).toBeLessThan(springs?.mile ?? 0);
    expect(lists.resupply.find((s) => s.name === 'Lowell')?.note).toMatch(/headquarters/);
    expect(lists.resupply.find((s) => s.name === 'Dayton')?.note).toMatch(/both/);
    expect(lists.camping.find((s) => s.name === "Mac's Kayak Camp")?.note).toMatch(/419-266-5885/);
  });
});
