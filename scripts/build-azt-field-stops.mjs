/**
 * Build content/data/azt-field-stops.json from Arizona Trail Association
 * public sources, not the FarOut water report or a paid databook.
 *
 * Resupply: gateway communities on aztrail.org. Pine and Strawberry, Roosevelt
 * and Tonto Basin, and Fredonia and Kanab are each one page, and both towns
 * are listed. Tusayan and the South Rim share a page. The North Rim and Jacob
 * Lake share a page. The menu label Kanab opens the Fredonia page.
 * Town pins are USGS GNIS populated places (scripts/azt-gnis-towns.json).
 *
 * Water: AZT Water Source Locations on the Association feature service.
 * Towns, stores, "none", and "water from hikers/campers" are left off.
 * A cache box can be empty. Stock tanks are included because the Association
 * maps them, and the note says to treat them.
 *
 * Camping: campgrounds the waypoint layer types as campgrounds, plus Gordon
 * Hirabayashi and Bright Angel from the passage and permits pages, plus
 * campgrounds the water layer names. The Rock Crossing waypoint is a trail
 * junction, so the pin is the spigot at the campground. Pine Creek is left
 * off. Little Elden is a horse camp and is left off. El Bosquecito has no
 * separate mapped point.
 *
 * Miles are snapped with scripts/add-azt-stop-miles.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { withMiles } from './add-azt-stop-miles.mjs';

const waterRows = JSON.parse(readFileSync(new URL('./azt-sources/water.json', import.meta.url), 'utf8'));
const places = JSON.parse(readFileSync(new URL('./azt-gnis-towns.json', import.meta.url), 'utf8'));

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

function passageOf(ata) {
  const match = String(ata || '').match(/^(\d+)([A-Za-z]?)/);
  if (!match) return '';
  return `passage ${Number(match[1])}${match[2].toUpperCase()}`;
}

function milesBetween(a, b) {
  const dLat = a.lat - b.lat;
  const dLng = (a.lng - b.lng) * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return Math.sqrt(dLat * dLat + dLng * dLng) * 69;
}

const BUSINESS_TYPES = new Set([
  'town',
  'city',
  'store',
  'restaurant',
  'lodge',
  'convenience store',
  'store/cafe/motel/gas',
]);

function skipWater(row) {
  const type = ascii(row.Type).toLowerCase();
  const name = ascii(row.Name);
  const ata = String(row.ATA_Num || '');
  if (!name) return true;
  if (type === 'none') return true;
  if (/water from (hikers|campers)/.test(type)) return true;
  if (type === 'gal buckets on porch') return true;
  if (BUSINESS_TYPES.has(type) && ata !== '02-000') return true;
  if (/grocery|convenience store|snowbowl/i.test(name) && (type === '0' || /faucet|facet/.test(type))) return true;
  return false;
}

function isCacheRow(row) {
  const blob = `${row.Type || ''} ${row.Name || ''}`.toLowerCase();
  return /cache|resupply box/.test(blob) && !/tank/.test(blob);
}

function cleanWaterName(row) {
  let name = ascii(row.Name);
  const fixes = {
    'Cienga Creek': 'Cienega Creek',
    'AZT Raiwater Collector': 'Freeman Road rainwater collector',
    'metal catle trough': 'Metal cattle trough',
    'Aqua Caliente Wash': 'Agua Caliente Wash',
    'Romera Canyon': 'Romero Canyon',
    'Chimenea Crk': 'Chimenea Creek',
    'Box Canyon Rd Cache Supply Box Cache Supply Box': 'Box Canyon Road cache box',
    'rock Crossing Campground': 'Rock Crossing Campground',
    'Blue Ridge & Moqui CG mid May-Sept': 'Blue Ridge and Moqui campground',
    'Parker Canyon Lake Marina': 'Parker Canyon Lake',
  };
  if (String(row.ATA_Num) === '02-000') name = 'Parker Canyon Lake';
  if (fixes[name]) name = fixes[name];
  name = name.replace(/ Cache Supply Box$/i, ' cache box');
  name = name.replace(/\bTH\b/g, 'trailhead');
  name = name.replace(/\bRd\b/g, 'Road');
  name = name.replace(/for ~?(\d+(?:\.\d+)?)m\b/gi, 'for $1 miles');
  name = name.replace(/~(\d+(?:\.\d+)?)m\b/gi, 'about $1 miles');
  if (!/[A-Z]/.test(name)) name = name.charAt(0).toUpperCase() + name.slice(1);
  return name;
}

function isStock(type, name) {
  const blob = `${type} ${name}`.toLowerCase();
  if (/faucet|facet|spigot|fountain|visitor|lodge|marina|state park/.test(blob)) return false;
  return /stock|cow|trough|windmill|drinker|wildlife|dirt tank|guzzler|trick tank|\btank\b|\bpond\b|\bdam\b/.test(blob);
}

function isCollector(type, name) {
  return /rainwater|raiwater/.test(`${type} ${name}`.toLowerCase());
}

function isCacheName(type, name) {
  const blob = `${type} ${name}`.toLowerCase();
  return /cache|resupply box/.test(blob) && !/tank/.test(blob);
}

function waterNote(row, name) {
  const type = ascii(row.Type);
  const passage = passageOf(row.ATA_Num);
  const where = passage ? ` on ${passage}` : '';
  const desc = ascii(row.Descriptio);
  if (String(row.ATA_Num) === '02-000') {
    return 'Passage 1 says water is at Parker Canyon Lake and the store is seasonal. This pin is the marina the Association mapped. Treat the lake. Flow is not checked, and a source can be seasonal.';
  }
  if (isCollector(type, name)) {
    let lead = `The Association maps this rainwater collector${where}.`;
    if (/freeman/i.test(name)) lead += ' The layer note says it is 150 feet north of Freeman Road trailhead.';
    if (/ajax/i.test(name)) {
      lead += ' The Association installed it between the Gila River and the windmill near Picketpost Trailhead.';
    }
    if (/redington/i.test(name)) lead += ' It is at Redington Road.';
    return `${lead} Filter it. The tank can be low. Flow is not checked.`;
  }
  if (isCacheName(type, name) || /cache box/i.test(name)) {
    return `The Association maps this cache box${where}. A cache can be empty. It is not a flowing source.`;
  }
  if (/water when staffed/i.test(type)) {
    return `The Association says Grandview Lookout Tower has water when it is staffed${where}. Treat it. Flow is not checked.`;
  }
  const bits = [];
  if (/^\d+$/.test(type) && /river|creek/i.test(name)) {
    bits.push(`The Association maps this stream${where}. Treat it.`);
  } else if (isStock(type, name)) {
    bits.push(`The Association maps this as stock water${where}. Treat it.`);
  } else if (/faucet|facet|spigot|fountain/i.test(type)) {
    bits.push(`The Association maps a faucet here${where}. Treat it.`);
  } else if (/^ranch$/i.test(type)) {
    bits.push(`The Association maps water at this ranch${where}. Treat it.`);
  } else if (/state park/i.test(type)) {
    bits.push(`The Association maps this state park${where}. Treat it.`);
  } else if (type === 'All') {
    bits.push(`The Association lists the North Rim lodge complex${where}. Treat it.`);
  } else if (type === '0' || type === '' || /^\d+$/.test(type) || /structure/i.test(type)) {
    bits.push(`The Association lists this on the water layer${where}. The layer does not name a source type. Treat it.`);
  } else {
    bits.push(`The Association maps this as ${type || 'a source'}${where}. Treat it.`);
  }
  if (/mid may-sept/i.test(row.Name || '')) bits.push('The layer says the faucet is open mid May through September.');
  if (/may-columbus day/i.test(row.Name || '')) bits.push('The layer says it is open May through Columbus Day.');
  if (/seasonal faucet/i.test(row.Name || '')) bits.push('The layer says the faucet is seasonal.');
  if (/cienega creek/i.test(name)) {
    bits.push('Passage 8 says a permit is required in Cienega Creek Natural Preserve if you leave the trail. On the trail, a permit is not required.');
  }
  if (desc && /150 feet north/i.test(desc)) bits.push('The layer note says it is 150 feet north of Freeman Road trailhead.');
  bits.push('Flow is not checked, and a source can be seasonal.');
  return bits.join(' ');
}

const kept = [];
for (const row of waterRows) {
  if (skipWater(row)) continue;
  if (row.lat == null || row.lng == null) continue;
  kept.push(row);
}

const caches = kept.filter(isCacheRow);
const drop = new Set();
for (let i = 0; i < caches.length; i++) {
  for (let j = i + 1; j < caches.length; j++) {
    if (milesBetween(caches[i], caches[j]) > 0.15) continue;
    const iBox = /supply box/i.test(caches[i].Name || '');
    const jBox = /supply box/i.test(caches[j].Name || '');
    drop.add(iBox && !jBox ? caches[j] : caches[i]);
  }
}

const water = [];
for (const row of kept) {
  if (drop.has(row)) continue;
  const name = cleanWaterName(row);
  const ata = String(row.ATA_Num || 'x');
  water.push({
    id: `w-${slug(ata)}-${slug(name)}`,
    name,
    lat: round5(row.lat),
    lng: round5(row.lng),
    kind: 'water',
    note: waterNote(row, name),
    ata,
  });
}

const nameCount = new Map();
for (const stop of water) nameCount.set(stop.name, (nameCount.get(stop.name) || 0) + 1);
for (const stop of water) {
  if (nameCount.get(stop.name) > 1) {
    const passage = passageOf(stop.ata);
    if (passage) stop.name = `${stop.name} (${passage})`;
  }
  delete stop.ata;
}

const DISPLAY = {
  'mormon-lake': 'Mormon Lake Village',
  'north-rim': 'Grand Canyon North Rim',
  'grand-canyon': 'Grand Canyon South Rim',
};

function pinSentence(place) {
  if (place.id === 'grand-canyon') {
    return 'The pin is the USGS populated place named Grand Canyon, in Coconino County. The page calls this Grand Canyon Village.';
  }
  const where = place.state === 'UT' ? `${place.county} County, Utah` : `${place.county} County`;
  return `The pin is the USGS populated place in ${where}.`;
}

const TOWN_NOTES = {
  'sierra-vista':
    'Gateway to the southern terminus. The town has groceries and a post office, and it is spread out. The access note says it is 22.3 miles from Montezuma Pass.',
  patagonia:
    'The Patagonia Train Track Trail connects the town to Casa Blanca Canyon. The page lists a grocery and a post office.',
  sonoita:
    'The access note says 0.8 miles east on Forest Road 4072, then 10 miles south on Highway 83. The page lists a post office and small groceries.',
  vail:
    'The access note says Vail is 6.3 miles away. Colossal Cave Mountain Park will hold a resupply box for up to 8 weeks. Ship by UPS or FedEx, because the page says the postal service does not deliver to the park. Call the park at 520-647-7275.',
  tucson:
    'All services. The access note says about 12 miles south from the Catalina Highway crossing. The page also says to head into town from Redington Road or Molino Basin.',
  summerhaven:
    'The Association says the trail passes through the middle of Summerhaven, one of only three communities where it does that. The general store will hold packages.',
  oracle:
    'The access note says 4 miles west on American Flag Road. The page lists a post office and small groceries.',
  kearny:
    'The page calls this the Copper Corridor, from Oracle to Superior, and names Kearny as the town with services. It says Dudleyville and Kelvin have no services. The access note says 1.2 miles north on the Florence-Kelvin Highway, then 6 miles south on State Route 177.',
  superior:
    'The access note says 5 miles east on Highway 60, or 5.5 miles east on the Legends of Superior Trail. The page lists a grocery and a post office.',
  roosevelt:
    'The page is Roosevelt and Tonto Basin. The marina and the Forest Service visitor center are just off the trail. Facilities in Roosevelt are limited to those.',
  'tonto-basin':
    'The Roosevelt page is Roosevelt and Tonto Basin. The access note says Tonto Basin is 16 miles north on Highway 188. The post office and the grocery on that page are in Tonto Basin.',
  payson:
    'The access note says 32 miles north of the Highway 87 crossing, or 15 miles east of the Doll Baby trailhead. The town has groceries and a post office.',
  pine:
    'The page is Pine and Strawberry, twin communities under the Mogollon Rim. The list label is Pine. The access note says Pine is 0.1 miles on the access road, then 0.6 miles northwest on Highway 87. That Brewery in Pine accepts hiker boxes.',
  strawberry:
    'The Pine page is titled Pine and Strawberry. The list label is Pine. The page gives elevation and population for Strawberry and the access note gives the road distance for Pine.',
  'mormon-lake':
    'The list says Mormon Lake Village and the page title is Mormon Lake. The access note says it is about 1 mile east. The lodge store has limited supplies. The sign in the village says the population runs from 50 to 5,000 with the season.',
  flagstaff:
    'The Association calls Flagstaff one of the main trail towns. Passage 33 is an urban route and passage 32 is a bypass. Groceries and a post office are in town. Buffalo Park has a sign for Dale Shewalter.',
  tusayan:
    'The South Rim page covers Tusayan and Grand Canyon Village. The access note says Tusayan is 0.2 miles west. The Tusayan post office does not accept general delivery. The page says to send UPS or FedEx to the Grand Canyon National Geographic Visitor Center at 450 Route 64.',
  'grand-canyon':
    'The list name is Grand Canyon South Rim. The access note says the village is 1.2 miles north, and most facilities are 2.5 miles from the South Kaibab trailhead. General delivery goes to the post office at 100 Mather Business Center.',
  'north-rim':
    'The page covers the North Rim and Jacob Lake. The Association says the North Rim village is temporarily closed year round because of the Dragon Bravo fire in 2025. Before that fire, many services were seasonal from May until October and depended on winter road closures. The access note says the village is about 2 miles southwest on Highway 67.',
  'jacob-lake':
    'The North Rim page also covers Jacob Lake. The Association says many services are seasonal from May until October and depend on winter road closures. The access note says Jacob Lake is 2.4 miles southwest.',
  fredonia:
    'The list label Kanab opens this page, and the page title is Fredonia. The page says Fredonia has few services. The access note says Fredonia is 32 miles west on Winter Road.',
  kanab:
    'The list label is Kanab, and the page is Fredonia and Kanab. The page says Kanab has the groceries and the outfitter. The access note says Kanab is 10 miles north on House Rock Valley Road, then 39 miles west on Highway 89.',
};

const resupply = places.map((place) => {
  const extra = TOWN_NOTES[place.id];
  if (!extra) throw new Error(`No gateway note for ${place.id}`);
  return {
    id: place.id,
    name: DISPLAY[place.id] || place.gazName,
    lat: round5(place.lat),
    lng: round5(place.lng),
    kind: 'resupply',
    note: `${extra} Official Arizona Trail gateway. ${pinSentence(place)} What is open varies, so confirm before you ship a box.`,
  };
});

const SAGUARO =
  'Saguaro National Park requires a park entrance permit and a camping permit. Camping in the park is only at Grass Shack and Manning Camp. From January 15 to April 30 and from September 15 to November 30, the Arizona Trail thru-hiker permit covers shared sites at either place for up to 14 days. The rest of the year, a wilderness permit is tied to one site. No fires. Dispersed camping in the park is prohibited. Permits are on Recreation.gov.';

const CANYON =
  'Grand Canyon National Park requires a permit to camp below the rim, and the only developed campgrounds on the trail there are Bright Angel and Cottonwood. A February 17, 2026 Association note says walk-up permits for thru-hikers at Bright Angel start March 15. The stock site holds 6 people for one night. Book it in person at the South Rim Backcountry Information Center, 8 am to noon or 1 pm to 5 pm. Check the permits page, because work on the transcanyon waterline has changed which sites are open.';

const camping = [
  {
    id: 'camp-la-selvilla',
    name: 'La Selvilla Campground',
    lat: 32.06407,
    lng: -110.62254,
    kind: 'camping',
    note: 'The Association maps this campground on passage 8. Colossal Cave Mountain Park charges a fee, and you must stay at La Selvilla or El Bosquecito. This pin is La Selvilla. The Association does not publish a separate point for El Bosquecito. Call 520-647-7275.',
  },
  {
    id: 'camp-grass-shack',
    name: 'Grass Shack Campground',
    lat: 32.18395,
    lng: -110.59276,
    kind: 'camping',
    note: `The Association maps this campground on passage 9. The waypoint note says 2 track. ${SAGUARO}`,
  },
  {
    id: 'camp-manning',
    name: 'Manning Campground',
    lat: 32.20743,
    lng: -110.55483,
    kind: 'camping',
    note: `The Association maps this campground on passage 9. ${SAGUARO}`,
  },
  {
    id: 'camp-molino',
    name: 'Molino Basin Campground',
    lat: 32.33755,
    lng: -110.6911,
    kind: 'camping',
    note: 'The Association maps this campground on passage 10, on the Catalina Highway.',
  },
  {
    id: 'camp-hirabayashi',
    name: 'Gordon Hirabayashi Campground',
    lat: 32.33917,
    lng: -110.71694,
    kind: 'camping',
    note: 'Passage 11 lists Gordon Hirabayashi Campground, also called Prison Camp, as the southern vehicle access. The Forest Service season is November through April. This pin is the Forest Service campground point. The passage access coordinate is 32.33581, -110.71972.',
  },
  {
    id: 'camp-hitchcock',
    name: 'General Hitchcock Campground',
    lat: 32.37832,
    lng: -110.68406,
    kind: 'camping',
    note: 'The Association maps this campground on passage 11E, the Pusch Ridge Wilderness bypass. The Forest Service season is May through December 15. A single site is $20 and a double site is $40.',
  },
  {
    id: 'camp-rock-crossing',
    name: 'Rock Crossing Campground',
    lat: 34.56191,
    lng: -111.21944,
    kind: 'camping',
    note: 'The Association marks Rock Crossing as seasonally open. The waypoint typed as a campground is the trail junction, so this pin is the spigot the water layer maps at the campground.',
  },
  {
    id: 'camp-blue-ridge',
    name: 'Blue Ridge Campground',
    lat: 34.59156,
    lng: -111.20056,
    kind: 'camping',
    note: 'The Association maps this campground on passage 27. The water layer says the faucet also serves Moqui and is open mid May through September.',
  },
  {
    id: 'camp-double-springs',
    name: 'Double Springs Campground',
    lat: 34.94223,
    lng: -111.493,
    kind: 'camping',
    note: 'The Association maps this campground on passage 29. The water layer lists springs and faucets here.',
  },
  {
    id: 'camp-dairy-springs',
    name: 'Dairy Springs Campground',
    lat: 34.95554,
    lng: -111.48542,
    kind: 'camping',
    note: 'The Association water layer names this campground and lists springs and faucets. The waypoint layer types the nearby point as a trail junction, so this pin is the water-layer point.',
  },
  {
    id: 'camp-pine-grove',
    name: 'Pine Grove Campground',
    lat: 35.03035,
    lng: -111.46192,
    kind: 'camping',
    note: 'The Association water layer names this campground and says the faucets are open May through Columbus Day.',
  },
  {
    id: 'camp-lakeview',
    name: 'Lakeview Campground',
    lat: 35.06653,
    lng: -111.49735,
    kind: 'camping',
    note: 'The Association water layer names this campground and says the faucets are open May through Columbus Day.',
  },
  {
    id: 'camp-sandys',
    name: 'Sandys Canyon Campground',
    lat: 35.12475,
    lng: -111.59866,
    kind: 'camping',
    note: 'The Association water layer names this campground and says the faucet is open May through Columbus Day.',
  },
  {
    id: 'camp-mather',
    name: 'Mather Campground',
    lat: 36.04855,
    lng: -112.11664,
    kind: 'camping',
    note: 'The Association maps water at this South Rim campground. It is above the rim. A permit to camp below the rim is separate.',
  },
  {
    id: 'camp-bright-angel',
    name: 'Bright Angel Campground',
    lat: 36.1025,
    lng: -112.09591,
    kind: 'camping',
    note: `The waypoint layer types this as the trail junction at Bright Angel Campground. The permits page names it as a developed campground. ${CANYON}`,
  },
  {
    id: 'camp-cottonwood',
    name: 'Cottonwood Campground',
    lat: 36.17,
    lng: -112.04102,
    kind: 'camping',
    note: `The Association maps this campground on passage 38. ${CANYON}`,
  },
  {
    id: 'camp-north-rim',
    name: 'North Rim Campground',
    lat: 36.21041,
    lng: -112.06082,
    kind: 'camping',
    note: 'The Association maps a spigot at this campground. Passage 38 says North Rim facilities are closed from mid-October to mid-May. The gateway page says the North Rim village is temporarily closed year round because of the Dragon Bravo fire in 2025.',
  },
];

function assertStops(stops, label) {
  const ids = new Set();
  for (const stop of stops) {
    if (ids.has(stop.id)) throw new Error(`Duplicate ${label} id ${stop.id}`);
    ids.add(stop.id);
    if (/[—–]/.test(`${stop.name} ${stop.note}`)) throw new Error(`Em dash in ${stop.name}`);
    if (stop.lat == null || stop.lng == null) throw new Error(`No point for ${stop.name}`);
  }
}

assertStops(resupply, 'resupply');
assertStops(camping, 'camping');
assertStops(water, 'water');
if (water.some((stop) => /hot spring|warm spring|poison/i.test(stop.name))) {
  throw new Error('Hot or poison source left in the water list');
}
if (water.some((stop) => /water from hikers|water from campers|snowbowl|convenience/i.test(stop.name))) {
  throw new Error('Non-source left in the water list');
}

const data = {
  source:
    'Arizona Trail Association gateway pages, the public water-source and waypoint layers on the Association feature service (services3.arcgis.com, Arizona National Scenic Trail Feature Layers view), passage pages, and the permits page. Not the FarOut water report. Town pins are USGS GNIS populated places.',
  resupply: withMiles(resupply).map(({ offCorridorMi, ...stop }) => stop),
  camping: withMiles(camping).map(({ offCorridorMi, ...stop }) => stop),
  water: withMiles(water).map(({ offCorridorMi, ...stop }) => stop),
};

writeFileSync('content/data/azt-field-stops.json', JSON.stringify(data, null, 2) + '\n');

const report = withMiles(resupply);
console.log(`resupply ${data.resupply.length}, camping ${data.camping.length}, water ${data.water.length}, dropped caches ${drop.size}`);
for (const stop of report) {
  console.log(`${String(stop.mile).padStart(4)}  ${String(stop.offCorridorMi).padStart(5)}  ${stop.name}`);
}
