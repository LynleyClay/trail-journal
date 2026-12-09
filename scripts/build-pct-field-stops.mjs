/**
 * Build content/data/pct-field-stops.json.
 *
 * Resupply: every point in the PCTA public layer
 *   Trail_Town_Resupply_Public (services5.arcgis.com, org ZldHa25efPFpMmfB).
 * Camping: only sites named by NPS, USFS, or PCTA.
 * Water: those developed sources, plus named USGS GNIS springs whose mapped
 * point is within 0.3 miles of the PCTA centerline (scripts/pct-gnis-springs.json).
 * Springs named poison, geyser, hot, or warm are left off. They are not
 * drinking water. The crowdsourced PCT Water Report is not used.
 *
 * Input snapshot: scripts/pct-pcta-towns.geojson (that feature query).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { withMiles } from './add-pct-stop-miles.mjs';

const MILE_NOTE =
  "Miles are northbound estimates snapped to this app's PCT corridor (2,650 mi), not PCTA centerline miles.";

function slug(name) {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function round5(n) {
  return Number(n.toFixed(5));
}

const SPECIAL = {
  'Kennedy Meadows South':
    'Last store before the High Sierra. Yosemite, Sequoia, and Kings Canyon require a wilderness permit and an approved bear canister.',
  'Muir Trail Ranch':
    'Seasonal Sierra ranch and mail drop. Confirm they are open before you ship a bucket.',
  'Vermillion Valley Resort':
    'Edison Lake resort. Seasonal ferry, or a long walk. Confirm the ferry before you count on it.',
  "Red's Meadow":
    'Seasonal store and cafe. A shuttle runs to Mammoth Lakes when the road is open.',
  'Mammoth Lakes': "Full town. Side trip from Red's Meadow.",
  'Tuolumne Meadows':
    'Seasonal store and campground in Yosemite. Nights beyond the campground need a wilderness permit.',
  'Yosemite Valley':
    'Valley services are a side trip off the PCT. The trail stays in the high country at Tuolumne Meadows.',
  'Lone Pine':
    'Eastern Sierra town. PCTA lists it as a side trail, not a point the PCT walks through.',
  Independence: 'Eastern Sierra town. Side trip, often over Kearsarge Pass.',
  Bishop: 'Eastern Sierra town. PCTA lists it as a side trail.',
  Idyllwild: 'PCTA notes that reaching town depends on which San Jacinto side trail you take.',
  Stehekin: 'No through road. NPS says use the shuttle or boat, and send mail by USPS only.',
  'Manning Park Resort':
    'In British Columbia, north of the border. The 2025 PCTA centerline update removed the connecting trail because entry to Canada was not permitted. Confirm current border rules. The northern terminus in this app is the border.',
  'Big Lake Youth Camp':
    'Private camp, not a public campground. Confirm whether they are accepting hiker packages.',
  'Mazama Village':
    'Crater Lake store and campground. NPS says backcountry water in the park is scarce.',
  'Old Station':
    'Small services before the Hat Creek Rim. PCTA calls that rim about 30 miles between reliable water.',
  'McArthur-Burney Falls Memorial State Park':
    'State park campground and small store. The PCT passes the park.',
};

function resupplyNote(location, stateLabel, businessOnly) {
  const lead = businessOnly
    ? `PCTA business stop in ${stateLabel}.`
    : `PCTA resupply town in ${stateLabel}.`;
  const extra = SPECIAL[location];
  return extra ? `${lead} ${extra}` : lead;
}

function resupplyFromTowns(geo) {
  const seen = new Set();
  return geo.features.map((feature) => {
    const location = feature.properties.Location.trim();
    const state = feature.properties.State;
    const stateLabel = location === 'Manning Park Resort' ? 'BC' : state;
    const businessOnly =
      feature.properties.Generally_only_businesses === 'x' && feature.properties.F_Town_ !== 'x';
    let id = slug(location);
    if (seen.has(id)) id = `${id}-${stateLabel.toLowerCase()}`;
    seen.add(id);
    const [lng, lat] = feature.geometry.coordinates;
    const name =
      location === 'Vermillion Valley Resort'
        ? 'Vermilion Valley Resort'
        : location === 'Manning Park Resort'
          ? 'Manning Park Resort, BC'
          : location;
    return {
      id,
      name,
      lat: round5(lat),
      lng: round5(lng),
      kind: 'resupply',
      note: resupplyNote(location, stateLabel, businessOnly),
    };
  });
}

const camping = [
  {
    id: 'lake-morena-campground',
    name: 'Lake Morena County Park Campground',
    lat: 32.68439,
    lng: -116.51783,
    kind: 'camping',
    note: 'San Diego County campground where the PCT passes the lake. PCTA also requires a permit for dispersed camping on nearby Cleveland National Forest miles.',
  },
  {
    id: 'burnt-rancheria',
    name: 'Burnt Rancheria Campground',
    lat: 32.86142,
    lng: -116.41724,
    kind: 'camping',
    note: 'Developed campground at Mount Laguna. PCTA: dispersed camping is prohibited in the Laguna Mountain Recreation Area. Confirm the campground is open.',
  },
  {
    id: 'kennedy-meadows-campground',
    name: 'Kennedy Meadows Campground',
    lat: 36.0518,
    lng: -118.13047,
    kind: 'camping',
    note: 'Inyo National Forest campground at the south end of the Sierra. The Forest Service lists it with no fee. The general store nearby is the resupply. North of here, most Sierra camping is at-large with a wilderness permit, so individual sites are not listed.',
  },
  {
    id: 'domingo-springs',
    name: 'Domingo Springs Campground',
    lat: 40.36035,
    lng: -121.34514,
    kind: 'camping',
    note: 'Lassen National Forest campground listed with Pacific Crest Trail recreation, south of Lassen Volcanic National Park. The park allows backcountry camping and has no designated backcountry sites.',
  },
  {
    id: 'tuolumne-campground',
    name: 'Tuolumne Meadows Campground',
    lat: 37.87215,
    lng: -119.35592,
    kind: 'camping',
    note: 'Yosemite developed campground on the PCT. Seasonal. A wilderness permit is required once you leave the campground. Bear canister required in the park.',
  },
  {
    id: 'burney-falls-campground',
    name: 'McArthur-Burney Falls Memorial State Park',
    lat: 41.01205,
    lng: -121.65026,
    kind: 'camping',
    note: 'California state park campground. The PCT passes the park. Summer sites are usually by reservation.',
  },
  {
    id: 'hyatt-lake-camp',
    name: 'Hyatt Lake Recreation Area',
    lat: 42.16888,
    lng: -122.46397,
    kind: 'camping',
    note: 'Developed campground at Hyatt Lake. PCTA lists the lake as a business stop. Confirm sites and water.',
  },
  {
    id: 'fish-lake-camp',
    name: 'Fish Lake',
    lat: 42.39423,
    lng: -122.31439,
    kind: 'camping',
    note: 'PCTA lists Fish Lake as a business stop. It is a developed lake resort used for camping and resupply. Confirm sites and water.',
  },
  {
    id: 'lake-of-the-woods-camp',
    name: 'Lake of the Woods',
    lat: 42.37886,
    lng: -122.21162,
    kind: 'camping',
    note: 'PCTA lists Lake of the Woods as a business stop. Developed resort and campground. Confirm sites and water.',
  },
  {
    id: 'mazama-campground',
    name: 'Mazama Campground',
    lat: 42.86527,
    lng: -122.16288,
    kind: 'camping',
    note: 'Crater Lake developed campground at Mazama Village. Separate from the backcountry sites. NPS: Dutton Creek and Red Cone camps are closed. No camping on the rim alternate.',
  },
  {
    id: 'lightning-springs-camp',
    name: 'Lightning Springs',
    lat: 42.93372,
    lng: -122.1805,
    kind: 'camping',
    note: 'NPS designated backcountry camp in Crater Lake National Park. Two sites, reliable water, often crowded. A backcountry permit is required except where a PCTA long-distance permit and the trail register cover the PCT corridor itself.',
  },
  {
    id: 'grouse-hill-camp',
    name: 'Grouse Hill',
    lat: 42.99106,
    lng: -122.13023,
    kind: 'camping',
    note: 'NPS designated backcountry camp reserved for PCT hikers. Three sites. No reliable water. Campfires are not allowed in the Crater Lake backcountry.',
  },
  {
    id: 'shelter-cove-camp',
    name: 'Shelter Cove',
    lat: 43.58168,
    lng: -122.03994,
    kind: 'camping',
    note: 'PCTA lists Shelter Cove as a business stop on Odell Lake. Developed resort and campground. Confirm sites and water.',
  },
  {
    id: 'elk-lake-camp',
    name: 'Elk Lake Resort',
    lat: 43.98014,
    lng: -121.80655,
    kind: 'camping',
    note: 'PCTA lists Elk Lake as a business stop. Developed resort. Confirm sites and water.',
  },
  {
    id: 'olallie-lake-camp',
    name: 'Olallie Lake campgrounds',
    lat: 44.8138,
    lng: -121.78896,
    kind: 'camping',
    note: 'Mt. Hood National Forest lists Camp Ten, Horseshoe Lake, Lower Lake, Paul Dennis, and Peninsula campgrounds at Olallie Lake, plus the resort. PCTA lists Olallie Lake as a business stop.',
  },
  {
    id: 'diamond-lake-camp',
    name: 'Diamond Lake',
    lat: 43.17752,
    lng: -122.13815,
    kind: 'camping',
    note: 'PCTA lists Diamond Lake as a business stop off the immediate tread. Developed resort and campground. Confirm sites and water.',
  },
  {
    id: 'white-pass-lake-camp',
    name: 'White Pass Lake Campground',
    lat: 46.64497,
    lng: -121.38421,
    kind: 'camping',
    note: 'Okanogan-Wenatchee National Forest campground at White Pass (also called Leech Lake). The PCTA resupply point is the pass.',
  },
  {
    id: 'six-mile-camp',
    name: 'Six Mile Camp',
    lat: 48.46319,
    lng: -120.7829,
    kind: 'camping',
    note: 'NPS designated camp on the PCT in North Cascades National Park. Bear box. No dispersed camping in the park. PCTA long-distance permit holders may use this site without a separate park permit. Other hikers need a park backcountry permit. Fireweed, Hideaway, and South Fork are also designated on this stretch and are not pinned here.',
  },
  {
    id: 'north-fork-camp',
    name: 'North Fork Camp',
    lat: 48.45645,
    lng: -120.84391,
    kind: 'camping',
    note: 'NPS designated camp on the Pacific Crest Trail in North Cascades National Park. Bear box. A park backcountry permit is required. A PCTA long-distance permit alone does not cover this site.',
  },
  {
    id: 'bridge-creek-camp',
    name: 'Bridge Creek Camp',
    lat: 48.43035,
    lng: -120.86702,
    kind: 'camping',
    note: 'NPS designated camp on the PCT in North Cascades National Park. No dispersed camping in the park. PCTA long-distance permit holders may use this site without a separate park permit.',
  },
  {
    id: 'lakeview-campground',
    name: 'Lakeview Campground',
    lat: 48.30761,
    lng: -120.65343,
    kind: 'camping',
    note: 'Stehekin Valley campground near the landing. NPS: reserve it in peak season (late May to mid-September). The backpacker group camp is one night, the day before or after a backcountry trip.',
  },
  {
    id: 'purple-point-campground',
    name: 'Purple Point Campground',
    lat: 48.31291,
    lng: -120.65769,
    kind: 'camping',
    note: 'Stehekin Valley campground. NPS: reservations are required in peak season. Bear boxes are provided in the valley camps.',
  },
  {
    id: 'harlequin-campground',
    name: 'Harlequin Campground',
    lat: 48.34795,
    lng: -120.71448,
    kind: 'camping',
    note: 'Stehekin Valley campground up the valley road. NPS: reservations are required in peak season. From mid-September to late May the valley campgrounds are first come, first served with limited services.',
  },
];

const water = [
  {
    id: 'socal-dry',
    name: 'Southern California dry stretch',
    lat: 33.09637,
    lng: -116.47259,
    kind: 'water',
    note: 'Not a water source. Point is on the PCTA centerline near their mile 77. PCTA: Southern California has long dry stretches, sometimes about 30 miles between water. Faucets and tanks run dry. Do not rely on caches. The PCT Water Report is crowdsourced and PCTA does not verify it. Treat anything you find.',
  },
  {
    id: 'lake-morena-water',
    name: 'Lake Morena campground water',
    lat: 32.68439,
    lng: -116.51783,
    kind: 'water',
    note: 'San Diego County park. Developed water when the campground is open. Do not count on caches farther north in the desert.',
  },
  {
    id: 'kennedy-meadows-water',
    name: 'Kennedy Meadows water',
    lat: 36.0518,
    lng: -118.13047,
    kind: 'water',
    note: 'Inyo National Forest campground and the nearby general store. Confirm what is open. PCTA: north of here, spring creek crossings in the Sierra can be dangerous. Treat backcountry water. This is not a catalog of Sierra springs.',
  },
  {
    id: 'tuolumne-water',
    name: 'Tuolumne Meadows water',
    lat: 37.87215,
    lng: -119.35592,
    kind: 'water',
    note: 'Yosemite developed water when the campground and store are open. Seasonal. Treat water once you are in the backcountry.',
  },
  {
    id: 'hat-creek-rim',
    name: 'Hat Creek Rim (dry stretch)',
    lat: 40.76767,
    lng: -121.39369,
    kind: 'water',
    note: 'Not a water source. Point is on the PCTA centerline near their mile 1389. PCTA: the Hat Creek Rim is one of the longest dry sections, about 30 miles between reliable sources. Lassen National Forest says there is often no water for about 26 miles on this rim.',
  },
  {
    id: 'burney-falls-water',
    name: 'Burney Falls park water',
    lat: 41.01205,
    lng: -121.65026,
    kind: 'water',
    note: 'State park water at McArthur-Burney Falls, where the PCT passes the campground. Confirm the spigots are on.',
  },
  {
    id: 'mazama-water',
    name: 'Mazama Village water',
    lat: 42.86527,
    lng: -122.16288,
    kind: 'water',
    note: 'Crater Lake developed water when Mazama Village is open. NPS: backcountry water is scarce and many sources are dry by late July. Carry at least a gallon per person. Treat creek water.',
  },
  {
    id: 'lightning-springs-water',
    name: 'Lightning Springs',
    lat: 42.93372,
    lng: -122.1805,
    kind: 'water',
    note: 'NPS lists Lightning Springs as reliable water at the designated camp. Often crowded. The park says to treat creek water. Grouse Hill camp has no reliable water.',
  },
  {
    id: 'timberline-water',
    name: 'Timberline Lodge water',
    lat: 45.33132,
    lng: -121.71059,
    kind: 'water',
    note: 'Timberline Lodge sits on the PCT at Mount Hood. Potable water inside when the lodge is open.',
  },
  {
    id: 'cascade-locks-water',
    name: 'Cascade Locks water',
    lat: 45.67014,
    lng: -121.89177,
    kind: 'water',
    note: 'The trail meets Cascade Locks. Town water, not a backcountry source.',
  },
  {
    id: 'white-pass-water',
    name: 'White Pass water',
    lat: 46.64497,
    lng: -121.38421,
    kind: 'water',
    note: 'White Pass store and the Forest Service campground at White Pass Lake. Confirm what is open. Not a backcountry spring.',
  },
  {
    id: 'snoqualmie-water',
    name: 'Snoqualmie Pass water',
    lat: 47.42019,
    lng: -121.41185,
    kind: 'water',
    note: 'Snoqualmie Pass services on the trail. Town water when businesses are open. Not a backcountry spring.',
  },
  {
    id: 'stehekin-water',
    name: 'Stehekin water',
    lat: 48.30926,
    lng: -120.65623,
    kind: 'water',
    note: 'Treated water in the Stehekin valley. NPS: reach the landing by shuttle or boat.',
  },
];

const NOT_DRINKING_SPRING = /poison|geyser|hot spring|warm spring/i;

function springNote(spring) {
  const place =
    spring.offMi < 0.05
      ? 'The mapped point is on the PCTA centerline.'
      : `The mapped point is about ${(Math.round(spring.offMi * 10) / 10).toFixed(1)} mi from the PCTA centerline.`;
  const extras = [];
  if (spring.name === 'Soda Springs') {
    extras.push('It is a mineral spring, so confirm you can drink it.');
  }
  if (spring.name === 'Sulphur Spring') {
    extras.push('The name means it may taste of sulphur.');
  }
  if (spring.name === 'Waterhole Mine Spring') {
    extras.push('The name places it at a mine, so skip it if the water looks or smells off.');
  }
  if (spring.name === 'Red Cone Spring') {
    extras.push('NPS has closed the Red Cone backcountry camp. This pin is the spring only.');
  }
  if (spring.name === 'Domingo Spring') {
    extras.push('It is the spring at the Forest Service Domingo Springs Campground.');
  }
  if (spring.name === 'Strawberry Cienaga') {
    extras.push('A cienaga is a spring-fed marsh, so it can be muddy and seasonal.');
  }
  const extra = extras.length ? ` ${extras.join(' ')}` : '';
  return `USGS GNIS named spring in ${spring.county} County, ${spring.state}. ${place} Flow is not checked and the spring can be dry. Treat.${extra}`;
}

function springsFromGnis(snapshot) {
  const kept = [];
  const skipped = [];
  for (const spring of snapshot.springs) {
    if (NOT_DRINKING_SPRING.test(spring.name)) {
      skipped.push(spring.name);
      continue;
    }
    kept.push({
      id: `gnis-${spring.id}`,
      name: spring.name,
      lat: spring.lat,
      lng: spring.lng,
      kind: 'water',
      note: springNote(spring),
    });
  }
  console.log(`GNIS springs kept ${kept.length}, left off: ${skipped.join(', ')}`);
  return kept;
}

const geo = JSON.parse(readFileSync(new URL('./pct-pcta-towns.geojson', import.meta.url), 'utf8'));
const gnis = JSON.parse(readFileSync(new URL('./pct-gnis-springs.json', import.meta.url), 'utf8'));
const resupply = withMiles(resupplyFromTowns(geo)).map(({ offCorridorMi, ...stop }) => stop);
const campingOut = withMiles(camping);
const waterOut = withMiles([...water, ...springsFromGnis(gnis)]);

const data = {
  source:
    'PCTA Trail Towns and Resupply Locations feature layer. Camping from NPS (North Cascades, Crater Lake, Yosemite, Stehekin) and USFS recreation sites. Water adds USGS GNIS named springs within 0.3 miles of the PCTA centerline. Not the PCT Water Report, and not FarOut or Halfmile waypoints.',
  mileNote: MILE_NOTE,
  coverage:
    'Resupply is the full PCTA town layer. Camping is developed campgrounds and designated sites those agencies name. Most of the PCT is dispersed camping and is not listed. Sequoia, Kings Canyon, Yosemite backcountry, and Lassen have at-large camping, not a shelter inventory. Water is developed water, two dry stretches PCTA or the Forest Service describe, and named GNIS springs within 0.3 miles of the PCTA centerline. Flow is not checked. Springs named poison, geyser, hot, or warm are left off, including Deep Creek Hot Springs. Creek crossings in the Sierra and Washington are not listed.',
  resupply,
  camping: campingOut.map(({ offCorridorMi, ...stop }) => stop),
  water: waterOut.map(({ offCorridorMi, ...stop }) => stop),
};

writeFileSync('content/data/pct-field-stops.json', JSON.stringify(data, null, 2) + '\n');

console.log(
  `resupply ${data.resupply.length} miles ${data.resupply[0].mile}-${data.resupply.at(-1).mile}`,
);
console.log(
  `camping ${data.camping.length} miles ${data.camping[0].mile}-${data.camping.at(-1).mile}`,
);
console.log(`water ${data.water.length} miles ${data.water[0].mile}-${data.water.at(-1).mile}`);
console.log('\nCamping distance from the coarse corridor (review, not dropped):');
for (const stop of campingOut) {
  console.log(`  ${stop.mile}\t${stop.offCorridorMi} mi off\t${stop.name}`);
}
console.log('\nResupply sample:');
for (const name of [
  'Campo',
  'Warner Springs',
  'Kennedy Meadows South',
  'Tuolumne Meadows',
  'Ashland',
  'Cascade Locks',
  'Stehekin',
  'Manning Park Resort, BC',
]) {
  const stop = data.resupply.find((s) => s.name === name || s.name.startsWith(name));
  console.log(`  ${stop ? stop.mile : 'MISSING'}\t${name}`);
}
