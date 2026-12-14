import { describe, expect, it } from 'vitest';
import { LONG_TRAILS } from '@/lib/long-trails';
import { getTrailGuide, guideListCategory, guideListStops, hasTrailGuide } from '@/lib/trail-guides';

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

  it('keeps Florida Trail resupply, water, and camping as separate lists from Forest Service sources', () => {
    const ft = getTrailGuide('ft');
    expect(ft).toBeTruthy();
    expect(ft!.synopsis).not.toMatch(/[—–]/);
    const lists = guideListStops(ft!.stops);
    expect(lists.resupply.length).toBe(17);
    expect(lists.water.length).toBe(88);
    expect(lists.camping.length).toBe(175);
    for (const list of [lists.resupply, lists.camping, lists.water]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(list.every((s) => s.mile != null && s.kind === list[0].kind)).toBe(true);
    }
    const highlights = ft!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(lists.resupply.some((s) => s.name === 'Clewiston')).toBe(true);
    expect(lists.resupply.some((s) => s.name === 'DeFuniak Springs')).toBe(true);
    expect(lists.water.find((s) => s.name === 'Yates Marsh South Camp')?.note).toMatch(/Pitcher pump/);
    expect(lists.water.find((s) => s.name === 'Sulphur Campsite')?.note).toMatch(/Shartooth Spring/);
    expect(lists.water.find((s) => s.name === 'Carpenter Camp')?.note).toMatch(/seasonal water/);
    expect(lists.water.some((s) => s.name === 'Spring Park Campsite')).toBe(false);
    expect(lists.water.some((s) => s.name === 'CCC Camp')).toBe(false);
    expect(lists.water.every((s) => /On this corridor the pin is/.test(s.note))).toBe(true);
    expect(lists.camping.some((s) => s.name === 'Blackwater Shelter')).toBe(true);
    expect(lists.camping.some((s) => /unnamed/i.test(s.name))).toBe(false);
    const clewiston = lists.resupply.find((s) => s.name === 'Clewiston');
    const glades = lists.resupply.find((s) => s.name === 'Glades County');
    const okeechobee = lists.resupply.find((s) => s.name === 'Okeechobee');
    const marion = lists.resupply.find((s) => s.name === 'Marion County');
    const inverness = lists.resupply.find((s) => s.name === 'Inverness');
    const defuniak = lists.resupply.find((s) => s.name === 'DeFuniak Springs');
    const crestview = lists.resupply.find((s) => s.name === 'Crestview');
    const beach = lists.resupply.find((s) => s.name === 'Pensacola Beach');
    expect(clewiston?.mile).toBeLessThan(glades?.mile ?? 0);
    expect(glades?.mile).toBeLessThan(okeechobee?.mile ?? 0);
    expect(Math.abs((marion?.mile ?? 0) - (inverness?.mile ?? 0))).toBeLessThan(5);
    expect(defuniak?.mile).toBeLessThan(crestview?.mile ?? 0);
    expect(crestview?.mile).toBeLessThan(beach?.mile ?? 0);
    expect(highlights.find((s) => s.name === 'Southern terminus')?.mile).toBe(0);
    expect(highlights.find((s) => s.name === 'Fort Pickens')?.mile).toBe(1500);
    expect(lists.resupply.find((s) => s.name === 'Marion County')?.note).toMatch(/Ocala/);
    expect(lists.camping.find((s) => s.name === 'Billie Swamp Safari')?.note).toMatch(/Seminole/);
    expect(lists.camping.find((s) => s.name === 'Sulphur Campsite')?.note).toMatch(/Shark's Tooth Spring/);
  });

  it('keeps Arizona Trail resupply, water, and camping as separate lists from Association sources', () => {
    const azt = getTrailGuide('azt');
    expect(azt).toBeTruthy();
    expect(azt!.synopsis).not.toMatch(/[—–]/);
    const lists = guideListStops(azt!.stops);
    expect(lists.resupply.length).toBe(22);
    expect(lists.camping.length).toBe(17);
    expect(lists.water.length).toBe(293);
    for (const list of [lists.resupply, lists.camping, lists.water]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(list.every((s) => s.mile != null && s.kind === list[0].kind)).toBe(true);
    }
    const highlights = azt!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Southern terminus')?.mile).toBe(0);
    expect(highlights.find((s) => s.name === 'Northern terminus')?.mile).toBe(800);
    const pine = lists.resupply.find((s) => s.name === 'Pine');
    const strawberry = lists.resupply.find((s) => s.name === 'Strawberry');
    const roosevelt = lists.resupply.find((s) => s.name === 'Roosevelt');
    const tonto = lists.resupply.find((s) => s.name === 'Tonto Basin');
    const fredonia = lists.resupply.find((s) => s.name === 'Fredonia');
    const kanab = lists.resupply.find((s) => s.name === 'Kanab');
    const tusayan = lists.resupply.find((s) => s.name === 'Tusayan');
    const south = lists.resupply.find((s) => s.name === 'Grand Canyon South Rim');
    expect(pine?.mile).toBeLessThan(strawberry?.mile ?? 0);
    expect(roosevelt?.mile).toBeLessThan(tonto?.mile ?? 0);
    expect(tusayan?.mile).toBeLessThan(south?.mile ?? 0);
    expect(fredonia?.mile).toBeLessThan(kanab?.mile ?? 0);
    expect(lists.resupply.find((s) => s.name === 'Kearny')?.note).toMatch(/Dudleyville/);
    expect(lists.resupply.find((s) => s.name === 'Grand Canyon North Rim')?.note).toMatch(/Dragon Bravo/);
    expect(lists.camping.find((s) => s.name === 'Bright Angel Campground')?.note).toMatch(/March 15/);
    expect(lists.camping.find((s) => s.name === 'La Selvilla Campground')?.note).toMatch(/El Bosquecito/);
    expect(lists.camping.some((s) => s.name === 'Pine Creek')).toBe(false);
    expect(lists.camping.some((s) => /Little Elden/i.test(s.name))).toBe(false);
    expect(lists.water.some((s) => /rainwater collector/i.test(s.name))).toBe(true);
    expect(lists.water.some((s) => /as 1\b/.test(s.note))).toBe(false);
    expect(lists.water.some((s) => /Hot Spring|Warm Spring|Poison/i.test(s.name))).toBe(false);
    expect(lists.water.some((s) => /water from hikers|water from campers/i.test(s.name))).toBe(false);
    const miles = lists.water.map((s) => s.mile ?? 0);
    expect(Math.min(...miles)).toBeLessThan(40);
    expect(Math.max(...miles)).toBeGreaterThan(750);
  });

  it('keeps New England Trail resupply, water, and camping as separate lists from association sources', () => {
    const net = getTrailGuide('net');
    expect(net).toBeTruthy();
    expect(net!.synopsis).not.toMatch(/[—–]/);
    const lists = guideListStops(net!.stops);
    expect(lists.resupply.length).toBe(40);
    expect(lists.water.length).toBe(6);
    expect(lists.camping.length).toBe(10);
    for (const list of [lists.resupply, lists.camping, lists.water]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(list.every((s) => s.mile != null && s.kind === list[0].kind)).toBe(true);
    }
    const highlights = net!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Southern terminus')?.mile).toBe(3);
    expect(highlights.find((s) => s.name === 'Northern terminus')?.mile).toBe(214);
    const guilford = lists.resupply.find((s) => s.name === 'Guilford');
    const madison = lists.resupply.find((s) => s.name === 'Madison');
    const wallingford = lists.resupply.find((s) => s.name === 'Wallingford');
    const durham = lists.resupply.find((s) => s.name === 'Durham');
    const haddam = lists.resupply.find((s) => s.name === 'Haddam');
    const southington = lists.resupply.find((s) => s.name === 'Southington');
    const berlin = lists.resupply.find((s) => s.name === 'Berlin');
    const hadley = lists.resupply.find((s) => s.name === 'Hadley');
    const belchertown = lists.resupply.find((s) => s.name === 'Belchertown');
    const royalston = lists.resupply.find((s) => s.name === 'Royalston');
    const warwick = lists.resupply.find((s) => s.name === 'Warwick');
    const northfield = lists.resupply.find((s) => s.name === 'Northfield');
    expect(guilford?.mile).toBeLessThan(madison?.mile ?? 0);
    expect(wallingford?.mile).toBeLessThan(durham?.mile ?? 0);
    expect(durham?.mile).toBeLessThan(haddam?.mile ?? 0);
    expect(southington?.mile).toBeLessThan(berlin?.mile ?? 0);
    expect(belchertown?.mile).toBeLessThan(hadley?.mile ?? 0);
    expect(royalston?.mile).toBeLessThan(warwick?.mile ?? 0);
    expect(warwick?.mile).toBeLessThan(northfield?.mile ?? 0);
    expect(haddam?.note).toMatch(/section 9/);
    expect(lists.resupply.find((s) => s.name === 'Granby')?.note).toMatch(/Massachusetts/);
    expect(lists.camping.find((s) => s.name === 'Harold Akey Tentsite')?.note).toMatch(/further notice/);
    expect(lists.water.map((s) => s.name)).toEqual([
      'Godman streams',
      'Windsor Locks cache',
      'Harold Akey water',
      'Wendell water',
      'Mt. Grace water',
      'Falls Brook',
    ]);
    expect(lists.water.find((s) => s.name === 'Falls Brook')?.note).toMatch(/directly from Falls Brook/);
    expect(lists.water.find((s) => s.name === 'Harold Akey water')?.note).toMatch(/not to use/);
    expect(lists.water.find((s) => s.name === 'Godman streams')?.note).toMatch(/local streams/);
    expect(lists.water.some((s) => s.name === 'Cattails Shelter')).toBe(false);
    expect(lists.camping.find((s) => s.name === 'Richardson-Zlogar Cabin')?.note).toMatch(/April 1, 2027/);
    expect(lists.camping.find((s) => s.name === 'Godman Group Campsite')?.note).toMatch(/fires are not allowed/);
    expect(lists.camping.some((s) => /FarOut/i.test(s.note))).toBe(false);
  });

  it('keeps PNT resupply, water, and camping as separate lists from association sources', () => {
    const pnt = getTrailGuide('pnt');
    expect(pnt).toBeTruthy();
    expect(pnt!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|cache:/i);
    const lists = guideListStops(pnt!.stops);
    expect(lists.resupply.length).toBe(33);
    expect(lists.water.length).toBe(5);
    expect(lists.camping.length).toBe(60);
    for (const stop of pnt!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL|cache:/i);
    }
    for (const list of [lists.resupply, lists.camping, lists.water]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(list.every((s) => s.mile != null && s.kind === list[0].kind)).toBe(true);
    }
    const highlights = pnt!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Eastern terminus')?.mile).toBe(2);
    expect(highlights.find((s) => s.name === 'Western terminus')?.mile).toBe(1200);
    const oroville = lists.resupply.find((s) => s.name === 'Oroville');
    const omak = lists.resupply.find((s) => s.name === 'Omak');
    const winthrop = lists.resupply.find((s) => s.name === 'Winthrop');
    const mazama = lists.resupply.find((s) => s.name === 'Mazama');
    const glacier = lists.resupply.find((s) => s.name === 'Glacier');
    const bellingham = lists.resupply.find((s) => s.name === 'Bellingham');
    expect(oroville?.mile).toBeLessThan(omak?.mile ?? 0);
    expect(winthrop?.mile).toBeLessThan(mazama?.mile ?? 0);
    expect(glacier?.mile).toBeLessThan(bellingham?.mile ?? 0);
    expect(lists.resupply.find((s) => s.name === 'Loomis')?.note).toMatch(/Okanogan/);
    expect(lists.resupply.find((s) => s.name === 'East Glacier')?.note).toMatch(/97 or 66\.7/);
    expect(lists.resupply.some((s) => /Fiest|Bonaparte Lake Resort|Ross Lake Resort/.test(s.name))).toBe(false);
    expect(lists.camping.filter((s) => s.name === 'Hole-in-the-Wall Camp')).toHaveLength(2);
    expect(lists.camping.find((s) => s.name === 'Lost Resort')?.note).toMatch(/800-950-2899/);
    expect(lists.camping.find((s) => s.name === 'Bowman Lake Campground')?.note).toMatch(/first come, first served/);
    expect(lists.camping.some((s) => /Bear Skull|Silver Creek|Camp Mystery/.test(s.name))).toBe(false);
    const goat = lists.camping.find((s) => s.name === 'Goat Haunt Shelters');
    const kootenai = lists.camping.find((s) => s.name === 'Kootenai Lake Camp');
    expect(goat?.mile).toBeLessThan(kootenai?.mile ?? 0);
    expect(lists.water.map((s) => [s.name, s.mile])).toEqual([
      ['West Sullivan Campground', 378],
      ['Sullivan Creek', 385],
      ['Swan Lake Campground', 546],
      ['Bonaparte Lake Campground', 562],
      ['Swift Creek', 841],
    ]);
    expect(lists.water.find((s) => s.name === 'Swan Lake Campground')?.note).toMatch(
      /potable water is available/,
    );
    expect(lists.water.find((s) => s.name === 'Bonaparte Lake Campground')?.note).toMatch(
      /May through October/,
    );
    expect(lists.water.find((s) => s.name === 'Swift Creek')?.note).toMatch(
      /Geographic Names Information System mouth/,
    );
    expect(lists.water.some((s) => s.name === 'Bonaparte Creek' || s.name === 'Scatter Creek')).toBe(false);
    expect(pnt!.synopsis).toMatch(/no water report/);
    expect(pnt!.synopsis).toMatch(/Bonaparte Creek is named/);
    expect(pnt!.synopsis).toMatch(/Squires Lake/);
  });

  it('keeps Potomac Heritage resupply, water, and camping as separate lists from Park Service sources', () => {
    const pht = getTrailGuide('pht');
    expect(pht).toBeTruthy();
    expect(pht!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    const lists = guideListStops(pht!.stops);
    expect(lists.resupply.length).toBe(21);
    expect(lists.water.length).toBe(18);
    expect(lists.camping.length).toBe(45);
    for (const list of [lists.resupply, lists.water, lists.camping]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(list.every((s) => s.mile != null && s.kind === list[0].kind)).toBe(true);
    }
    const highlights = pht!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Pittsburgh end')?.mile).toBe(0);
    expect(highlights.find((s) => s.name === 'Seward trailhead')?.mile).toBe(107);
    expect(highlights.find((s) => s.name === 'Point Lookout')?.mile).toBe(709);
    expect(highlights.find((s) => s.name === 'Smith Point')?.mile).toBe(710);
    const ohiopyle = lists.resupply.find((s) => s.name === 'Ohiopyle');
    const cumberland = lists.resupply.find((s) => s.name === 'Cumberland');
    const harpers = lists.resupply.find((s) => s.name === 'Harpers Ferry');
    const georgetown = lists.resupply.find((s) => s.name === 'Georgetown');
    const shepherdstown = lists.resupply.find((s) => s.name === 'Shepherdstown');
    const sharpsburg = lists.resupply.find((s) => s.name === 'Sharpsburg');
    const bolivar = lists.resupply.find((s) => s.name === 'Bolivar');
    const connellsville = lists.resupply.find((s) => s.name === 'Connellsville');
    expect(connellsville?.mile).toBeLessThan(ohiopyle?.mile ?? 0);
    expect(ohiopyle?.mile).toBeLessThan(cumberland?.mile ?? 0);
    expect(cumberland?.mile).toBeLessThan(harpers?.mile ?? 0);
    expect(harpers?.mile).toBeLessThan(georgetown?.mile ?? 0);
    expect(shepherdstown?.mile).toBeLessThan(sharpsburg?.mile ?? 0);
    expect(bolivar?.mile).toBeLessThan(harpers?.mile ?? 0);
    const evitts = lists.camping.find((s) => s.name === 'Evitts Creek');
    const swains = lists.camping.find((s) => s.name === 'Swains Lock');
    const pa56 = lists.camping.find((s) => s.name === 'PA 56 Shelter Area');
    const ohiopyleShelter = lists.camping.find((s) => s.name === 'Ohiopyle Shelter Area');
    expect(evitts?.mile).toBeLessThan(swains?.mile ?? 0);
    expect(pa56?.mile).toBeLessThan(ohiopyleShelter?.mile ?? 0);
    expect(swains?.note).toMatch(/municipal/);
    expect(lists.camping.find((s) => s.name === 'Little Pool')?.note).toMatch(/120\.6/);
    expect(lists.camping.some((s) => /Fort Frederick/.test(s.name))).toBe(false);
    expect(lists.water.find((s) => s.name === 'Great Falls Tavern')?.note).toMatch(/showed it On/);
    expect(lists.water.find((s) => s.name === 'Cumberland Visitor Center')?.note).toMatch(/showed it On/);
    expect(lists.water.find((s) => s.name === 'Lock 5')?.note).toMatch(/showed it Off/);
    expect(lists.resupply.find((s) => s.name === 'Connellsville')?.note).toMatch(/outside that designated section/);
  });

  it('keeps Long Trail resupply, water, and camping as separate lists from club sources', () => {
    const lt = getTrailGuide('lt');
    expect(lt).toBeTruthy();
    expect(lt!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    const lists = guideListStops(lt!.stops);
    expect(lists.resupply.length).toBe(8);
    expect(lists.water.length).toBe(65);
    expect(lists.camping.length).toBe(67);
    for (const list of [lists.resupply, lists.water, lists.camping]) {
      const ids = list.map((stop) => stop.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(list.every((s) => s.mile != null && s.kind === list[0].kind)).toBe(true);
    }
    const highlights = lt!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Southern terminus')?.mile).toBe(0);
    expect(highlights.find((s) => s.name === 'Maine Junction')?.mile).toBe(111);
    expect(highlights.find((s) => s.name === "Camel's Hump")?.mile).toBe(186);
    expect(highlights.find((s) => s.name === 'Mount Mansfield')?.mile).toBe(212);
    expect(highlights.find((s) => s.name === 'Northern terminus')?.mile).toBe(272);
    const bennington = lists.resupply.find((s) => s.name === 'Bennington');
    const manchester = lists.resupply.find((s) => s.name === 'Manchester');
    const rutland = lists.resupply.find((s) => s.name === 'Rutland');
    const killington = lists.resupply.find((s) => s.name === 'Killington');
    const waitsfield = lists.resupply.find((s) => s.name === 'Waitsfield');
    const waterbury = lists.resupply.find((s) => s.name === 'Waterbury');
    const stowe = lists.resupply.find((s) => s.name === 'Stowe');
    const johnson = lists.resupply.find((s) => s.name === 'Johnson');
    expect(bennington?.mile).toBeLessThan(manchester?.mile ?? 0);
    expect(manchester?.mile).toBeLessThan(rutland?.mile ?? 0);
    expect(rutland?.mile).toBeLessThan(killington?.mile ?? 0);
    expect(killington?.mile).toBeLessThan(waitsfield?.mile ?? 0);
    expect(waitsfield?.mile).toBeLessThan(waterbury?.mile ?? 0);
    expect(waterbury?.mile).toBeLessThan(stowe?.mile ?? 0);
    expect(stowe?.mile).toBeLessThan(johnson?.mile ?? 0);
    const seth = lists.camping.find((s) => s.name === 'Seth Warner Shelter');
    const journey = lists.camping.find((s) => s.name === "Journey's End Camp");
    expect(seth?.mile).toBeLessThan(journey?.mile ?? 0);
    expect(seth?.note).toMatch(/bear box/);
    expect(lists.camping.find((s) => s.name === 'Taylor Lodge')?.note).toMatch(/food storage page/);
    expect(lists.camping.find((s) => s.name === 'Chittenden Brook Camping Area')?.note).toMatch(/Forest Service/);
    expect(lists.water.find((s) => s.name === 'Seth Warner Shelter')?.note).toMatch(/0\.3 miles/);
    expect(lists.water.find((s) => s.name === 'Little Rock Pond Shelter')?.note).toMatch(/does not name a unit/);
    expect(lists.water.some((s) => s.name === 'Bromley Mountain Summit Warming Hut')).toBe(false);
    expect(lists.water.some((s) => s.name === 'Chittenden Brook Camping Area')).toBe(false);
    expect(lists.camping.some((s) => /Thistle Hill|Stony Brook|Wintturi|Happy Hill|Sherman Brook/.test(s.name))).toBe(false);
    expect(lists.resupply.find((s) => s.name === 'Rutland')?.mile).toBe(100);
    expect(lists.resupply.find((s) => s.name === 'Killington')?.mile).toBe(111);
  });

  it('keeps Colorado Trail resupply and water separate and leaves camping empty', () => {
    const ct = getTrailGuide('ct');
    expect(ct).toBeTruthy();
    expect(ct!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    for (const stop of ct!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    }
    const lists = guideListStops(ct!.stops);
    expect(lists.resupply.length).toBe(21);
    expect(lists.water.length).toBe(5);
    expect(lists.camping.length).toBe(0);
    const ids = lists.resupply.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.resupply.every((s) => s.mile != null && s.kind === 'resupply')).toBe(true);
    const highlights = ct!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Eastern terminus')?.mile).toBe(0);
    expect(highlights.find((s) => s.name === 'Southern terminus')?.mile).toBe(563);
    expect(lists.resupply.find((s) => s.name === 'Littleton')?.mile).toBe(0);
    expect(lists.resupply.find((s) => s.name === 'Jefferson')?.mile).toBe(89);
    expect(lists.resupply.find((s) => s.name === 'Frisco')?.mile).toBe(89);
    expect(lists.resupply.find((s) => s.name === 'Fairplay')?.mile).toBe(127);
    expect(lists.resupply.find((s) => s.name === 'Copper Mountain')?.mile).toBe(104);
    expect(lists.resupply.find((s) => s.name === 'Monarch Pass')?.mile).toBe(260);
    expect(lists.resupply.find((s) => s.name === 'Durango')?.mile).toBe(566);
    expect(lists.resupply.find((s) => s.name === 'Mount Princeton Hot Springs')?.note).toMatch(/USGS spring/);
    expect(lists.resupply.find((s) => s.name === 'Monarch Pass')?.note).toMatch(/segment table does not name it/);
    expect(ct!.synopsis).toMatch(/14\.3 miles/);
    expect(ct!.synopsis).toMatch(/first 6\.7 miles/);
    expect(ct!.synopsis).toMatch(/Lost Creek is not pinned/);
    expect(ct!.synopsis).toMatch(/Taylor Lake is not pinned/);
    expect(lists.water.map((s) => s.name)).toEqual([
      'North Fork Volunteer Fire Department',
      'Cochetopa Creek',
      'Straight Creek',
      'Big Bend Creek',
      'Deer Creek',
    ]);
    expect(lists.water.map((s) => s.mile)).toEqual([27, 296, 537, 541, 545]);
    expect(lists.water.every((s) => s.kind === 'water' && /Treat it/.test(s.note))).toBe(true);
    expect(lists.water.find((s) => s.name === 'North Fork Volunteer Fire Department')?.note).toMatch(
      /does not call the spigot potable/,
    );
    expect(lists.water.find((s) => s.name === 'Cochetopa Creek')?.note).toMatch(
      /Geographic Names Information System mouth/,
    );
    expect(lists.water.find((s) => s.name === 'Straight Creek')?.note).toMatch(/Dolores County/);
    expect(lists.water.find((s) => s.name === 'Big Bend Creek')?.note).toMatch(/not that off-trail spot/);
    expect(lists.water.find((s) => s.name === 'Deer Creek')?.note).toMatch(/La Plata County mouth/);
    expect(lists.water.some((s) => s.name === 'Lost Creek' || s.name === 'Taylor Lake')).toBe(false);
    const leadville = lists.resupply.find((s) => s.name === 'Leadville');
    const twin = lists.resupply.find((s) => s.name === 'Twin Lakes');
    const salida = lists.resupply.find((s) => s.name === 'Salida');
    const creede = lists.resupply.find((s) => s.name === 'Creede');
    const silverton = lists.resupply.find((s) => s.name === 'Silverton');
    expect(leadville?.mile).toBeLessThan(twin?.mile ?? 0);
    expect(twin?.mile).toBeLessThan(salida?.mile ?? 0);
    expect(salida?.mile).toBeLessThan(creede?.mile ?? 0);
    expect(creede?.mile).toBeLessThan(silverton?.mile ?? 0);
    expect(silverton?.mile).toBeLessThan(lists.resupply.find((s) => s.name === 'Durango')?.mile ?? 0);
  });

  it('keeps John Muir Trail resupply, water, and camping as separate lists', () => {
    const jmt = getTrailGuide('jmt');
    expect(jmt).toBeTruthy();
    expect(jmt!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    for (const stop of jmt!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    }
    const lists = guideListStops(jmt!.stops);
    expect(lists.resupply.length).toBe(8);
    expect(lists.water.length).toBe(51);
    expect(lists.camping.length).toBe(52);
    const ids = [...lists.resupply, ...lists.camping, ...lists.water].map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.resupply.every((s) => s.mile != null && s.kind === 'resupply')).toBe(true);
    expect(lists.camping.every((s) => s.mile != null && s.kind === 'camping')).toBe(true);
    const highlights = jmt!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Happy Isles')?.mile).toBe(0);
    expect(highlights.find((s) => s.name === 'Mount Whitney')?.mile).toBe(211);
    expect(lists.resupply.find((s) => s.name === 'Yosemite Valley')?.mile).toBe(0);
    expect(lists.resupply.find((s) => s.name === 'Tuolumne Meadows')?.mile).toBe(22);
    expect(lists.resupply.find((s) => s.name === 'Reds Meadow')?.mile).toBe(58);
    expect(lists.resupply.find((s) => s.name === 'Mammoth Lakes')?.mile).toBe(62);
    expect(lists.resupply.find((s) => s.name === 'Vermilion Valley Resort')?.mile).toBe(88);
    expect(lists.resupply.find((s) => s.name === 'Muir Trail Ranch')?.mile).toBe(108);
    expect(lists.resupply.find((s) => s.name === 'Bishop')?.mile).toBe(127);
    expect(lists.resupply.find((s) => s.name === 'Independence')?.mile).toBe(191);
    expect(lists.resupply.find((s) => s.name === 'Vermilion Valley Resort')?.note).toMatch(/Vermillion Campground/);
    expect(lists.resupply.find((s) => s.name === 'Muir Trail Ranch')?.note).toMatch(/Blayney Meadows/);
    expect(lists.resupply.find((s) => s.name === 'Bishop')?.note).toMatch(/26\.6 miles/);
    expect(lists.camping.find((s) => s.name === 'Little Yosemite Valley')?.note).toMatch(/first night/);
    expect(lists.camping.find((s) => s.name === 'Crabtree Meadow')?.note).toMatch(/Timberline Lake/);
    expect(lists.camping.some((s) => s.name === 'Timberline Lake')).toBe(false);
    expect(lists.camping.some((s) => s.name === 'Trail Camp' || s.name === 'Outpost Camp')).toBe(false);
    const tuolumne = lists.resupply.find((s) => s.name === 'Tuolumne Meadows');
    const reds = lists.resupply.find((s) => s.name === 'Reds Meadow');
    const vermilion = lists.resupply.find((s) => s.name === 'Vermilion Valley Resort');
    const ranch = lists.resupply.find((s) => s.name === 'Muir Trail Ranch');
    const bishop = lists.resupply.find((s) => s.name === 'Bishop');
    const independence = lists.resupply.find((s) => s.name === 'Independence');
    expect(tuolumne?.mile).toBeLessThan(reds?.mile ?? 0);
    expect(reds?.mile).toBeLessThan(vermilion?.mile ?? 0);
    expect(vermilion?.mile).toBeLessThan(ranch?.mile ?? 0);
    expect(ranch?.mile).toBeLessThan(bishop?.mile ?? 0);
    expect(bishop?.mile).toBeLessThan(independence?.mile ?? 0);
    const lyv = lists.camping.find((s) => s.name === 'Little Yosemite Valley');
    const cathedral = lists.camping.find((s) => s.name === 'Cathedral Lakes');
    const thousand = lists.camping.find((s) => s.name === 'Thousand Island Lake');
    const purple = lists.camping.find((s) => s.name === 'Purple Lake');
    const quail = lists.camping.find((s) => s.name === 'Quail Meadows');
    const evolution = lists.camping.find((s) => s.name === 'Evolution Lake');
    const crabtree = lists.camping.find((s) => s.name === 'Crabtree Meadow');
    expect(lyv?.mile).toBeLessThan(cathedral?.mile ?? 0);
    expect(cathedral?.mile).toBeLessThan(thousand?.mile ?? 0);
    expect(thousand?.mile).toBeLessThan(purple?.mile ?? 0);
    expect(purple?.mile).toBeLessThan(quail?.mile ?? 0);
    expect(quail?.mile).toBeLessThan(evolution?.mile ?? 0);
    expect(evolution?.mile).toBeLessThan(crabtree?.mile ?? 0);
    expect(lists.water.map((s) => s.name)).toEqual([
      'Merced River',
      'Sunrise Creek',
      'Cathedral Lakes',
      'Rush Creek',
      'Marie Lakes',
      'Thousand Island Lake',
      'Ruby Lake',
      'Emerald Lake',
      'Garnet Lake',
      'Shadow Lake',
      'Rosalie Lake',
      'Shadow Creek',
      'Gladys Lake',
      'Trinity Lakes',
      'Johnston Meadow',
      'Duck Lake',
      'Purple Lake',
      'Lake Virginia',
      'Lake of the Lone Indian',
      'Chief Lake',
      'Papoose Lake',
      'Warrior Lake',
      'Silver Pass Lake',
      'Silver Pass Creek',
      'Rosemarie Meadow',
      'Marie Lake',
      'Marshall Lake',
      'Sallie Keyes Creek',
      'Senger Creek',
      'Evolution Lake',
      'South Fork Kings River',
      'Goddard Creek',
      'Palisade Lakes',
      'Lake Marjorie',
      'Woods Creek',
      'Twin Lakes',
      'Dollar Lake',
      'Rae Lakes',
      'Charlotte Lake',
      'Bullfrog Lake',
      'Kearsarge Lakes',
      'Tyndall Creek',
      'Wallace Creek',
      'Whitney Creek',
      'Timberline Lake',
      'Consultation Lake',
      'Guitar Lake',
      'Mirror Lake',
      'Lone Pine Lake',
      'Whitney Portal',
      'Lone Pine Creek',
    ]);
    expect(lists.water.map((s) => s.mile)).toEqual([
      0, 4, 18, 28, 35, 41, 42, 42, 43, 47, 48, 48, 49, 51, 53, 72, 74, 75, 79, 80, 80, 80, 81, 85, 100,
      102, 102, 108, 108, 127, 148, 150, 152, 166, 168, 171, 178, 180, 183, 184, 186, 202, 205, 208, 210,
      211, 211, 211, 211, 211, 211,
    ]);
    expect(lists.water.every((s) => s.kind === 'water' && s.mile != null)).toBe(true);
    expect(lists.water.filter((s) => s.name !== 'Whitney Portal').every((s) => /Treat it/.test(s.note))).toBe(true);
    expect(lists.water.find((s) => s.name === 'Whitney Portal')?.note).toMatch(/potable water is available/);
    expect(lists.water.find((s) => s.name === 'Merced River')?.note).toMatch(
      /Geographic Names Information System mouth/,
    );
    expect(lists.water.find((s) => s.name === 'Woods Creek')?.note).toMatch(
      /Geographic Names Information System mouth/,
    );
    expect(lists.water.some((s) => s.name === 'Timberline Lake')).toBe(true);
    expect(
      lists.water.some((s) =>
        ['Heart Lake', 'Wanda Lake', 'Deer Creek', 'Duck Creek', 'Bear Creek'].includes(s.name),
      ),
    ).toBe(false);
    expect(jmt!.synopsis).toMatch(/45 people a day/);
    expect(jmt!.synopsis).toMatch(/Whitney Portal/);
    expect(jmt!.synopsis).toMatch(/81\.8 miles/);
    expect(jmt!.synopsis).toMatch(/Heart Lake is named/);
    expect(jmt!.synopsis).toMatch(/Wanda Lake is named/);
    expect(jmt!.synopsis).toMatch(/Deer Creek is named/);
    expect(jmt!.synopsis).toMatch(/Duck Creek is named/);
    expect(jmt!.synopsis).toMatch(/Bear Creek is named/);
  });

  it('keeps Superior Hiking Trail resupply and water separate and leaves camping empty', () => {
    const sht = getTrailGuide('sht');
    expect(sht).toBeTruthy();
    expect(sht!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    for (const stop of sht!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    }
    expect(sht!.sourceUrl).toBe('https://superiorhiking.org/thru-hiking/');
    const lists = guideListStops(sht!.stops);
    expect(lists.resupply.length).toBe(10);
    expect(lists.water.length).toBe(53);
    expect(lists.camping.length).toBe(0);
    const ids = [...lists.resupply, ...lists.water].map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.resupply.every((s) => s.mile != null && s.kind === 'resupply')).toBe(true);
    const highlights = sht!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Minnesota-Wisconsin border')?.mile).toBe(2);
    expect(highlights.find((s) => s.name === '270 Degree Overlook')?.mile).toBe(307);
    expect(lists.resupply.find((s) => s.name === 'Duluth')?.mile).toBe(33);
    expect(lists.resupply.find((s) => s.name === 'Two Harbors')?.mile).toBe(85);
    expect(lists.resupply.find((s) => s.name === 'Beaver Bay')?.mile).toBe(133);
    expect(lists.resupply.find((s) => s.name === 'Silver Bay')?.mile).toBe(140);
    expect(lists.resupply.find((s) => s.name === 'Finland')?.mile).toBe(153);
    expect(lists.resupply.find((s) => s.name === 'Schroeder')?.mile).toBe(189);
    expect(lists.resupply.find((s) => s.name === 'Tofte')?.mile).toBe(196);
    expect(lists.resupply.find((s) => s.name === 'Lutsen')?.mile).toBe(214);
    expect(lists.resupply.find((s) => s.name === 'Grand Marais')?.mile).toBe(249);
    expect(lists.resupply.find((s) => s.name === 'Hovland')?.mile).toBe(285);
    expect(lists.resupply.find((s) => s.name === 'Finland')?.note).toMatch(/Clair Nelson Community Center/);
    expect(lists.resupply.find((s) => s.name === 'Grand Marais')?.note).toMatch(/do not use USPS/);
    expect(lists.resupply.find((s) => s.name === 'Tofte')?.note).toMatch(/do not need to call ahead/);
    expect(lists.resupply.find((s) => s.name === 'Schroeder')?.note).toMatch(/does not list groceries/);
    expect(lists.resupply.find((s) => s.name === 'Hovland')?.note).toMatch(/leaves the phone blank/);
    const names = ['Duluth', 'Two Harbors', 'Beaver Bay', 'Silver Bay', 'Finland', 'Schroeder', 'Tofte', 'Lutsen', 'Grand Marais', 'Hovland'];
    const miles = names.map((name) => lists.resupply.find((s) => s.name === name)?.mile ?? 0);
    expect(miles).toEqual([...miles].sort((a, b) => a - b));
    expect(lists.water.map((s) => [s.name, s.mile])).toEqual([
      ['Silver Creek', 1],
      ['Lost Lake', 2],
      ['Gill Creek', 5],
      ['Mission Creek', 8],
      ['Sargent Creek', 11],
      ['Knowlton Creek', 19],
      ['Kingsbury Creek', 21],
      ['Keene Creek', 22],
      ['St. Louis River', 25],
      ['Chester Creek', 35],
      ['Amity Creek', 44],
      ['Knife River', 70],
      ['West Branch Knife River', 77],
      ['McCarthy Creek', 82],
      ['Stewart River', 90],
      ['Silver Creek', 93],
      ['Encampment River', 98],
      ['Crow Creek', 101],
      ['Gooseberry River', 111],
      ['Beaver River', 134],
      ['Bean Lake', 138],
      ['Bear Lake', 139],
      ['Baptism River', 148],
      ['Sawmill Creek', 152],
      ['East Branch Baptism River', 153],
      ['Egge Lake', 159],
      ['Sonju Lake', 163],
      ['Manitou River', 168],
      ['Caribou River', 172],
      ['Two Island River', 185],
      ['Fredenburg Creek', 185],
      ['Cross River', 189],
      ['Temperance River', 191],
      ['Onion River', 204],
      ['Poplar River', 211],
      ['Lutsen Mountains', 212],
      ['Lake Agnes', 217],
      ['Jonvick Creek', 219],
      ['Caribou Lake', 219],
      ['Indian Camp Creek', 228],
      ['Cascade River', 231],
      ['Sundling Creek', 234],
      ['Devil Track River', 257],
      ['Durfee Creek', 260],
      ['Cliff Creek', 264],
      ['Kadunce River', 267],
      ['Brule River', 277],
      ['Judge C.R. Magney State Park', 277],
      ['Gauthier Creek', 278],
      ['Flute Reed River', 286],
      ['Carlson Creek', 291],
      ['Jackson Lake', 299],
      ['Swamp River', 308],
    ]);
    expect(lists.water.every((s) => s.kind === 'water' && s.mile != null)).toBe(true);
    expect(
      lists.water
        .filter((s) => s.name !== 'Lutsen Mountains' && s.name !== 'Judge C.R. Magney State Park')
        .every((s) => /Treat it/.test(s.note)),
    ).toBe(true);
    expect(lists.water.find((s) => s.name === 'Gooseberry River')?.note).toMatch(
      /Geographic Names Information System mouth/,
    );
    expect(lists.water.find((s) => s.name === 'Lutsen Mountains')?.note).toMatch(/drinking water/);
    expect(lists.water.find((s) => s.name === 'Judge C.R. Magney State Park')?.note).toMatch(
      /drinking water spigots/,
    );
    expect(lists.water.find((s) => s.name === 'St. Louis River')?.note).toMatch(/not the gorge/);
    expect(
      lists.water.some((s) =>
        ['Split Rock River', 'Red River', 'Sucker River', 'Coffee Creek', 'Trout Creek'].includes(s.name),
      ),
    ).toBe(false);
    expect(sht!.synopsis).toMatch(/94 designated sites/);
    expect(sht!.synopsis).toMatch(/300 miles of main trail/);
    expect(sht!.synopsis).toMatch(/February 2025/);
    expect(sht!.synopsis).toMatch(/Split Rock River/);
    expect(sht!.synopsis).toMatch(/Coffee Creek is named in Duluth/);
    expect(sht!.synopsis).toMatch(/South Carlson Pond Camp is gone/);
  });

  it('keeps Ouachita resupply, water, and camping as separate lists', () => {
    const ouachita = getTrailGuide('ouachita');
    expect(ouachita).toBeTruthy();
    expect(ouachita!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    expect(ouachita!.sourceUrl).toBe('https://www.friendsoftheouachita.org/about-the-ot/');
    for (const stop of ouachita!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]/);
    }
    const lists = guideListStops(ouachita!.stops);
    expect(lists.resupply.length).toBe(3);
    expect(lists.water.length).toBe(15);
    expect(lists.camping.length).toBe(26);
    const ids = ouachita!.stops.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.resupply.every((s) => s.mile != null && s.kind === 'resupply')).toBe(true);
    expect(lists.water.every((s) => s.mile != null && s.kind === 'water')).toBe(true);
    expect(lists.camping.every((s) => s.mile != null && s.kind === 'camping')).toBe(true);
    const highlights = ouachita!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Talimena State Park')?.mile).toBe(0);
    expect(highlights.find((s) => s.name === 'Pinnacle Mountain State Park')?.mile).toBe(223);
    expect(lists.resupply.map((s) => s.name)).toEqual([
      'Queen Wilhelmina State Park',
      'Bluebell Store and Cafe',
      'Pinnacle Mountain visitor center',
    ]);
    expect(lists.resupply.map((s) => s.mile)).toEqual([50, 126, 223]);
    expect(lists.resupply.find((s) => s.name === 'Queen Wilhelmina State Park')?.note).toMatch(
      /Queen's Restaurant/,
    );
    expect(lists.resupply.find((s) => s.name === 'Bluebell Store and Cafe')?.note).toMatch(
      /8 Highway 298 East/,
    );
    expect(lists.resupply.some((s) => s.name === 'Mena')).toBe(false);
    expect(lists.water.find((s) => s.name === "Deadman's Gap")?.mile).toBe(7);
    expect(lists.water.find((s) => s.name === 'Fiddlers Creek')?.mile).toBe(108);
    expect(lists.water.find((s) => s.name === "Reece's Creek")?.mile).toBe(216);
    expect(lists.water.find((s) => s.name === 'Old road spring')?.note).toMatch(/quarter mile/);
    const campMiles = [
      'Talimena State Park',
      'Rock Garden Shelter',
      'Winding Stair backpacker camp',
      'Pashubbe Shelter',
      'State Line Shelter',
      'Queen Wilhelmina campground',
      'Foran Gap Shelter',
      'Story Creek Shelter',
      'John Archer Shelter',
      'Big Bear Shelter',
      'Brown Creek Shelter',
      'Lake Sylvia',
      'Nancy Mountain Shelter',
      'Red Bluff Creek Shelter',
    ].map((name) => lists.camping.find((s) => s.name === name)?.mile ?? -1);
    expect(campMiles).toEqual([...campMiles].sort((a, b) => a - b));
    expect(lists.camping.find((s) => s.name === 'Rock Garden Shelter')?.mile).toBe(8);
    expect(lists.camping.find((s) => s.name === 'Queen Wilhelmina campground')?.mile).toBe(50);
    expect(lists.camping.find((s) => s.name === 'Red Bluff Creek Shelter')?.mile).toBe(204);
    expect(lists.camping.some((s) => s.name === 'Scott Tarvin Shelter')).toBe(false);
    expect(ouachita!.synopsis).toMatch(/223 miles/);
    expect(ouachita!.synopsis).toMatch(/23 shelters/);
    expect(ouachita!.synopsis).toMatch(/Scott Tarvin Shelter/);
    expect(ouachita!.synopsis).toMatch(/March 1, 2019/);
    expect(ouachita!.synopsis).toMatch(/Green Thumb Spring/);
  });

  it('keeps Ozark Highlands resupply, water, and camping as separate lists', () => {
    const oht = getTrailGuide('oht');
    expect(oht).toBeTruthy();
    expect(oht!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    expect(oht!.sourceUrl).toBe('https://ozarkhighlandstrail.com/trail/');
    for (const stop of oht!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]/);
    }
    const lists = guideListStops(oht!.stops);
    expect(lists.resupply.length).toBe(2);
    expect(lists.water.length).toBe(5);
    expect(lists.camping.length).toBe(8);
    const ids = oht!.stops.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.resupply.every((s) => s.mile != null && s.kind === 'resupply')).toBe(true);
    expect(lists.water.every((s) => s.mile != null && s.kind === 'water')).toBe(true);
    expect(lists.camping.every((s) => s.mile != null && s.kind === 'camping')).toBe(true);
    const highlights = oht!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Western terminus')?.mile).toBe(1);
    expect(highlights.find((s) => s.name === 'Woolum ford')?.mile).toBe(165);
    expect(lists.resupply.map((s) => s.name)).toEqual(['Ozone Post Office', 'Pelsor Post Office']);
    expect(lists.resupply.map((s) => s.mile)).toEqual([89, 138]);
    expect(lists.resupply.find((s) => s.name === 'Ozone Post Office')?.note).toMatch(
      /101 Highway 21 N/,
    );
    expect(lists.resupply.find((s) => s.name === 'Pelsor Post Office')?.note).toMatch(
      /38501 SR 7 N/,
    );
    expect(lists.water.map((s) => s.mile)).toEqual([1, 19, 22, 88, 138]);
    expect(lists.water.map((s) => s.name)).toEqual([
      'Lake Fort Smith State Park',
      'Shores Lake',
      'White Rock Mountain',
      'Ozone Campground',
      'Fairview trailhead',
    ]);
    expect(lists.water.find((s) => s.name === 'Fairview trailhead')?.note).toMatch(/decommissioned/);
    expect(lists.camping.map((s) => s.mile)).toEqual([1, 19, 22, 44, 88, 116, 160, 165]);
    expect(lists.camping.map((s) => s.name)).toEqual([
      'Lake Fort Smith State Park',
      'Shores Lake',
      'White Rock Mountain',
      'Redding',
      'Ozone Campground',
      'Haw Creek Falls',
      'Richland Creek',
      'Woolum',
    ]);
    expect(lists.camping.some((s) => s.name === 'Fairview trailhead')).toBe(false);
    expect(lists.camping.find((s) => s.name === 'Woolum')?.note).toMatch(/10\.5 miles off the line/);
    expect(oht!.stops.some((s) => /tyler bend/i.test(s.name))).toBe(false);
    expect(oht!.synopsis).toMatch(/164 miles/);
    expect(oht!.synopsis).toMatch(/about 290 miles are built/);
    expect(oht!.synopsis).toMatch(/Ozone and Pelsor post offices/);
    expect(oht!.synopsis).toMatch(/Fairview campground has been decommissioned/);
    expect(oht!.synopsis).toMatch(/10\.5 miles off the line/);
  });

  it('keeps Pinhoti resupply, water, and camping as separate lists', () => {
    const pinhoti = getTrailGuide('pinhoti');
    expect(pinhoti).toBeTruthy();
    expect(pinhoti!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    expect(pinhoti!.sourceUrl).toBe(
      'https://www.fs.usda.gov/r08/chattahoochee-oconee/recreation/trails/pinhoti-trail-georgia',
    );
    for (const stop of pinhoti!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]/);
    }
    const lists = guideListStops(pinhoti!.stops);
    expect(lists.resupply.length).toBe(1);
    expect(lists.water.length).toBe(2);
    expect(lists.camping.length).toBe(3);
    const ids = pinhoti!.stops.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.resupply.every((s) => s.mile != null && s.kind === 'resupply')).toBe(true);
    expect(lists.water.every((s) => s.mile != null && s.kind === 'water')).toBe(true);
    expect(lists.camping.every((s) => s.mile != null && s.kind === 'camping')).toBe(true);
    const highlights = pinhoti!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.find((s) => s.name === 'Flagg Mountain')?.mile).toBe(0);
    expect(lists.resupply.map((s) => s.name)).toEqual(['Cheaha Mountain Store']);
    expect(lists.resupply.map((s) => s.mile)).toEqual([72]);
    expect(lists.resupply.find((s) => s.name === 'Cheaha Mountain Store')?.note).toMatch(
      /19644 Hwy 281/,
    );
    expect(lists.water.map((s) => s.mile)).toEqual([72, 124]);
    expect(lists.water.map((s) => s.name)).toEqual(['Cheaha State Park', 'Coleman Lake']);
    expect(lists.camping.map((s) => s.mile)).toEqual([72, 114, 124]);
    expect(lists.camping.map((s) => s.name)).toEqual([
      'Cheaha State Park',
      'Pine Glen',
      'Coleman Lake',
    ]);
    expect(lists.camping.find((s) => s.name === 'Pine Glen')?.note).toMatch(
      /potable water is not available/,
    );
    expect(lists.camping.some((s) => s.name === 'Blue Mountain Shelter')).toBe(false);
    expect(pinhoti!.stops.some((s) => /dalton|springer/i.test(s.name))).toBe(false);
    expect(highlights.find((s) => s.name === 'Flagg Mountain')?.note).toMatch(
      /20\.5 miles off the line/,
    );
    expect(pinhoti!.synopsis).toMatch(/335 mile corridor/);
    expect(pinhoti!.synopsis).toMatch(/171 miles/);
    expect(pinhoti!.synopsis).toMatch(/mile 70\.7/);
    expect(pinhoti!.synopsis).toMatch(/Blue Mountain Shelter/);
    expect(pinhoti!.synopsis).toMatch(/20\.5 miles off the line/);
  });

  it('keeps Mountains-to-Sea resupply, water, and camping as separate lists', () => {
    const mst = getTrailGuide('mst');
    expect(mst).toBeTruthy();
    expect(mst!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    expect(mst!.sourceUrl).toBe('https://mountainstosea.org/');
    expect(mst!.bestSeason).toBe('Spring and fall');
    expect(mst!.typicalDuration).toBe('3 to 4 months thru-hike');
    for (const stop of mst!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]/);
    }
    const lists = guideListStops(mst!.stops);
    expect(lists.resupply.length).toBe(0);
    expect(lists.water.length).toBe(4);
    expect(lists.camping.length).toBe(6);
    const ids = mst!.stops.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.water.every((s) => s.mile != null && s.kind === 'water')).toBe(true);
    expect(lists.camping.every((s) => s.mile != null && s.kind === 'camping')).toBe(true);
    const highlights = mst!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.map((s) => s.name)).toEqual(['Kuwohi', "Jockey's Ridge"]);
    expect(highlights.map((s) => s.mile)).toEqual([0, 1175]);
    expect(lists.camping.map((s) => s.name)).toEqual([
      'Black Mountain Campground',
      'Doughton Park Campground',
      'Pilot Mountain State Park',
      'Rolling View',
      'Shinleaf',
      'Oyster Point Campground',
    ]);
    expect(lists.camping.map((s) => s.mile)).toEqual([188, 348, 446, 684, 694, 985]);
    expect(lists.water.map((s) => s.name)).toEqual([
      'Doughton Park Campground',
      'Pilot Mountain State Park',
      'Rolling View',
      'Shinleaf',
    ]);
    expect(lists.water.map((s) => s.mile)).toEqual([348, 446, 684, 694]);
    expect(lists.camping.find((s) => s.name === 'Oyster Point Campground')?.note).toMatch(
      /potable water is not available/,
    );
    expect(lists.camping.some((s) => /campsite 57|neusiok/i.test(s.name))).toBe(false);
    expect(mst!.stops.some((s) => /asheville|raleigh/i.test(s.name))).toBe(false);
    expect(highlights.find((s) => s.name === 'Kuwohi')?.note).toMatch(/on the line/);
    expect(mst!.synopsis).toMatch(/1,175 mile corridor/);
    expect(mst!.synopsis).toMatch(/63\.1 miles off the line/);
    expect(mst!.synopsis).toMatch(/Priddy/);
    expect(mst!.synopsis).toMatch(/Campsite 57/);
    expect(mst!.synopsis).toMatch(/three primitive camping shelters/);
  });

  it('keeps Tahoe Rim Trail resupply, water, and camping as separate lists', () => {
    const trt = getTrailGuide('trt');
    expect(trt).toBeTruthy();
    expect(trt!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    expect(trt!.sourceUrl).toBe('https://tahoerimtrail.org/');
    expect(trt!.bestSeason).toBe('Late June to September');
    expect(trt!.typicalDuration).toBe('Varies by pace');
    for (const stop of trt!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]/);
    }
    const lists = guideListStops(trt!.stops);
    expect(lists.resupply.length).toBe(4);
    expect(lists.water.length).toBe(29);
    expect(lists.camping.length).toBe(1);
    const ids = trt!.stops.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.resupply.every((s) => s.mile != null && s.kind === 'resupply')).toBe(true);
    expect(lists.water.every((s) => s.mile != null && s.kind === 'water')).toBe(true);
    expect(lists.camping.every((s) => s.mile != null && s.kind === 'camping')).toBe(true);
    const highlights = trt!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.map((s) => s.name)).toEqual(['64 Acres']);
    expect(highlights.map((s) => s.mile)).toEqual([164]);
    expect(lists.resupply.map((s) => s.name)).toEqual([
      'Alpenglow Sports',
      'Tramway Market',
      'South Lake Tahoe Post Office',
      'Echo Chalet',
    ]);
    expect(lists.resupply.map((s) => s.mile)).toEqual([1, 72, 80, 101]);
    expect(lists.camping.map((s) => s.name)).toEqual(['Mt. Rose Campground']);
    expect(lists.camping.map((s) => s.mile)).toEqual([23]);
    expect(lists.water.map((s) => s.name)).toEqual([
      'Burton Creek',
      'Watson Lake',
      'Watson Creek',
      'Gray Lake',
      'Mud Lake',
      'Mt. Rose Campground',
      'Twin Lakes',
      'Marlette Lake',
      'North Canyon Creek',
      'Spooner Lake',
      'Daggett Creek',
      'Edgewood Creek',
      'Cold Creek',
      'Saxon Creek',
      'Grass Lake',
      'Grass Lake Creek',
      'Upper Truckee River',
      'Big Meadow Creek',
      'Lower Echo Lake',
      'Dardanelles Lake',
      'Showers Lake',
      'Gilmore Lake',
      'Fontanillis Lake',
      'Middle Velma Lake',
      'Phipps Creek',
      'Richardson Lake',
      'Blackwood Creek',
      'Ward Creek',
      '64 Acres Riverside',
    ]);
    expect(lists.water.find((s) => s.name === 'Watson Lake')?.mile).toBe(8);
    expect(lists.water.find((s) => s.name === 'Showers Lake')?.mile).toBe(106);
    expect(lists.water.find((s) => s.name === '64 Acres Riverside')?.mile).toBe(164);
    expect(lists.water.some((s) => /East Peak|Star Lake|Incline Spring|Lake Aloha/i.test(s.name))).toBe(
      false,
    );
    expect(lists.resupply.find((s) => s.name === 'Echo Chalet')?.note).toMatch(
      /potable water is not available/,
    );
    expect(trt!.stops.some((s) => /watson lake campground/i.test(s.name))).toBe(false);
    expect(highlights.find((s) => s.name === '64 Acres')?.note).toMatch(/on the line/);
    expect(trt!.synopsis).toMatch(/165 mile corridor/);
    expect(trt!.synopsis).toMatch(/173\.9/);
    expect(trt!.synopsis).toMatch(/9\.1 miles off the line/);
    expect(trt!.synopsis).toMatch(/Marlette Peak/);
    expect(trt!.synopsis).toMatch(/34\.2 miles off this corridor/);
  });

  it('keeps Oregon Coast Trail resupply, water, and camping as separate lists', () => {
    const oct = getTrailGuide('oct');
    expect(oct).toBeTruthy();
    expect(oct!.synopsis).not.toMatch(/[—–]|Guthook|Yogi|FarOut|AWOL/i);
    expect(oct!.sourceUrl).toBe('https://stateparks.oregon.gov/index.cfm?do=v.page&id=95');
    expect(oct!.bestSeason).toBe('Depends on tides and gaps');
    expect(oct!.typicalDuration).toBe('Not stated');
    for (const stop of oct!.stops) {
      expect(`${stop.name} ${stop.note}`).not.toMatch(/[—–]/);
    }
    const lists = guideListStops(oct!.stops);
    expect(lists.resupply.length).toBe(0);
    expect(lists.water.length).toBe(36);
    expect(lists.camping.length).toBe(19);
    const ids = oct!.stops.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(lists.water.every((s) => s.mile != null && s.kind === 'water')).toBe(true);
    expect(lists.camping.every((s) => s.mile != null && s.kind === 'camping')).toBe(true);
    const highlights = oct!.stops.filter((s) => s.kind === 'highlight');
    expect(highlights.every((s) => guideListCategory(s) == null)).toBe(true);
    expect(highlights.map((s) => s.name)).toEqual(['Crissey Field']);
    expect(highlights.map((s) => s.mile)).toEqual([424]);
    expect(lists.camping.map((s) => s.name)).toEqual([
      'Fort Stevens State Park',
      'Nehalem Bay State Park',
      'Barview Jetty County Campground',
      'Cape Lookout State Park',
      'Webb County Campground',
      "Devil's Lake State Recreation Area",
      'Beverly Beach State Park',
      'South Beach State Park',
      'Beachside State Recreation Site',
      'Carl G. Washburne Memorial State Park',
      'Jessie M. Honeyman Memorial State Park',
      'Umpqua Lighthouse State Park',
      'William M. Tugman State Park',
      'Sunset Bay State Park',
      'Bullards Beach State Park',
      'Boice Cope Park',
      'Cape Blanco State Park',
      'Humbug Mountain State Park',
      'Harris Beach State Park',
    ]);
    expect(lists.camping.map((s) => s.mile)).toEqual([
      2, 49, 63, 83, 99, 123, 148, 161, 182, 205, 227, 255, 261, 289, 307, 333, 340, 354, 416,
    ]);
    expect(lists.water.map((s) => s.mile)).toEqual([
      2, 28, 33, 43, 49, 83, 94, 101, 119, 123, 133, 138, 142, 144, 148, 155, 161, 169, 174, 182,
      205, 207, 227, 255, 261, 289, 290, 307, 312, 313, 333, 340, 354, 361, 416, 424,
    ]);
    expect(lists.camping.find((s) => s.name === 'Barview Jetty County Campground')?.note).toMatch(
      /does not say drinking water or potable water/,
    );
    expect(oct!.stops.some((s) => /sandbeach|east dunes|manhattan beach|ecola hiker/i.test(s.name))).toBe(
      false,
    );
    expect(highlights.find((s) => s.name === 'Crissey Field')?.note).toMatch(/0\.4 miles off the line/);
    expect(oct!.synopsis).toMatch(/425 mile corridor/);
    expect(oct!.synopsis).toMatch(/362 miles/);
    expect(oct!.synopsis).toMatch(/363-mile/);
    expect(oct!.synopsis).toMatch(/roughly 400 miles/);
    expect(oct!.synopsis).toMatch(/10\.2 miles off the line/);
    expect(oct!.synopsis).toMatch(/3\.2 miles off the line/);
    expect(oct!.synopsis).toMatch(/Ecola shelters/);
    expect(oct!.synopsis).toMatch(/Oswald West campground/);
    expect(oct!.synopsis).toMatch(/returns 404/);
  });
});
