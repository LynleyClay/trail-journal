/**
 * Build Long Trail resupply, camping, and water stops from the Green Mountain
 * Club public map (OS_MASTER) plus the towns named on the club thru-hiking page.
 *
 * Mile 0 is the Massachusetts end of this app's 273 mile corridor.
 * Run: node scripts/build-lt-field-stops.mjs
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { mileAlongLt, withMiles } from './add-lt-stop-miles.mjs';

const sites = JSON.parse(readFileSync(new URL('./lt-sources/sites.json', import.meta.url), 'utf8'));
const trailsPath = new URL('./lt-sources/trails.json', import.meta.url);
const offPath = new URL('./lt-sources/off-lt.json', import.meta.url);

function haversineMiles(a, b) {
  const R = 3958.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function toXy(p, origin) {
  const lonScale = Math.cos((origin.lat * Math.PI) / 180);
  return { x: (p.lng - origin.lng) * 69 * lonScale, y: (p.lat - origin.lat) * 69 };
}

function distToFeatures(point, features) {
  let best = Infinity;
  for (const feature of features) {
    for (const path of feature.geometry?.paths ?? []) {
      for (let i = 1; i < path.length; i++) {
        const a = { lng: path[i - 1][0], lat: path[i - 1][1] };
        const b = { lng: path[i][0], lat: path[i][1] };
        const A = toXy(a, a);
        const B = toXy(b, a);
        const P = toXy(point, a);
        const vx = B.x - A.x;
        const vy = B.y - A.y;
        const len2 = vx * vx + vy * vy || 1;
        let t = ((P.x - A.x) * vx + (P.y - A.y) * vy) / len2;
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(P.x - (A.x + t * vx), P.y - (A.y + t * vy));
        if (d < best) best = d;
      }
    }
  }
  return best;
}

let offByName = {};
if (existsSync(trailsPath)) {
  const trails = JSON.parse(readFileSync(trailsPath, 'utf8'));
  const ltFeatures = trails.filter((t) =>
    String(t.attributes.TrailName || '').startsWith('Long Trail - Division'),
  );
  for (const site of sites) {
    const point = { lat: site.geometry.y, lng: site.geometry.x };
    offByName[site.attributes.Name] = Math.round(distToFeatures(point, ltFeatures) * 100) / 100;
  }
  writeFileSync(offPath, JSON.stringify(offByName, null, 2) + '\n');
} else {
  offByName = JSON.parse(readFileSync(offPath, 'utf8'));
}

const FOOD_PAGE = new Set([
  'Seth Warner Shelter',
  'Goddard Shelter',
  'Kid Gore Shelter',
  'Story Spring Shelter',
  'Stratton View Shelter',
  'Stratton Pond Shelter',
  'Peru Peak Shelter',
  'Griffith Lake Tenting Area',
  'Little Rock Pond Shelter',
  'Clarendon Shelter',
  'Governor Clement Shelter',
  'Tucker Johnson Shelter',
  'Battell Shelter',
  'Montclair Glen Lodge',
  'Bamforth Ridge Shelter',
  'Hump Brook Tenting Area',
  'Taylor Lodge',
  'Sterling Pond Shelter',
  'Tillotson Camp',
]);

const TOWNS = [
  {
    id: 'bennington',
    name: 'Bennington',
    lat: 42.87814,
    lng: -73.19678,
    county: 'Bennington County',
    extra:
      'The food storage page lists bear canister loans at the Bennington Rec Center, 655 Gage Street, 802-442-1053, and at the Bennington Free Library, 101 Silver Street, 802-442-9051. Hours are on that page.',
  },
  {
    id: 'manchester',
    name: 'Manchester',
    lat: 43.1637,
    lng: -73.07233,
    county: 'Bennington County',
    extra:
      'The food storage page lists a bear canister loan at The Mountain Goat, 4886 Main Street, Manchester Center, 802-362-5159. That address is Manchester Center, a separate populated place. This pin is Manchester. Hours are on that page.',
  },
  {
    id: 'killington',
    name: 'Killington',
    lat: 43.67758,
    lng: -72.77983,
    county: 'Rutland County',
    extra:
      'The food storage page lists a bear canister loan at Gifford Woods State Park, 34 Gifford Woods Road, Killington, 802-775-5354. Hours are on that page.',
  },
  {
    id: 'rutland',
    name: 'Rutland',
    lat: 43.61063,
    lng: -72.97261,
    county: 'Rutland County',
    extra: '',
  },
  {
    id: 'waitsfield',
    name: 'Waitsfield',
    lat: 44.19007,
    lng: -72.82484,
    county: 'Washington County',
    extra: '',
  },
  {
    id: 'waterbury',
    name: 'Waterbury',
    lat: 44.33784,
    lng: -72.75623,
    county: 'Washington County',
    extra:
      'The club visitor center loans canisters at 4711 Waterbury-Stowe Road, Waterbury Center, 802-244-7037. That address is Waterbury Center. This pin is Waterbury. Hours are on the food storage page.',
  },
  {
    id: 'stowe',
    name: 'Stowe',
    lat: 44.46534,
    lng: -72.68456,
    county: 'Lamoille County',
    extra: '',
  },
  {
    id: 'johnson',
    name: 'Johnson',
    lat: 44.63562,
    lng: -72.6804,
    county: 'Lamoille County',
    extra: '',
  },
];

function round5(n) {
  return Math.round(n * 1e5) / 1e5;
}

function divisionNumber(raw) {
  const t = String(raw ?? '').trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function displayName(raw) {
  if (raw.startsWith('Chittenden Brook Camping Area')) return 'Chittenden Brook Camping Area';
  if (raw === 'Griffith Lake Tenting area') return 'Griffith Lake Tenting Area';
  return raw;
}

function slug(name) {
  return name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function expandSource(raw) {
  let s = String(raw || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/begining/gi, 'beginning');
  s = s.replace(/hand pum or/gi, 'hand pump, or');
  s = s.replace(/-need to verify/i, '. The map says this still needs to be verified');
  s = s.replace(/\bjct\.?/gi, 'junction');
  s = s.replace(/(\d*\.\d+|\d+)\s*'/g, '$1 feet');
  s = s.replace(/(\d*\.\d+|\d+)\s*ft\.?/gi, '$1 feet');
  s = s.replace(/(\d*\.\d+|\d+)\s*mi\.?(?=\s|,|$)/gi, '$1 miles');
  s = s.replace(/(\d*\.\d+|\d+)\s*yds?\b/gi, '$1 yards');
  s = s.replace(/\bLT\b/g, 'the Long Trail');
  s = s.replace(/\bNE\b/g, 'northeast');
  s = s.replace(/\bNW\b/g, 'northwest');
  s = s.replace(/\bSE\b/g, 'southeast');
  s = s.replace(/\bSW\b/g, 'southwest');
  s = s.replace(/\bN\b/g, 'north');
  s = s.replace(/\bS\b/g, 'south');
  s = s.replace(/\bE\b/g, 'east');
  s = s.replace(/\bW\b/g, 'west');
  s = s.replace(/\bthe the\b/gi, 'the');
  s = s.replace(/\bto (north|south|east|west)\b/g, 'to the $1');
  s = s.replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (!/[.!?]$/.test(s)) s += '.';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function sourcePhrase(src) {
  const lower = src.toLowerCase();
  const article = lower.startsWith('unreliable') ? 'an' : 'a';
  return `${article} ${lower}`;
}

function waterNote(name, note, src, shortField) {
  if (name === 'Seth Warner Shelter') {
    return 'The source note says 0.3 miles north on the Long Trail, a small outflow. The shorter water field says a brook 0.1 miles north on the Long Trail. The map codes the source as a small outflow.';
  }
  if (name === 'Stratton View Shelter') {
    return 'The source note says a spring 50 feet south, or the pond. The shorter water field says a spring past the tent sites. The map codes the source as a spring.';
  }
  if (name === 'Stratton Pond Shelter') {
    return 'The map names Bigelow Spring, west of the Willis Ross clearing on the Lye Brook Trail, and says it is unreliable in a drought. It also lists the pond. The map codes the source as an unreliable spring.';
  }
  if (name === 'Little Rock Pond Shelter') {
    return 'The map says a spring 0.1 north on the Long Trail. It does not name a unit for that number. The map codes the source as a spring.';
  }
  if (name === 'Little Rock Pond Group Tenting Site') {
    return 'The map says a spring .3 south on the Long Trail, near the shelter site. It does not name a unit for that number. The map codes the source as a spring.';
  }
  if (name === 'Griffith Lake Tenting Area') {
    return 'The map says a brook at Peru Peak Shelter, or the pond. The map codes the source as a brook.';
  }
  const expanded = expandSource(note);
  if (!expanded) {
    if (!src) return '';
    return `The map codes the source as ${sourcePhrase(src)} and leaves the source note blank.`;
  }
  const code = src ? ` The map codes the source as ${sourcePhrase(src)}.` : '';
  const redundant = src && expanded.toLowerCase().includes(src.toLowerCase());
  const short = String(shortField || '').replace(/\*$/, '').trim();
  const shortDisagrees =
    short &&
    note &&
    !note.toLowerCase().startsWith(short.toLowerCase()) &&
    !short.toLowerCase().startsWith(note.toLowerCase());
  const lead = shortDisagrees
    ? `The map says: ${expanded} The shorter water field does not match that note.`
    : `The map says: ${expanded}`;
  return redundant ? lead : `${lead}${code}`;
}

function structureSentence(mgr) {
  const value = String(mgr || '').trim();
  if (!value) return '';
  return `The map calls the structure a ${value.toLowerCase()}.`;
}

function privySentence(privy) {
  const value = String(privy || '').trim();
  if (!value) return 'The map does not list a privy.';
  if (value === 'Mouldering (ADA)') return 'The map lists an accessible mouldering privy.';
  if (value === 'Mouldering') return 'The map lists a mouldering privy.';
  if (value === 'Batch Bin') return 'The map lists a batch-bin privy.';
  if (value === 'Pit') return 'The map lists a pit privy.';
  return `The map lists the privy as ${value}.`;
}

function spaceSentence(label, value) {
  const text = String(value ?? '').trim();
  if (!text) return `The map does not list ${label}.`;
  if (text === '0') return `The map lists no ${label}.`;
  return `The map lists ${label} for ${text}.`;
}

function staffSentence(fee, caretaker, usfs) {
  const feeYes = String(fee || '').trim() === 'Yes';
  const feeNo = String(fee || '').trim() === 'No';
  const care = String(caretaker || '').trim();
  if (usfs) {
    return 'The map name marks this as a Forest Service fee site. The map marks a fee and assigns a caretaker.';
  }
  if (care === 'Yes') {
    const feePart = feeYes
      ? 'The map marks a fee and assigns a caretaker.'
      : 'The map assigns a caretaker and does not mark a fee.';
    return `${feePart} The thru-hiking page says caretaker sites are donation-based.`;
  }
  if (care === 'Ridge Runner') {
    return feeYes
      ? 'The map marks a fee and assigns a ridge runner.'
      : 'The map assigns a ridge runner and does not mark a fee.';
  }
  if (care === 'Yes') return 'The map assigns a caretaker and does not mark a fee.';
  if (feeNo) return 'The map marks no fee and does not assign a caretaker.';
  return 'The map does not mark a fee and does not assign a caretaker.';
}

function boxSentence(name, food) {
  const marked = String(food || '').trim() === 'Bear Box';
  if (marked) return 'The map marks a bear box.';
  if (FOOD_PAGE.has(name)) {
    return 'The map does not mark a bear box. The food storage page names this site.';
  }
  return 'The map does not mark a bear box.';
}

const included = [];
const excluded = [];
for (const site of sites) {
  const rawName = site.attributes.Name;
  const div = divisionNumber(site.attributes.Division);
  const blank = div == null;
  if (div === 21 || div === 31) {
    excluded.push(rawName);
    continue;
  }
  if (blank && rawName !== 'Bromley Mountain Summit Warming Hut' && rawName !== "Stark's Nest") {
    throw new Error(`Unexpected site without a division: ${rawName}`);
  }
  if (!blank && (div < 1 || div > 12)) throw new Error(`Unexpected division ${div} on ${rawName}`);
  included.push(site);
}
if (included.length !== 67) throw new Error(`Expected 67 Long Trail sites, got ${included.length}`);
if (excluded.length !== 5) throw new Error(`Expected 5 excluded sites, got ${excluded.length}: ${excluded.join(', ')}`);

const camping = [];
const water = [];
for (const site of included) {
  const a = site.attributes;
  const name = displayName(a.Name);
  const div = divisionNumber(a.Division);
  const lat = round5(site.geometry.y);
  const lng = round5(site.geometry.x);
  const elev = Number(a.Elev_ft);
  const off = offByName[a.Name];
  if (off == null) throw new Error(`No trail distance for ${a.Name}`);
  const src = String(a.Water_Srce || '').trim();
  const note = String(a.Water_Note || '').trim();
  const usfs = a.Name.includes('USFS');
  const parts = [];
  const kindLabel = String(a.OSType_Lng || 'site').toLowerCase();
  if (div == null) {
    parts.push(`The Green Mountain Club overnight map lists this ${kindLabel} and does not assign a division.`);
  } else {
    parts.push(`The Green Mountain Club overnight map lists this ${kindLabel} in division ${div}.`);
  }
  const structure = structureSentence(a.SHtype_Mgr);
  if (structure) parts.push(structure);
  parts.push(spaceSentence('shelter space', a.SH_cap));
  parts.push(spaceSentence('tent space', a.Tent_cap));
  if (elev > 0) parts.push(`The map lists the elevation as ${elev.toLocaleString('en-US')} feet.`);
  else parts.push('The map does not list an elevation.');
  parts.push(privySentence(a.Privy_Lng));
  parts.push(staffSentence(a.Fee, a.Caretaker, usfs));
  parts.push(boxSentence(name, a.Food_Store));
  if (off >= 0.4) {
    const shown = (Math.round(off * 10) / 10).toFixed(1);
    parts.push(`This pin is about ${shown} miles off the Long Trail line on the club map.`);
  }
  const noSource = !src || src.toLowerCase() === 'carry' || /no water on site/i.test(note);
  if (noSource) {
    parts.push(
      src.toLowerCase() === 'carry' || /no water on site/i.test(note)
        ? 'The map says there is no source on site and that drinking water has to be carried in.'
        : 'The map does not record a source.',
    );
  } else {
    parts.push('The map records a source at this site.');
  }
  const campNote = parts.join(' ');
  if (/[—–]/.test(campNote)) throw new Error(`Dash in camping note for ${name}`);
  camping.push({
    id: slug(name),
    name,
    lat,
    lng,
    kind: 'camping',
    note: campNote,
  });
  if (!noSource) {
    const wNote = waterNote(name, note, src, a.Water);
    if (!wNote) throw new Error(`Empty water note for ${name}`);
    if (/[—–]/.test(wNote)) throw new Error(`Dash in water note for ${name}`);
    water.push({
      id: `${slug(name)}-source`,
      name,
      lat,
      lng,
      kind: 'water',
      note: wNote,
    });
  }
}

const resupply = TOWNS.map((town) => {
  const snapped = mileAlongLt(town);
  const lead =
    town.id === 'killington' || town.id === 'rutland'
      ? 'The thru-hiking page lists Killington/Rutland as one common resupply stop, and both places are listed.'
      : `The thru-hiking page names ${town.name} as a common resupply stop.`;
  const pieces = [
    lead,
    town.extra,
    'The thru-hiking page does not publish a store list. What is open varies, so confirm before you ship a box.',
    `The pin is the USGS populated place in ${town.county}, Vermont.`,
    `On this corridor the pin is about ${snapped.offCorridorMi.toFixed(1)} miles off the line.`,
  ].filter(Boolean);
  const note = pieces.join(' ');
  if (/[—–]/.test(note)) throw new Error(`Dash in town note for ${town.name}`);
  return { id: town.id, name: town.name, lat: town.lat, lng: town.lng, kind: 'resupply', note };
});

const data = {
  source:
    "Green Mountain Club Long Trail public map overnight sites layer, the club Long Trail page, the thru-hiking page, and the food storage page, as published in 2026. Town pins are USGS GNIS populated places. The End-to-Ender's Guide is not copied. The paid Long Trail Guide is not copied. Not a paid phone app.",
  resupply: withMiles(resupply).map(({ offCorridorMi, ...stop }) => stop),
  camping: withMiles(camping).map(({ offCorridorMi, ...stop }) => stop),
  water: withMiles(water).map(({ offCorridorMi, ...stop }) => stop),
};

writeFileSync(
  new URL('../content/data/lt-field-stops.json', import.meta.url),
  JSON.stringify(data, null, 2) + '\n',
);

const highlights = [
  ['Southern terminus', 42.74381, -73.15555],
  ['Maine Junction', 43.67479, -72.83921],
  ["Camel's Hump", 44.32033, -72.88638],
  ['Mount Mansfield', 44.54402, -72.81473],
  ['Northern terminus', 45.0087, -72.48824],
];
console.log('counts', data.resupply.length, data.water.length, data.camping.length);
console.log('HIGHLIGHTS');
for (const [name, lat, lng] of highlights) {
  const snapped = mileAlongLt({ lat, lng });
  console.log(`${name}\t${snapped.mile}\toff ${snapped.offCorridorMi}`);
}
console.log('TOWNS');
for (const stop of data.resupply) {
  const snapped = mileAlongLt(stop);
  console.log(`${stop.name}\t${stop.mile}\toff ${snapped.offCorridorMi}`);
}
console.log('CAMP MILES');
for (const stop of data.camping) console.log(`${stop.mile}\t${stop.name}`);
console.log('NO WATER', data.camping.filter((s) => !data.water.some((w) => w.name === s.name)).map((s) => s.name));
