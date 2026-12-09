/**
 * Build content/data/nct-field-stops.json.
 *
 * Resupply: NCTA Trail Towns, plus Buckeye Trail Association Trail Towns
 * that the NCTA Trail Towns page lists on the shared Ohio route.
 * Town coordinates are USGS GNIS populated places (the right county when
 * the name is used more than once).
 * Camping and water: NCTA public point layer. Livestock water is not
 * drinking water. Points NCTA marks as parking, a waterfall, or no camping
 * are left off even if the type field says otherwise.
 *
 * Then miles are snapped with scripts/add-nct-stop-miles.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { mileAlongNct, withMiles } from './add-nct-stop-miles.mjs';

const raw = JSON.parse(readFileSync(new URL('./nct-points-raw.json', import.meta.url), 'utf8'));
const gnis = JSON.parse(readFileSync(new URL('./nct-gnis-towns.json', import.meta.url), 'utf8'));

const STATE = {
  ND: 'North Dakota',
  MN: 'Minnesota',
  WI: 'Wisconsin',
  MI: 'Michigan',
  OH: 'Ohio',
  PA: 'Pennsylvania',
  NY: 'New York',
  VT: 'Vermont',
};

function ascii(value) {
  return String(value || '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function round5(n) {
  return Number(Number(n).toFixed(5));
}

function slug(value) {
  return ascii(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const NCTA = 'Official NCTA Trail Town.';
const BOTH =
  'Official Trail Town of both the NCTA and the Buckeye Trail Association.';
const BTA =
  'Buckeye Trail Association Trail Town on the shared Ohio route. NCTA lists it on the Trail Town page. It is not a separate NCTA designation.';
const PIN = 'The pin is the USGS place.';

const DISPLAY = {
  'st-ignace': 'St. Ignace',
  'st-marys': 'St. Marys',
};
const NOTES = {
  cohasset: `${NCTA} NCTA lists Cohasset and Grand Rapids as one Trail Town. ${PIN}`,
  'grand-rapids': `${NCTA} NCTA lists Grand Rapids and Cohasset as one Trail Town. ${PIN}`,
  lowell: `${NCTA} The North Country Trail Association headquarters is in Lowell. ${PIN}`,
  dayton: `${BOTH} ${PIN}`,
  zoar: `${BOTH} This pin is Zoar in Tuscarawas County, not the Zoar in Warren County. ${PIN}`,
  shawnee: `${BTA} This pin is Shawnee in Perry County. ${PIN}`,
  'spring-valley': `${BTA} This pin is Spring Valley in Greene County. ${PIN}`,
  darlington: `${NCTA} This pin is Darlington in Beaver County. ${PIN}`,
  'lisbon-oh': `${NCTA} This is Lisbon, Ohio, not the Trail Town in North Dakota. ${PIN}`,
  'north-creek': `${NCTA} North Creek is the hamlet in the town of Johnsburg. ${PIN}`,
};
const BTA_IDS = new Set([
  'napoleon',
  'defiance',
  'delphos',
  'spencerville',
  'st-marys',
  'fort-loramie',
  'piqua',
  'troy',
  'yellow-springs',
  'xenia',
  'spring-valley',
  'loveland',
  'milford',
  'peebles',
  'shawnee',
  'deersville',
]);

const towns = gnis.places.map((place) => ({
  id: place.id,
  name: DISPLAY[place.id] || place.gazName,
  lat: round5(place.lat),
  lng: round5(place.lng),
  kind: 'resupply',
  note: NOTES[place.id] || `${BTA_IDS.has(place.id) ? BTA : NCTA} ${PIN}`,
}));

function genericName(name) {
  return /^(water|creek|unnamed creek|camping|campsite|shelter|campground|cabin)?$/i.test(name);
}

function statePhrase(state) {
  return STATE[state] || state || 'an unknown state';
}

function phoneIn(text) {
  const match = text.match(/\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}/);
  if (!match) return '';
  const digits = match[0].replace(/\D/g, '');
  if (digits.length !== 10) return match[0];
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function campBits(row) {
  const text = ascii(row.descriptionText);
  const icon = ascii(row.iconSet).toLowerCase();
  const bits = [];
  const saysPrivate = /private/i.test(text) || row.owner === 'Private';
  if (saysPrivate) bits.push('NCTA lists this as private.');
  if (/douglas county special camping permit/i.test(text)) {
    bits.push('A Douglas County camping permit is required.');
  } else if (/permission/i.test(text)) bits.push('Permission is required.');
  else if (/permit/i.test(text)) bits.push('A permit is required.');
  if (/reserv|call ahead/i.test(text)) bits.push('Reserve ahead.');
  if (/fee/i.test(text) || icon.includes('fee')) bits.push('This is a fee site.');
  if (/no water/i.test(text)) bits.push('NCTA says there is no water at the site.');
  if (/over a mile off/i.test(text)) bits.push('NCTA says it is over a mile off the trail.');
  else if (/mile\+ off/i.test(text)) bits.push('NCTA says it is more than a mile off the trail.');
  else if (/0\.6 miles from/i.test(text)) bits.push('NCTA says the side trail is 0.6 miles.');
  if (/may to october/i.test(text)) bits.push('NCTA says May to October.');
  else if (/between april and october/i.test(text)) bits.push('NCTA says April through October.');
  else if (/april[\s-]+october/i.test(text)) bits.push('NCTA says April to October.');
  if (/picture id|photo id/i.test(text)) bits.push('NCTA asks hikers to bring a photo ID.');
  const phone = phoneIn(text);
  if (phone && /reserv|call ahead|contact|want to use/i.test(text)) {
    bits.push(`NCTA lists ${phone} for arrangements.`);
  }
  return bits;
}

function campLead(row) {
  const icon = ascii(row.iconSet).toLowerCase();
  if (row.wptType === 'Shelter') return 'NCTA maps this as a shelter.';
  if (icon.includes('cabin')) return 'NCTA maps this as a cabin.';
  if (icon.includes('campground')) return 'NCTA maps this as a campground.';
  if (icon.includes('tent')) return 'NCTA maps this as a tent site.';
  return 'NCTA public map campsite.';
}

function campNote(row) {
  const name = ascii(row.waypointName);
  const bits = [campLead(row)];
  if (/picnic shelter/i.test(name)) {
    bits.push('The published name is a picnic shelter, so confirm it is open overnight.');
  }
  if (genericName(name)) bits.push(`The map label is in ${statePhrase(row.state)}.`);
  bits.push(...campBits(row));
  return bits.join(' ');
}

function excludeCamp(row) {
  const icon = ascii(row.iconSet).toLowerCase();
  const name = ascii(row.waypointName);
  if (icon === 'no_camping' || icon.includes('no_camping')) return 'no camping icon';
  if (icon === 'waterfall') return 'waterfall icon';
  if (icon === 'parking') return 'parking icon';
  if (/no overnight/i.test(name)) return 'no overnight';
  return '';
}

function waterNote(row) {
  const name = ascii(row.waypointName);
  const text = ascii(row.descriptionText);
  const icon = ascii(row.iconSet).toLowerCase();
  const bits = [];
  const spigot = /spigot/i.test(name);
  if (spigot) {
    bits.push('NCTA maps this as a spigot. Confirm it is running. Treat if you are unsure.');
  } else if (row.wptType === 'Developed Water Source') {
    bits.push('NCTA labels this a developed source, and the published name is a creek.');
  } else if (/cache/i.test(name)) {
    bits.push('NCTA maps a water cache. A cache can be empty.');
  } else {
    bits.push('NCTA public map water point.');
  }
  if (!spigot && icon === 'water_half') {
    bits.push('NCTA uses a partial-water icon, so it may be seasonal or unreliable.');
  } else if (!spigot) {
    bits.push('NCTA says some mapped sources are seasonal.');
  }
  if (/location is approximate/i.test(text)) bits.push('NCTA says the location is approximate.');
  if (/dried up|can be dry|sometimes if the creek is dried/i.test(text)) {
    bits.push('NCTA says it can be dry.');
  }
  if (!spigot) bits.push('Treat. Flow is not checked.');
  if (genericName(name)) bits.push(`The map label is in ${statePhrase(row.state)}.`);
  return bits.join(' ');
}

function excludeWater(row) {
  const name = ascii(row.waypointName);
  if (/livestock/i.test(name)) return 'livestock';
  return '';
}

function pointId(row, name) {
  const fromWaypoint = slug(row.waypointID || '');
  if (fromWaypoint) return fromWaypoint;
  return `${slug(name) || 'point'}-${row.state || 'xx'}-${round5(row.lat)}`;
}

const camping = [];
const water = [];
const excluded = [];

for (const row of [...raw.Camping, ...raw.Shelter]) {
  const why = excludeCamp(row);
  if (why) {
    excluded.push({ why, name: ascii(row.waypointName), state: row.state, type: row.wptType });
    continue;
  }
  const name = ascii(row.waypointName) || (row.wptType === 'Shelter' ? 'Shelter' : 'Campsite');
  camping.push({
    id: pointId(row, name),
    name,
    lat: round5(row.lat),
    lng: round5(row.lon),
    kind: 'camping',
    note: campNote(row),
    state: row.state,
  });
}

for (const row of [...raw.Water, ...raw['Developed Water Source']]) {
  const why = excludeWater(row);
  if (why) {
    excluded.push({ why, name: ascii(row.waypointName), state: row.state, type: row.wptType });
    continue;
  }
  const name = ascii(row.waypointName) || 'Water';
  water.push({
    id: pointId(row, name),
    name,
    lat: round5(row.lat),
    lng: round5(row.lon),
    kind: 'water',
    note: waterNote(row),
    state: row.state,
  });
}

function dedupe(stops) {
  const kept = [];
  for (const stop of stops) {
    const twin = kept.find((other) => {
      if (other.id === stop.id) return true;
      if (other.name !== stop.name || other.kind !== stop.kind) return false;
      const dLat = other.lat - stop.lat;
      const dLng = other.lng - stop.lng;
      return Math.hypot(dLat, dLng) * 69 < 0.05;
    });
    if (twin) continue;
    kept.push(stop);
  }
  return kept;
}

function strip(stop) {
  const { offCorridorMi, state, ...rest } = stop;
  return rest;
}

const resupply = withMiles(towns);
const campingOut = withMiles(dedupe(camping));
const waterOut = withMiles(dedupe(water));

const data = {
  source:
    'NCTA Trail Towns page (current list), Buckeye Trail Association Trail Towns that NCTA lists on that page for the shared Ohio route, and the NCTA public point layer (camping, shelter, water, and developed water). Town pins are USGS GNIS populated places. Not FarOut.',
  mileNote:
    "Miles are west-to-east estimates snapped to this app's NCT corridor (4,800 mi), not NCTA half-mile index miles. The western terminus falls near mile 107. Maine Junction falls near mile 4,785. Ohio is compressed, and some towns fall out of trail order, because the corridor cuts across northern Ohio.",
  coverage:
    'Resupply is the NCTA Trail Town list, plus the Buckeye Trail Towns NCTA names on the shared Ohio route. Camping is shelters and campsites on the NCTA public map. Points NCTA icons as parking, a waterfall, or no camping are left off. Most other nights are dispersed and are not listed. Water is the NCTA public map water layer, including developed sources. Livestock water is not listed. Treat water. Flow is not checked, and a source can be seasonal. A cache can be empty.',
  resupply: resupply.map(strip),
  camping: campingOut.map(strip),
  water: waterOut.map(strip),
};

writeFileSync(
  new URL('../content/data/nct-field-stops.json', import.meta.url),
  JSON.stringify(data, null, 2) + '\n',
);

const termini = [
  { name: 'Western terminus', lat: 47.51963, lng: -101.45348 },
  { name: 'Maine Junction', lat: 43.67477, lng: -72.83922 },
].map((point) => ({ ...point, ...mileAlongNct(point) }));

console.log('counts', {
  resupply: data.resupply.length,
  camping: data.camping.length,
  water: data.water.length,
  excluded: excluded.length,
});
console.log('excluded', excluded);
console.log('termini', termini);
console.log('resupply');
for (const stop of resupply) {
  console.log(`${String(stop.mile).padStart(4)}  off ${String(stop.offCorridorMi).padStart(6)}  ${stop.name}`);
}
const bad = [...resupply, ...campingOut, ...waterOut].filter((stop) =>
  /[—–]/.test(`${stop.name} ${stop.note}`),
);
console.log('dash hits', bad.length);
const ids = new Set();
let dupes = 0;
for (const stop of [...data.resupply, ...data.camping, ...data.water]) {
  if (ids.has(stop.id)) dupes += 1;
  ids.add(stop.id);
}
console.log('duplicate ids', dupes);

const worry = /closed|unsafe|do not|don't|not potable|not for drink/i;
let worryHits = 0;
for (const row of [...raw.Camping, ...raw.Shelter, ...raw.Water, ...raw['Developed Water Source']]) {
  if (worry.test(`${row.waypointName} ${row.descriptionText}`)) {
    worryHits += 1;
    console.log('WORRY', row.state, row.wptType, ascii(row.waypointName), ascii(row.descriptionText).slice(0, 160));
  }
}
console.log('worry hits', worryHits);
