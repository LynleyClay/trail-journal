/**
 * Build Colorado Trail resupply stops from the Colorado Trail Foundation
 * segment table and the collegiate page. Town pins are USGS GNIS.
 * Mount Princeton Hot Springs is the USGS spring of that name.
 *
 * Water and camping stay empty. The mile-by-mile water chart and the
 * campsite notes are in the paid databook and guidebook.
 *
 * Mile 0 is the Denver end of this app's 567 mile corridor.
 * Run: node scripts/build-ct-field-stops.mjs
 */
import { writeFileSync } from 'node:fs';
import { mileAlongCt, withMiles } from './add-ct-stop-miles.mjs';

const NO_STORE =
  'The segment page does not publish a store list. What is open varies, so confirm before you ship a box.';

const towns = [
  {
    id: 'littleton',
    name: 'Littleton',
    lat: 39.61333,
    lng: -105.01666,
    note: `The segment page names the Denver metro area for segment 1, and it names Littleton among the suburbs. It does not print a distance from the trail. ${NO_STORE} The pin is the USGS populated place. The same point is filed in Arapahoe, Douglas, and Jefferson counties.`,
  },
  {
    id: 'conifer',
    name: 'Conifer',
    lat: 39.52111,
    lng: -105.30528,
    note: `The segment page names Conifer as a nearby town on segment 2, 15 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Jefferson County, Colorado.`,
  },
  {
    id: 'buffalo-creek',
    name: 'Buffalo Creek',
    lat: 39.38666,
    lng: -105.27028,
    note: `The segment page names Buffalo Creek as a nearby town on segment 3, 3.2 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Jefferson County, Colorado.`,
  },
  {
    id: 'bailey',
    name: 'Bailey',
    lat: 39.40555,
    lng: -105.47334,
    note: `The segment page names Bailey as a nearby town on segments 3, 4, 5, and 6, 8 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Park County, Colorado.`,
  },
  {
    id: 'jefferson',
    name: 'Jefferson',
    lat: 39.37722,
    lng: -105.80058,
    note: `The segment page names Jefferson as a nearby town on segments 5 and 6, 4.5 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Park County, Colorado.`,
  },
  {
    id: 'fairplay',
    name: 'Fairplay',
    lat: 39.22472,
    lng: -106.00197,
    note: `The segment page names Fairplay as a nearby town on segments 5 and 6, 20 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Park County, Colorado.`,
  },
  {
    id: 'breckenridge',
    name: 'Breckenridge',
    lat: 39.48166,
    lng: -106.03836,
    note: `The segment page names Breckenridge as a nearby town on segments 6 and 7, 4 miles from the trail. The biking page names it as a town for an unsupported thru-bike. ${NO_STORE} The pin is the USGS populated place in Summit County, Colorado.`,
  },
  {
    id: 'frisco',
    name: 'Frisco',
    lat: 39.57444,
    lng: -106.09753,
    note: `The segment page names Frisco as a nearby town on segments 6 and 7, 5 miles from the trail. The biking page names it as a town for an unsupported thru-bike. ${NO_STORE} The pin is the USGS populated place in Summit County, Colorado.`,
  },
  {
    id: 'copper-mountain',
    name: 'Copper Mountain',
    lat: 39.50666,
    lng: -106.14225,
    note: `The segment page lists Copper Mountain under nearby towns on segments 7 and 8, less than 1 mile from the trail. ${NO_STORE} The pin is the USGS populated place in Summit County. Summits of the same name in other counties are not this pin.`,
  },
  {
    id: 'leadville',
    name: 'Leadville',
    lat: 39.25083,
    lng: -106.29253,
    note: `The segment page names Leadville as a nearby town on segments 8, 9, 10, and 11, 8 miles from the trail. The biking page names it as a town for an unsupported thru-bike. ${NO_STORE} The pin is the USGS populated place in Lake County, Colorado.`,
  },
  {
    id: 'twin-lakes',
    name: 'Twin Lakes',
    lat: 39.08278,
    lng: -106.38198,
    note: `The segment page names Twin Lakes Village as a nearby town on segment 11 and on Collegiate West segment CW01, 1 mile from the trail. The collegiate page lists it as a resupply point on both Collegiate routes. ${NO_STORE} The pin is the USGS populated place Twin Lakes in Lake County, Colorado. A different Twin Lakes in Adams County is not this pin.`,
  },
  {
    id: 'buena-vista',
    name: 'Buena Vista',
    lat: 38.84222,
    lng: -106.13114,
    note: `The segment page names Buena Vista as a nearby town on segments 12 and 13 and on Collegiate West segments CW02 and CW03, 9.5 miles from the trail. The collegiate page and the biking page both list it for resupply. ${NO_STORE} The pin is the USGS populated place in Chaffee County, Colorado.`,
  },
  {
    id: 'mount-princeton-hot-springs',
    name: 'Mount Princeton Hot Springs',
    lat: 38.7330583,
    lng: -106.1625287,
    note: `The segment page names Mt. Princeton Hot Springs as a nearby town on segments 13 and 14, and it says the stop is on the trail. The collegiate page lists Mount Princeton Hot Springs as a resupply point on the eastern Collegiate route. ${NO_STORE} The pin is the USGS spring of this name in Chaffee County. It is not the Forest Service campground named Mt. Princeton.`,
  },
  {
    id: 'salida',
    name: 'Salida',
    lat: 38.53473,
    lng: -105.99891,
    note: `The segment page names Salida as a nearby town on segments 14 and 15 and on Collegiate West segment CW05, 15 miles from the trail. The collegiate page and the biking page both list it for resupply. ${NO_STORE} The pin is the USGS populated place in Chaffee County, Colorado.`,
  },
  {
    id: 'monarch-pass',
    name: 'Monarch Pass',
    lat: 38.49667,
    lng: -106.32559,
    note: `The collegiate page lists Monarch Pass as a resupply point on the Collegiate Loop and on the west route. The segment table does not name it as a nearby town. Segment 14 ends at US-50 and segment 15 begins there. The collegiate page does not publish a store list. What is open varies, so confirm before you ship a box. The pin is the USGS gap. The same point is filed in Chaffee County and Gunnison County.`,
  },
  {
    id: 'gunnison',
    name: 'Gunnison',
    lat: 38.54583,
    lng: -106.92533,
    note: `The segment page names Gunnison as a nearby town on segments 17 and 18 and on Collegiate West segment CW05, 39 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Gunnison County, Colorado.`,
  },
  {
    id: 'saguache',
    name: 'Saguache',
    lat: 38.08751,
    lng: -106.14198,
    note: `The segment page names Saguache as a nearby town on segments 17 and 18, 31 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Saguache County, Colorado.`,
  },
  {
    id: 'creede',
    name: 'Creede',
    lat: 37.84917,
    lng: -106.92644,
    note: `The segment page names Creede as a nearby town on segments 20 and 21, 10 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Mineral County, Colorado.`,
  },
  {
    id: 'lake-city',
    name: 'Lake City',
    lat: 38.03,
    lng: -107.31534,
    note: `The segment page names Lake City as a nearby town on segments 21 and 22, 17 miles from the trail. ${NO_STORE} The pin is the USGS populated place in Hinsdale County, Colorado.`,
  },
  {
    id: 'silverton',
    name: 'Silverton',
    lat: 37.81195,
    lng: -107.66452,
    note: `The segment page names Silverton as a nearby town on segments 23, 24, and 25, 6 miles from the trail. The biking page names it as a town for an unsupported thru-bike. ${NO_STORE} The pin is the USGS populated place in San Juan County, Colorado.`,
  },
  {
    id: 'durango',
    name: 'Durango',
    lat: 37.27529,
    lng: -107.88008,
    note: `The segment page names Durango as the nearby town for segment 28 and does not print a distance from the trail. ${NO_STORE} The pin is the USGS populated place in La Plata County, Colorado.`,
  },
];

