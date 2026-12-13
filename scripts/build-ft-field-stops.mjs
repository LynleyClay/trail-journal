/**
 * Build content/data/ft-field-stops.json from the Forest Service public
 * Florida National Scenic Trail map, not the paid Data Book or FarOut.
 *
 * Resupply: FT Gateway Communities on that map. Marion County and Glades
 * County stay one pin each, because that is how FTA and the map list them.
 * Camping: named campsites, designated campsites, shelters, and campgrounds.
 * Two points with no name are left off.
 * Water: the map has no drinking-water layer. The paid Data Book is not used.
 *
 * Miles are snapped with scripts/add-ft-stop-miles.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { withMiles } from './add-ft-stop-miles.mjs';

const dir = new URL('./ft-sources/', import.meta.url);
const gateways = JSON.parse(readFileSync(new URL('gateways.json', dir), 'utf8'));
const camps = JSON.parse(readFileSync(new URL('campsites.json', dir), 'utf8'));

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

function slug(value) {
  return ascii(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function cleanName(value) {
  return ascii(value)
    .replace(/\bYogi Bears\b/, "Yogi Bear's")
    .replace(/&(?=\S)/g, '& ');
}

const TOWN_NAMES = {
  'St Marks': 'St. Marks',
};

const TOWN_NOTES = {
  'Pensacola Beach':
    'The trail follows the beach here, with lodging and dining, before Gulf Islands National Seashore.',
  Crestview: 'FTA says the trail walks through downtown.',
  'DeFuniak Springs': 'FTA says it is a short hitch from the two nearest trailheads.',
  Blountstown:
    'FTA says amenities are on the trail. The Panhandle Pioneer Settlement offers camping to hikers.',
  Sopchoppy:
    'FTA says the town is just under four miles west of the trail. Sopchoppy Grocery is the resupply stop, and hikers can stay at Myron B. Hodge City Park.',
  'St Marks':
    'The trail runs through town on the historic railroad trail. Laundry and some lodging are in town. St. Marks National Wildlife Refuge requires a written permit before you enter, and overnights there are only for hikers going the length of the refuge. Call 850-925-6121.',
  'White Springs': 'The first Gateway Community. The trail follows a road through town.',
  'Lake Butler':
    'The trail runs through town. FTA calls this the rough halfway point. City Hall has a hiker log, a resupply box, and a place to stay on the property. Restrooms and drinking water are there.',
  'Keystone Heights':
    'The trail goes through town on the Palatka-Lake Butler State Trail. Ace Hardware sells fuel canisters.',
  Palatka: 'The trail skirts town along Rice Creek. Amtrak stops here.',
  'Marion County':
    'FTA lists Marion County as one Gateway Community and names Ocala, Belleview, Silver Springs, and Dunnellon. This pin is in eastern Marion County, about 18 miles from Silver Springs, 23 from Ocala, 26 from Belleview, and 44 from Dunnellon. The 88 store is on the trail.',
  'Winter Springs': 'The trail goes through town. A sidewalk leads to the town center and a grocery.',
  Oviedo: 'The trail follows the edge of town near Little Big Econ State Forest.',
  Inverness:
    'FTA says the town is about two miles from the western route, where the trail meets the Withlacoochee State Trail. On this corridor the pin is about 47 miles west of the line and falls beside Marion County.',
  Okeechobee:
    'The two walks around the lake meet here. Grocery stores are in town. On this corridor the pin is about 30 miles east of the line.',
  'Glades County':
    'FTA lists Glades County as one Gateway Community and names Moore Haven, Lakeport, and Buckhead Ridge on the west side of the lake. This pin is at Moore Haven. Lakeport is about 10 miles from the pin, and Buckhead Ridge is about 24 miles from it.',
  Clewiston:
    'Often the first town stop for a northbound hiker, at the south end of the lake. On this corridor the pin is about 19 miles east of the line.',
};

function townNote(name) {
  const extra = TOWN_NOTES[name];
  if (!extra) throw new Error(`No FTA note for ${name}`);
  return `${extra} Official Florida Trail Gateway Community. The pin is the Forest Service point. What is open varies, so confirm before you ship a box.`;
}

function locationKind(value) {
  const text = ascii(value).toLowerCase();
  if (text.startsWith('on spur') || text.startsWith('on spru')) return 'spur';
  if (text === 'off trail') return 'off';
  if (text === 'on trail') return 'trail';
  return 'unknown';
}

function typePhrase(value) {
  const text = ascii(value);
  if (text === 'Shelter') return 'a shelter';
  if (text === 'Campground') return 'a campground';
  if (text === 'Designated Campsite') return 'a designated campsite';
  return 'a campsite';
}

function distancePhrase(feet) {
  const ft = Number(feet);
  if (!Number.isFinite(ft) || ft < 500) return '';
  const miles = Math.round((ft / 5280) * 10) / 10;
  if (miles < 0.1) return `about ${Math.round(ft)} feet from the trail`;
  const unit = miles === 1 ? 'mile' : 'miles';
  return `about ${miles} ${unit} from the trail`;
}

function money(value) {
  const fee = Number(value);
  if (!fee) return '';
  const text = Number.isInteger(fee) ? String(fee) : String(Math.round(fee * 100) / 100);
  return `The Forest Service lists a fee of $${text}.`;
}

function cleanComment(raw) {
  let text = ascii(raw).replace(/\bShartooth Spring\b/g, "Shark's Tooth Spring");
  text = text
    .replace(/\bavaliable\b/gi, 'available')
    .replace(/\bfacilitites\b/gi, 'facilities')
    .replace(/\bfacilitiesavailable\b/gi, 'facilities available')
    .replace(/\btoliets\b/gi, 'toilets')
    .replace(/\bportalets\b/gi, 'portable toilets')
    .replace(/\bPrimative\b/g, 'Primitive')
    .replace(/\babout 500 south\b/i, 'about 500 feet south')
    .replace(/[.!?\s]+$/, '');
  if (!text) return '';
  if (/^(designated campsite|shelter|road access|campsite)$/i.test(text)) return '';
  return `The Forest Service notes: ${text}.`;
}

function amenityPhrase(row) {
  const bits = [];
  if (row.Picnic_Tables === 'Yes') bits.push('a picnic table');
  if (row.FireRing === 'Yes') bits.push('a fire ring');
  if (row.Bench === 'Yes') bits.push('a bench');
  if (row.Swimming === 'Yes') bits.push('a swim area');
  if (!bits.length) return '';
  if (bits.length === 1) return `The Forest Service lists ${bits[0]}.`;
  return `The Forest Service lists ${bits.slice(0, -1).join(', ')}, and ${bits[bits.length - 1]}.`;
}

function campNote(row, name) {
  const where = locationKind(row.Trail_Type);
  const dist = distancePhrase(row.Dist2Trail_ft);
  let lead = `The Forest Service maps this as ${typePhrase(row.Campsite_Type)}`;
  if (where === 'spur') lead += ' on a spur';
  else if (where === 'off') lead += ' off the trail';
  else lead += ' on the trail';
  if (dist) lead += `, ${dist}`;
  lead += '.';
  const bits = [lead];
  const count = Number(row.NumOfSites);
  if (count === 1) bits.push('The Forest Service lists 1 site.');
  else if (count > 1) bits.push(`The Forest Service lists ${count} sites.`);
  const fee = money(row.Fees);
  if (fee) bits.push(fee);
  const amenity = amenityPhrase(row);
  if (amenity) bits.push(amenity);
  const comment = cleanComment(row.Comments);
  if (comment) bits.push(comment);
  if (/billie swamp/i.test(name)) {
    bits.push(
      'The Seminole permit says not to camp along the trail on the reservation. Hikers may visit this campground. A notarized release is required to cross the reservation.',
    );
  }
  return bits.join(' ');
}

const resupply = gateways.map((row) => {
  const sourceName = ascii(row.TOWN_NAME);
  const name = TOWN_NAMES[sourceName] || sourceName;
  if (row.lat == null || row.lng == null) throw new Error(`No point for ${sourceName}`);
  return {
    id: slug(name),
    name,
    lat: round5(row.lat),
    lng: round5(row.lng),
    kind: 'resupply',
    note: townNote(sourceName),
  };
});

const camping = [];
let skipped = 0;
for (const row of camps) {
  const name = cleanName(row.Campsite_Name);
  if (!name || row.lat == null || row.lng == null) {
    skipped += 1;
    continue;
  }
  camping.push({
    id: `camp-${slug(name)}`,
    name,
    lat: round5(row.lat),
    lng: round5(row.lng),
    kind: 'camping',
    note: campNote(row, name),
  });
}

function assertUnique(stops, label) {
  const ids = new Set();
  for (const stop of stops) {
    if (ids.has(stop.id)) throw new Error(`Duplicate ${label} id ${stop.id}`);
    ids.add(stop.id);
    if (/[—–]/.test(`${stop.name} ${stop.note}`)) throw new Error(`Em dash in ${stop.name}`);
  }
}

assertUnique(resupply, 'resupply');
assertUnique(camping, 'camping');

const data = {
  source:
    'USDA Forest Service Florida National Scenic Trail public map: FT Gateway Communities and FT Campsites. Not the Florida Trail Data Book or FarOut. The map has no drinking-water layer.',
  mileNote:
    "Miles are south-to-north estimates snapped to this app's Florida corridor (1,500 mi). Data Book miles are a different measurement. The corridor is one line, so the lake sides, the central routes, and the Blackwater choice share it. Okeechobee is about 30 miles east of the line. Inverness is about 47 miles west and falls beside Marion County. Fort Pickens is about 9 miles west of the corridor end.",
  coverage:
    'Resupply is the 17 Florida Trail Gateway Communities on the Forest Service map. Marion County and Glades County are each one community. Camping is the named campsites, designated campsites, shelters, and campgrounds on that map. Two points with no name are left off. Water is not listed. Treat surface water unless a sign says it is potable.',
  resupply: withMiles(resupply).map(({ offCorridorMi, ...stop }) => stop),
  camping: withMiles(camping).map(({ offCorridorMi, ...stop }) => stop),
  water: [],
};

writeFileSync('content/data/ft-field-stops.json', JSON.stringify(data, null, 2) + '\n');
console.log(`resupply ${data.resupply.length}, camping ${data.camping.length}, skipped ${skipped}`);
