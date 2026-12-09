/**
 * Build content/data/iat-field-stops.json from the Ice Age Trail Alliance
 * public hiker-resource map (ArcGIS), not the paid atlas or databook.
 *
 * Resupply: Ice Age Trail Communities. Three paired communities are split
 * to USGS GNIS populated places because the Alliance pin sits between the towns.
 * Camping: campgrounds, backpack campsites, shelters, cabins, and dispersed
 * camping areas on that map. The horse camp marked horses only is left off.
 * Primitive-camping polygons are not sites and are not listed.
 * Water: the same water table, filtered the way the map filters it.
 * Potable is potability 1. Treatment required or unknown is potability 2 or 9.
 * Points coded as no water are left off.
 *
 * Miles are snapped with scripts/add-iat-stop-miles.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { mileAlongIat, withMiles } from './add-iat-stop-miles.mjs';

const dir = new URL('./iat-sources/', import.meta.url);
const communities = JSON.parse(readFileSync(new URL('communities.json', dir), 'utf8'));
const gnis = JSON.parse(readFileSync(new URL('./iat-gnis-towns.json', import.meta.url), 'utf8'));
const carCamping = JSON.parse(readFileSync(new URL('car-camping.json', dir), 'utf8'));
const backpack = JSON.parse(readFileSync(new URL('backpack-campsite.json', dir), 'utf8'));
const shelters = JSON.parse(readFileSync(new URL('shelter-cabin.json', dir), 'utf8'));
const dcas = JSON.parse(readFileSync(new URL('dca.json', dir), 'utf8'));
const waterRows = JSON.parse(readFileSync(new URL('potable-water.json', dir), 'utf8'));

const SPLIT = new Set(['Manitowoc & Two Rivers', 'Iola & Scandinavia', 'Cumberland & Barronett']);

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

function milesBetween(a, b) {
  const dLat = a.lat - b.lat;
  const dLng = a.lng - b.lng;
  const latScale = Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dLat * 69, dLng * 69 * latScale);
}

function phoneIn(text) {
  const match = text.match(/\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}/);
  if (!match) return '';
  const digits = match[0].replace(/\D/g, '');
  if (digits.length !== 10) return '';
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function cleanName(value) {
  let name = ascii(value)
    .replace(/\bWiliderness\b/g, 'Wilderness')
    .replace(/\bCampgound\b/g, 'Campground')
    .replace(/\bMukwanago\b/g, 'Mukwonago')
    .replace(/\bFith Lake\b/g, 'Firth Lake')
    .replace(/\bDevils Lake\b/g, "Devil's Lake")
    .replace(/\bRondezvous\b/g, 'Rendezvous')
    .replace(/\bTimberland HIlls\b/g, 'Timberland Hills')
    .replace(/\(LangladeCo\)/g, '(Langlade County)')
    .replace(/State Ice Age Trail Area \(SIATA\)/g, 'State Ice Age Trail Area')
    .replace(/\bSIATA\b/g, 'State Ice Age Trail Area')
    .replace(/^KMSF-SU Shelter (\d)$/, 'Southern Kettle Moraine Shelter $1')
    .replace(/^KMSF-NU Shelter (\d)$/, 'Northern Kettle Moraine Shelter $1')
    .replace(/^KMSF-LPU primitive campsite\/shelter$/, 'Lapham Peak backpack shelter')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return name;
}

const WATER_WORD = {
  1: 'IATA says the water is potable.',
  2: 'IATA says treat the water.',
  5: 'IATA says the water is not drinkable.',
  9: 'IATA does not say whether water is available.',
  0: 'IATA says there is no water at the site.',
};

const TOILET_WORD = {
  2: 'IATA lists a modern toilet.',
  3: 'IATA lists a primitive toilet.',
  0: 'IATA says there is no toilet.',
};

const SHOWER_WORD = {
  1: 'IATA lists showers.',
  2: 'IATA lists free showers.',
  3: 'IATA says showers require a fee.',
};

const TYPE_LABEL = {
  1: 'Stream',
  2: 'Lake',
  3: 'Spring',
  5: 'Artesian well',
  10: 'Water pump',
  11: 'Drinking fountain',
  20: 'Vending machine',
  99: 'Water',
};

function campLead(row, layer) {
  if (layer === 'dca') return 'IATA maps this as a dispersed camping area.';
  if (layer === 'backpack') return 'IATA maps this as a backpack campsite.';
  if (layer === 'shelter') {
    return row.Camp_Type === 7 ? 'IATA maps this as a cabin.' : 'IATA maps this as a backpack shelter.';
  }
  if (row.Camp_Type === 3) return 'IATA maps this as a private campground.';
  if (row.Camp_Type === 8) return 'IATA maps this as a public group campground.';
  return 'IATA maps this as a public campground.';
}

function seasonBits(text) {
  const bits = [];
  if (/winter only/i.test(text)) bits.push('IATA says this water is winter only.');
  else if (/year-round|year round/i.test(text)) bits.push('IATA says it is available year-round.');
  else if (/mid-April to mid-Oct/i.test(text)) bits.push('IATA says mid-April to mid-October.');
  else if (/4\/15\s*-\s*10\/15/i.test(text)) bits.push('IATA says April 15 to October 15.');
  else if (/May\s*-\s*mid-Sept/i.test(text)) bits.push('IATA says May to mid-September.');
  else if (/open 5\/1\s*-\s*10\/31/i.test(text)) bits.push('IATA says it is open May 1 to October 31.');
  else if (/open 5\/15\s*-\s*9\/30/i.test(text)) bits.push('IATA says it is open May 15 to September 30.');
  else if (/spring through fall/i.test(text)) bits.push('IATA says it is open spring through fall.');
  else if (/when buildings are open|when open/i.test(text)) bits.push('IATA says the water is available when the building is open.');
  else if (/open M - Sat|open M - Sa/i.test(text)) bits.push('IATA says it is open Monday through Saturday.');
  else if (/Mon - Fri/i.test(text)) bits.push('IATA says the headquarters is open Monday through Friday, 8am to 5pm.');
  else if (/\bseasonal\b/i.test(text)) bits.push('IATA says it is seasonal.');
  return bits;
}

function reservationBits(text) {
  const bits = [];
  const phone = phoneIn(text);
  const host = (text.match(/https?:\/\/(?:www\.)?([^\s/]+)/i) || [])[1] || '';
  if (/goingtocamp\.com/i.test(text) || /888-947-2757/.test(phone)) {
    bits.push(
      phone
        ? `Reserve ahead at wisconsin.goingtocamp.com or ${phone}.`
        : 'Reserve ahead at wisconsin.goingtocamp.com.',
    );
  } else if (/reserv/i.test(text) && host) {
    bits.push(`IATA says to reserve ahead at ${host.replace(/^www\./, '')}.`);
  } else if (/reserv/i.test(text) && phone) {
    bits.push(`IATA says to reserve ahead. IATA lists ${phone}.`);
  } else if (/reserv/i.test(text)) {
    bits.push('IATA says to reserve ahead.');
  }
  const site = text.match(/Backpack Sites[>\s-]*(B\d)/i);
  if (site) bits.push(`In the reservation system it is backpack site ${site[1].toUpperCase()}.`);
  if (/select backpack option/i.test(text)) bits.push('IATA says to select the backpack option.');
  if (/listed as Ice Age Site/i.test(text)) bits.push('In the reservation system it is the Ice Age Site.');
  if (/listed as Kayak Campsite/i.test(text)) {
    bits.push('IATA lists this as the Kayak Campsite, so confirm hikers may use it.');
  }
  return bits;
}

function campExtra(row) {
  const text = ascii(row.Comment);
  if (!text) return [];
  if (/horses only/i.test(text)) return ['EXCLUDE'];
  const bits = [];
  if (/no tent/i.test(text)) bits.push('IATA says there are no tent sites.');
  if (/9-day gun deer/i.test(text)) bits.push('IATA says it is closed during the 9-day gun deer season.');
  if (/48\+ hours|advanced authorization/i.test(text)) {
    bits.push('IATA says multi-day hikers need Dane County Parks authorization at least 48 hours ahead. IATA lists 608-224-3730.');
  } else if (/permission|call [0-9(].*first|call first/i.test(text)) {
    const phone = phoneIn(text);
    bits.push(phone ? `IATA says to call ${phone} for permission first.` : 'IATA says permission is required.');
  }
  if (/permit required/i.test(text)) {
    const phone = phoneIn(text);
    bits.push(
      phone
        ? `IATA says a permit is required. IATA lists ${phone}.`
        : 'IATA says a permit is required.',
    );
  }
  bits.push(...reservationBits(text));
  if (/first come/i.test(text)) bits.push('IATA says it is first come, first served.');
  if (/walk-in/i.test(text)) bits.push('IATA says these are walk-in sites.');
  if (/fee required/i.test(text)) bits.push('IATA says a fee is required.');
  if (/^private$/i.test(text) || /private campground/i.test(text) || /\bon private\b/i.test(text)) {
    if (row.Camp_Type !== 3 && row.Prop_Nm !== 'private') bits.push('IATA lists this as private.');
  }
  if (/challenging access/i.test(text)) bits.push('IATA says the access is challenging.');
  if (/hand ?pump/i.test(text)) bits.push('IATA says a hand pump is north of the shelter.');
  if (/nonevent weekends|non-event weekends/i.test(text)) {
    const phone = phoneIn(text);
    bits.push(
      phone
        ? `IATA says it is available on non-event weekends and weekdays. IATA lists ${phone}.`
        : 'IATA says it is available on non-event weekends and weekdays.',
    );
  }
  if (/showers are seasonal|seasonal showers/i.test(text)) bits.push('IATA says the showers are seasonal.');
  if (/showers available only/i.test(text)) bits.push('IATA says showers are available only late in the day.');
  for (const bit of seasonBits(text)) {
    if (bit === 'IATA says it is seasonal.' && /showers are seasonal|seasonal showers/i.test(text)) continue;
    bits.push(bit);
  }
  if (/water pump in day use/i.test(text)) bits.push('IATA says the water pump is in the day-use area, south of the campground.');
  return [...new Set(bits)];
}

function propertyBit(row, name) {
  const property = cleanName(row.Prop_Nm || '');
  if (!property || property.toLowerCase() === 'private') return '';
  if (/^state ice age trail area$/i.test(property)) return '';
  if (name.toLowerCase().includes(property.toLowerCase())) return '';
  if (property.toLowerCase().includes(name.toLowerCase())) return '';
  return `IATA places it at ${property}.`;
}

function campNote(row, layer) {
  const name = cleanName(row.Description) || 'Campsite';
  const bits = [campLead(row, layer)];
  const property = propertyBit(row, name);
  if (property) bits.push(property);
  if (layer === 'dca') {
    bits.push(
      'It is for long-distance hikers: one night, within sight of the sign, six people at most, and no fires except a stove. No reservation.',
    );
  }
  if (layer !== 'dca' && Number(row.Num_Sites) > 0) {
    const n = Number(row.Num_Sites);
    bits.push(n === 1 ? 'IATA lists 1 site.' : `IATA lists ${n} sites.`);
  }
  if (WATER_WORD[row.Water]) bits.push(WATER_WORD[row.Water]);
  if (layer !== 'dca' && TOILET_WORD[row.Toilet]) bits.push(TOILET_WORD[row.Toilet]);
  if (SHOWER_WORD[row.Showers]) bits.push(SHOWER_WORD[row.Showers]);
  const extra = campExtra(row);
  if (extra.includes('EXCLUDE')) return 'EXCLUDE';
  bits.push(...extra.filter((bit) => bit !== 'EXCLUDE'));
  if (/^MN /.test(name)) {
    bits.push('This site is in Minnesota, across from the Wisconsin terminus.');
  }
  return bits.join(' ');
}

function toCamp(row, layer) {
  const name = cleanName(row.Description) || (layer === 'dca' ? 'Dispersed camping area' : 'Campsite');
  const note = campNote(row, layer);
  if (note === 'EXCLUDE') return null;
  return {
    name,
    lat: round5(row.lat),
    lng: round5(row.lng),
    kind: 'camping',
    note,
  };
}

const GENERIC_WATER = /^(stream|intermittent stream|creek|river|lake|water|cascading brook|artesian well)$/i;

function waterName(row) {
  const desc = cleanName(row.Description);
  const comment = cleanName(row.Comment);
  if (desc && !GENERIC_WATER.test(desc)) return desc;
  if (
    comment &&
    comment.length <= 60 &&
    !GENERIC_WATER.test(comment) &&
    !/exact |available|seasonal|year-round|ford|feet|ft |wide|north of|stream|toilet|multiple|private campground/i.test(
      comment,
    )
  ) {
    return comment;
  }
  return TYPE_LABEL[row.Feature_Type] || 'Water';
}

function waterNote(row, name) {
  const type = TYPE_LABEL[row.Feature_Type] || 'source';
  const bits = [];
  if (row.Potability === 1) {
    bits.push(
      type === 'Stream' || type === 'Lake' || type === 'Spring'
        ? `IATA maps this ${type.toLowerCase()} as potable.`
        : 'IATA maps this as potable.',
    );
  } else if (row.Potability === 2) {
    bits.push(
      type === 'Water' ? 'IATA says treatment is required.' : `IATA maps this as a ${type.toLowerCase()} and says treatment is required.`,
    );
  } else {
    bits.push(
      `IATA maps this as a ${type.toLowerCase()} and does not say whether it is potable. Treat it.`,
    );
  }
  const text = ascii(row.Comment);
  const seasons = seasonBits(text).filter((bit) => bit !== 'IATA says it is seasonal.');
  const saysSeason = seasons.length > 0 || row.Reliability === 2;
  if (row.Reliability === 1 && !seasons.length) bits.push('IATA marks it permanent.');
  else if (row.Reliability === 2 && !seasons.length) bits.push('IATA marks it intermittent or seasonal.');
  else if (!saysSeason) bits.push('IATA does not say whether it is seasonal.');
  if (/exact (water )?location unknown|exact spot|feature unknown/i.test(text)) {
    bits.push('IATA says the exact spot is unknown.');
  }
  if (/multiple water locations|various locations/i.test(text)) {
    bits.push('IATA says there is water in more than one spot here.');
  }
  if (/\bford\b/i.test(text)) bits.push('IATA notes a ford.');
  const width = text.match(/(\d+)\s*(?:ft|feet)\s*wide/i);
  if (width) bits.push(`IATA notes a crossing about ${width[1]} feet wide.`);
  const off = text.match(/(\d+)\s*ft north of (?:the )?Trail/i);
  if (off) bits.push(`IATA says it is about ${off[1]} feet north of the trail.`);
  if (/drinkable water available from sink|hiker oasis/i.test(`${name} ${text}`)) {
    bits.push('IATA says drinkable water is available from a sink.');
  }
  if (/private campground/i.test(text)) bits.push('IATA says this is at a private campground.');
  bits.push(...seasons);
  return [...new Set(bits)].join(' ');
}

function dedupe(stops, genericLimit, namedLimit) {
  const kept = [];
  for (const stop of stops) {
    const generic = /^(Stream|Lake|Spring|Water pump|Drinking fountain|Artesian well|Water|Campsite|Dispersed camping area)$/.test(
      stop.name,
    );
    const limit = generic ? genericLimit : namedLimit;
    const twin = kept.find((other) => other.kind === stop.kind && other.name === stop.name && milesBetween(other, stop) < limit);
    if (twin) continue;
    kept.push(stop);
  }
  return kept;
}

function assignIds(stops, prefix) {
  const used = new Set();
  return stops.map((stop) => {
    let id = `${prefix}${slug(stop.name) || 'stop'}`;
    if (used.has(id)) {
      const suffix = `${Math.abs(stop.lat).toFixed(3)}-${Math.abs(stop.lng).toFixed(3)}`.replace(/\./g, '');
      id = `${id}-${suffix}`;
    }
    let n = 2;
    const base = id;
    while (used.has(id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    used.add(id);
    return { id, ...stop };
  });
}

const PIN = 'The pin is the Alliance point.';
const USGS = 'The pin is the USGS place.';
const RESUPPLY_TAIL = 'What is open varies, so confirm before you ship a box.';

const resupply = [];
for (const row of communities) {
  if (SPLIT.has(row.Name)) continue;
  const name =
    row.Name === 'Baraboo & West Baraboo'
      ? 'Baraboo and West Baraboo'
      : row.Name === 'Greater Wausau Area'
        ? 'Greater Wausau Area'
        : row.Name;
  const pair =
    row.Name === 'Baraboo & West Baraboo'
      ? 'IATA lists Baraboo and West Baraboo as one Trail Community.'
      : row.Name === 'Greater Wausau Area'
        ? 'IATA lists the greater Wausau area as one Trail Community.'
        : '';
  resupply.push({
    id: slug(name),
    name,
    lat: round5(row.lat),
    lng: round5(row.lng),
    kind: 'resupply',
    note: ['Official Ice Age Trail Community.', pair, PIN, RESUPPLY_TAIL].filter(Boolean).join(' '),
  });
}
for (const place of gnis.places) {
  resupply.push({
    id: place.id,
    name: place.gazName,
    lat: round5(place.lat),
    lng: round5(place.lng),
    kind: 'resupply',
    note: `Official Ice Age Trail Community. IATA lists ${place.pair} as one Trail Community. ${USGS} ${RESUPPLY_TAIL}`,
  });
}

const camping = [];
const excluded = [];
for (const row of carCamping) {
  const stop = toCamp(row, 'car');
  if (!stop) excluded.push(cleanName(row.Description));
  else camping.push(stop);
}
for (const row of backpack) camping.push(toCamp(row, 'backpack'));
for (const row of shelters) camping.push(toCamp(row, 'shelter'));
for (const row of dcas) camping.push(toCamp(row, 'dca'));

const water = [];
const skippedWater = [];
for (const row of waterRows) {
  if (row.Potability !== 1 && row.Potability !== 2 && row.Potability !== 9) {
    skippedWater.push(row);
    continue;
  }
  const name = waterName(row);
  water.push({
    name,
    lat: round5(row.lat),
    lng: round5(row.lng),
    kind: 'water',
    note: waterNote(row, name),
  });
}

const campingOut = assignIds(withMiles(dedupe(camping.filter(Boolean), 0.02, 0.05)), 'camp-');
const waterOut = assignIds(withMiles(dedupe(water, 0.02, 0.05)), 'water-');
const resupplyOut = withMiles(resupply);

function strip(stop) {
  const { offCorridorMi, ...rest } = stop;
  return rest;
}

const data = {
  source:
    'Ice Age Trail Alliance Hiker Resource Map (public ArcGIS): Ice Age Trail Communities, campgrounds, backpack campsites, backpack shelters and cabins, dispersed camping areas, and the water table filtered the way that map filters it. Paired communities use USGS GNIS populated places. Not the Atlas, Databook, or FarOut.',
  mileNote:
    "Miles are west-to-east estimates snapped to this app's Ice Age corridor (1,200 mi). Alliance segment miles are a different measurement. The corridor bends north to about 45.9 N, 91.5 W, about 30 miles north of the trail. Baraboo falls before Portage and Lodi. Milton falls just before Janesville.",
  coverage:
    'Resupply is the 29 Ice Age Trail Communities. Iola and Scandinavia, Cumberland and Barronett, and Manitowoc and Two Rivers are each one community, and both towns are listed. Camping is the campgrounds, backpack campsites, shelters, cabins, and dispersed camping areas on the Alliance map. A horse camp marked horses only is left off. Primitive camping areas are mapped polygons, not sites, and are not listed. Water is pumps, fountains, and other sources the map marks potable, plus rivers, streams, lakes, and springs it marks as treatment required or unknown. Points coded as no water are left off.',
  resupply: resupplyOut.map(strip),
  camping: campingOut.map(strip),
  water: waterOut.map(strip),
};

writeFileSync(
  new URL('../content/data/iat-field-stops.json', import.meta.url),
  JSON.stringify(data, null, 2) + '\n',
);

const termini = [
  { name: 'Interstate interpretive center', lat: 45.39589, lng: -92.64425 },
  { name: 'Sturgeon Bay segment north end', lat: 44.87459, lng: -87.4323 },
].map((point) => ({ ...point, ...mileAlongIat(point) }));

console.log('counts', {
  resupply: data.resupply.length,
  camping: data.camping.length,
  water: data.water.length,
  excluded,
  skippedWater: skippedWater.length,
});
console.log('termini', termini);
console.log('\nresupply');
for (const stop of resupplyOut) {
  console.log(`${String(stop.mile).padStart(4)}  off ${String(stop.offCorridorMi).padStart(6)}  ${stop.name}`);
}
const farCamp = [...campingOut].sort((a, b) => b.offCorridorMi - a.offCorridorMi).slice(0, 12);
console.log('\nfar camping');
for (const stop of farCamp) console.log(`${String(stop.mile).padStart(4)}  off ${String(stop.offCorridorMi).padStart(6)}  ${stop.name}`);
const bad = [...data.resupply, ...data.camping, ...data.water].filter((stop) =>
  /[—–’‘“”]/.test(`${stop.name} ${stop.note}`),
);
console.log('punctuation hits', bad.map((stop) => stop.name));
const ids = new Set();
let dupes = 0;
for (const stop of [...data.resupply, ...data.camping, ...data.water]) {
  if (ids.has(stop.id)) dupes += 1;
  ids.add(stop.id);
}
console.log('duplicate ids', dupes);