const highlights = [
  {
    id: 'waterton',
    name: 'Eastern terminus',
    lat: 39.49361,
    lng: -105.08861,
  },
  {
    id: 'durango-end',
    name: 'Southern terminus',
    lat: 37.331357,
    lng: -107.902765,
  },
];

function finish(stop) {
  const { mile, offCorridorMi } = mileAlongCt(stop);
  const off =
    offCorridorMi === 0
      ? 'On this corridor the pin is on the line.'
      : `On this corridor the pin is about ${offCorridorMi.toFixed(1)} miles off the line.`;
  return {
    id: stop.id,
    name: stop.name,
    lat: stop.lat,
    lng: stop.lng,
    kind: 'resupply',
    note: `${stop.note} ${off}`,
    mile,
    offCorridorMi,
  };
}

const resupply = towns.map(finish).sort((a, b) => a.mile - b.mile || a.name.localeCompare(b.name));

const data = {
  source:
    'Colorado Trail Foundation segment table at coloradotrail.org/trail/segments-of-the-ct, the collegiate east and west page, and the mountain biking page. Town pins are USGS GNIS populated places, except Mount Princeton Hot Springs, which is the USGS spring of that name, and Monarch Pass, which is the USGS gap. Water and camping charts in the paid databook and guidebook are not copied. Not a paid phone app.',
  resupply: resupply.map(({ offCorridorMi, ...stop }) => stop),
  camping: [],
  water: [],
};

writeFileSync(
  new URL('../content/data/ct-field-stops.json', import.meta.url),
  JSON.stringify(data, null, 2) + '\n',
);

console.log('resupply', resupply.length);
for (const stop of resupply) {
  console.log(String(stop.mile).padStart(4), String(stop.offCorridorMi).padStart(6), stop.name);
}
console.log('highlights');
for (const stop of withMiles(highlights)) {
  console.log(stop.mile, stop.offCorridorMi, stop.name, stop.lat, stop.lng);
}
