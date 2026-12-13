/**
 * Build content/data/net-field-stops.json from New England Trail public sources.
 * Not FarOut, and not the paid map set.
 *
 * Resupply: towns named on the section pages (hike geojson town field).
 * Connecticut sections 1 through 4 are the eastern Mattabesett branch.
 * Town pins are USGS GNIS populated places (scripts/net-gnis-towns.json).
 * Connecticut GNIS no longer stores the old county name, so those notes
 * say Connecticut. Massachusetts notes use the GNIS county.
 *
 * Camping: the ten sites on the association overnight map and site pages.
 * Rules follow the site page when it disagrees with the older map capacity.
 * Pins are the map points.
 *
 * Water: empty. The thru-hiking page says there is not a guide to water sources.
 *
 * Miles are snapped with scripts/add-net-stop-miles.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { withMiles } from './add-net-stop-miles.mjs';

const places = JSON.parse(readFileSync(new URL('./net-gnis-towns.json', import.meta.url), 'utf8'));
const hikes = JSON.parse(readFileSync(new URL('./net-sources/hikes.geojson', import.meta.url), 'utf8'));
const overnight = JSON.parse(readFileSync(new URL('./net-sources/overnight.geojson', import.meta.url), 'utf8'));
const trail = JSON.parse(readFileSync(new URL('./net-sources/trail.geojson', import.meta.url), 'utf8'));

function ascii(value) {
  return String(value || '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–‐‑‒]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function round5(n) {
  return Number(Number(n).toFixed(5));
}

function listAnd(items) {
  if (items.length === 1) return String(items[0]);
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function sectionPhrase(state, nums) {
  const word = nums.length === 1 ? 'section' : 'sections';
  return `${state} ${word} ${listAnd(nums)}`;
}

const MAIN_NAMES = new Set([
  'Metacomet Trail',
  'Mattabesett Trail',
  'Menunkatuck Trail',
  'New England Trail',
]);

const segments = [];
for (const feature of trail.features) {
  const props = feature.properties;
  const side = props.SIDE;
  if (!(side == null || side === '' || side === 'N')) continue;
  if (!MAIN_NAMES.has(props.trail_name)) continue;
  const lines =
    feature.geometry.type === 'LineString'
      ? [feature.geometry.coordinates]
      : feature.geometry.coordinates;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) segments.push([line[i - 1], line[i]]);
  }
}

function milesFromAssociationLine(lat, lng) {
  let best = Infinity;
  for (const [a, b] of segments) {
    const vx = b[0] - a[0];
    const vy = b[1] - a[1];
    const len2 = vx * vx + vy * vy || 1e-12;
    let t = ((lng - a[0]) * vx + (lat - a[1]) * vy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = a[0] + t * vx;
    const cy = a[1] + t * vy;
    const dLat = (lat - cy) * 69;
    const dLng = (lng - cx) * 69 * Math.cos((lat * Math.PI) / 180);
    const d = Math.hypot(dLat, dLng);
    if (d < best) best = d;
  }
  return best;
}

function distanceSentence(miles, subject) {
  if (miles < 0.5) return `${subject} is under a mile from the association line.`;
  const n = Math.round(miles);
  return `${subject} is about ${n} ${n === 1 ? 'mile' : 'miles'} from the association line.`;
}

const sectionsByTown = new Map();
for (const feature of hikes.features) {
  const title = feature.properties.title || '';
  const match = title.match(/^(CT|MA) NET: Section (\d+)$/);
  if (!match) continue;
  const state = match[1];
  const n = Number(match[2]);
  for (const town of String(feature.properties.town || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)) {
    if (!sectionsByTown.has(town)) sectionsByTown.set(town, []);
    sectionsByTown.get(town).push({ state, n });
  }
}
for (const list of sectionsByTown.values()) {
  list.sort((a, b) => (a.state === b.state ? a.n - b.n : a.state === 'CT' ? -1 : 1));
}

const extras = {
  guilford:
    'The southern terminus is in this town, at Chittenden Park. Amtrak stops in Guilford.',
  granby: 'This is Granby, Massachusetts, not Granby, Connecticut.',
  belchertown:
    'The thru-hiking page describes a 2.7-mile road walk on Federal Street and Gulf Road here, from the relocation off the historic Metacomet-Monadnock route.',
  erving:
    'Section 16 is closed until further notice between Mountain Road in Erving and South Mountain Road in Northfield because of logging. The reroute is a 1-mile road walk, and signage marks it. The Crag Mountain portion of this section is temporarily on South Mountain Road and Gulf Road.',
  northfield:
    'Section 16 is closed until further notice between Mountain Road in Erving and South Mountain Road in Northfield because of logging. The reroute is a 1-mile road walk, and signage marks it. The Richardson-Zlogar page says Northfield, 5 miles west on Alexander Hill Road, has restaurants, a grocery, a convenience store, and a bed and breakfast.',
  royalston: 'The thru-hiking page says there is no major public transportation to Royalston.',
};

const resupply = places.map((place) => {
  const sections = sectionsByTown.get(place.gazName);
  if (!sections) throw new Error(`No section page for ${place.gazName}`);
  const ct = sections.filter((s) => s.state === 'CT').map((s) => s.n);
  const ma = sections.filter((s) => s.state === 'MA').map((s) => s.n);
  const where = [];
  if (ct.length) where.push(sectionPhrase('CT', ct));
  if (ma.length) where.push(sectionPhrase('MA', ma));
  const sentences = [`The section pages name ${place.gazName} on ${where.join(' and ')}.`];
  const branch = ct.filter((n) => n <= 4);
  const main = ct.filter((n) => n >= 5);
  if (branch.length && !main.length && !ma.length) {
    sentences.push(
      'Those sections are the eastern Mattabesett branch. Section 4 links west to section 9. The Sound-to-border route on the section pages starts at CT section 5 and does not include this branch.',
    );
  } else if (branch.length && main.length) {
    sentences.push(
      `${sectionPhrase('CT', branch)} ${branch.length === 1 ? 'is' : 'are'} the eastern Mattabesett branch, which joins section 9. The Sound-to-border route also names the town on ${sectionPhrase('CT', main)}.`,
    );
  }
  if (extras[place.id]) sentences.push(extras[place.id]);
  sentences.push(
    'The association does not publish a store list. What is open varies, so confirm before you ship a box.',
  );
  const wherePin = place.state === 'MA' ? `in ${place.county} County, Massachusetts` : 'in Connecticut';
  sentences.push(`The pin is the USGS populated place ${wherePin}.`);
  sentences.push(distanceSentence(milesFromAssociationLine(place.lat, place.lng), 'The town center'));
  return {
    id: place.id,
    name: place.gazName,
    lat: round5(place.lat),
    lng: round5(place.lng),
    kind: 'resupply',
    note: sentences.join(' '),
  };
});

if (resupply.length !== sectionsByTown.size) {
  const named = new Set(places.map((p) => p.gazName));
  const missing = [...sectionsByTown.keys()].filter((name) => !named.has(name));
  throw new Error(`Town count ${resupply.length} vs sections ${sectionsByTown.size}: ${missing.join(', ')}`);
}

const campingNotes = {
  'https://newenglandtrail.org/overnight-sites/godman-group-campsite/':
    'Group site on CT section 9 in Rockland Preserve, managed by the Town of Madison. The page lists tent platforms, a privy, and a fire ring. The thru-hiking page says fires are not allowed at overnight sites in Connecticut. No potable water on site. The page says to treat water from local streams. A reservation is required two weeks ahead. Two night limit. The pin is the association overnight point.',
  'https://newenglandtrail.org/overnight-sites/cattails-shelter/':
    'Small shelter just south of Route 68 in Durham, on CT section 10. A neighboring family runs it. Space for 2 to 3 people. No fires. No potable water. The hosts may let you fill containers at their hose. First come, first served. The pin is the association overnight point.',
  'https://newenglandtrail.org/overnight-sites/lamentation-mt-state-park-primitive-tentsite/':
    'Primitive tentsite on CT section 13 in the Lamentation Mountain State Scenic Reserve. The page says 3 to 5 tent spaces for equipped hikers, and no other amenities. No reliable water. Use a stove. Fires are not allowed. Pack out trash and toilet paper. One night limit. No reservation is required. An intent note on the calendar does not hold a spot. The pin is the association overnight point.',
  'https://newenglandtrail.org/overnight-sites/windsor-locks-scouts-primitive-tentsite/':
    'Primitive tentsite on CT section 20, provided by the Windsor Locks Scout Foundation. The page says 3 to 5 tent spaces and no other amenities. No reliable water source. Water has been left here, but it can run out in hot weather or when use is high. If you empty it, call 860-346-8733 or email ccain@ctwoodlands.org. The page prints the phone as 860-346-TREE. Fires are not allowed. Two night limit. No reservation is required. An intent note on the calendar does not hold a spot. The pin is the association overnight point.',
  'https://newenglandtrail.org/overnight-sites/harold-akey-tentsite/':
    'Tentsite on MA section 3, on land managed by Peckham Industries. One tent platform and hammock spots. The page says water is opposite the site, down the embankment. The site page and the closures page say not to use that water until further notice. The pin is the association overnight point.',
  'https://newenglandtrail.org/overnight-sites/mt-holyoke-outing-club-cabin/':
    'Cabin on MA section 7 in South Hadley. Open only during the academic year, September through April, and not during school holidays in those months. No running water and no nearby source. The page says there are no beds, and that cots are coming. Reservation is through the Mount Holyoke Outing Club. The page lists 5 dollars a person for college students, staff, and faculty, and 10 to 20 dollars for other guests. A lost key is 30 dollars. The pin is the association overnight point.',
  'https://newenglandtrail.org/overnight-sites/wendell/':
    'Lean-to on MA section 15 in Wendell State Forest, managed by the Massachusetts Department of Conservation and Recreation. Sleeps 6 to 8. The page lists a fire pit. In Massachusetts, fires are only at an existing designated fire ring. Water is a short distance away. A portable toilet at the forest headquarters is open from late spring to late fall. The site is near the main entrance, and Ruggles Pond is nearby. No reservation is required. An intent note on the calendar does not hold a spot. The pin is the association overnight point. The map labels this Wendell State Forest Shelter.',
  'https://newenglandtrail.org/overnight-sites/richardson-zlogar-cabin/':
    'Cabin on MA section 17, on Stratton Mountain in Northfield. Mount Grace Land Conservation Trust owns the lot. Reservations are required at least two weeks ahead and are not taken more than three months ahead. You must be 18 or older to reserve. The cabin holds 8. Two tent platforms can be reserved separately. The cabin is closed from November 1, 2026, to April 1, 2027. The tent platforms stay open. No electricity, no running water, and no stove. Fires only in the built fire pit. Suggested donation is 3 dollars a person. Parking is at the power line on Alexander Hill Road, about a 10 minute walk south of the cabin. The pin is the association overnight point.',
  'https://newenglandtrail.org/overnight-sites/mt-grace-shelter/':
    'Lean-to near the main entrance of Mount Grace State Forest, managed by the Massachusetts Department of Conservation and Recreation. The Richardson-Zlogar page says the next site north of that cabin is on the north side of Mount Grace, about 4 miles past the Bass Road trailhead. The summit is 1,617 feet, with a fire tower. The roof was replaced in 2015. Water is a short distance away. No reservation is required. An intent note on the calendar does not hold a spot. The pin is the association overnight point. The map labels this Mt. Grace Shelter.',
  'https://newenglandtrail.org/overnight-sites/royalston-falls/':
    'Trustees of Reservations lean-to on MA section 19. Four bunks in a three-sided shelter with no front door. The page says water is in Falls Brook, beside the site. The lean-to is half a mile downhill from the trailhead, near where the trail leaves the Tully Trail. No reservation is required. An intent note on the calendar does not hold a spot. The pin is the association overnight point. The map calls this the Trustees of Reservations Shelter at Royalston Falls.',
};

const campingNames = {
  'https://newenglandtrail.org/overnight-sites/godman-group-campsite/': ['godman', 'Godman Group Campsite'],
  'https://newenglandtrail.org/overnight-sites/cattails-shelter/': ['cattails', 'Cattails Shelter'],
  'https://newenglandtrail.org/overnight-sites/lamentation-mt-state-park-primitive-tentsite/': [
    'lamentation',
    'Lamentation Mountain primitive tentsite',
  ],
  'https://newenglandtrail.org/overnight-sites/windsor-locks-scouts-primitive-tentsite/': [
    'windsor-locks',
    'Windsor Locks Scouts primitive tentsite',
  ],
  'https://newenglandtrail.org/overnight-sites/harold-akey-tentsite/': ['harold-akey', 'Harold Akey Tentsite'],
  'https://newenglandtrail.org/overnight-sites/mt-holyoke-outing-club-cabin/': [
    'holyoke-cabin',
    'Mt. Holyoke Outing Club Cabin',
  ],
  'https://newenglandtrail.org/overnight-sites/wendell/': ['wendell-lean-to', 'Wendell State Forest Lean-to'],
  'https://newenglandtrail.org/overnight-sites/richardson-zlogar-cabin/': [
    'richardson-zlogar',
    'Richardson-Zlogar Cabin',
  ],
  'https://newenglandtrail.org/overnight-sites/mt-grace-shelter/': ['mt-grace', 'Mt. Grace Lean-to'],
  'https://newenglandtrail.org/overnight-sites/royalston-falls/': ['royalston-falls', 'Royalston Falls Lean-to'],
};

const camping = overnight.features.map((feature) => {
  const url = feature.properties.NET_URL.replace(/\\/g, '');
  const named = campingNames[url];
  const note = campingNotes[url];
  if (!named || !note) throw new Error(`No note for ${feature.properties.Name} ${url}`);
  const [lng, lat] = feature.geometry.coordinates;
  const lineMiles = milesFromAssociationLine(lat, lng);
  if (lineMiles > 0.2) throw new Error(`${named[1]} is ${lineMiles.toFixed(2)} mi off the association line`);
  return {
    id: named[0],
    name: named[1],
    lat: round5(lat),
    lng: round5(lng),
    kind: 'camping',
    note: ascii(note),
  };
});

const stamped = {
  resupply: withMiles(resupply),
  camping: withMiles(camping),
  water: [],
};

for (const stop of [...stamped.resupply, ...stamped.camping]) {
  if (stop.offCorridorMi >= 5) {
    const n = Math.round(stop.offCorridorMi);
    stop.note += ` On this corridor it is about ${n} ${n === 1 ? 'mile' : 'miles'} off the line.`;
  }
  console.log(
    String(stop.mile).padStart(4),
    'off',
    stop.offCorridorMi.toFixed(1).padStart(5),
    stop.kind.slice(0, 3),
    stop.name,
  );
}

const data = {
  source:
    'New England Trail section pages and hike geojson for towns, USGS GNIS populated places, and the association overnight map plus site pages (newenglandtrail.org). The thru-hiking page says there is not a water guide. Not FarOut and not the paid map set.',
  resupply: stamped.resupply.map(({ offCorridorMi, ...stop }) => stop),
  camping: stamped.camping.map(({ offCorridorMi, ...stop }) => stop),
  water: [],
};

writeFileSync(
  new URL('../content/data/net-field-stops.json', import.meta.url),
  JSON.stringify(data, null, 2) + '\n',
);
console.log(`resupply ${data.resupply.length} camping ${data.camping.length} water ${data.water.length}`);
