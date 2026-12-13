/**
 * Build content/data/pnt-field-stops.json from Pacific Northwest Trail
 * Association public charts and park camp points. Not FarOut, and not the
 * PNT Digest or the paid town guide.
 *
 * Resupply: towns on the V5.0 resupply chart still published at
 * pnt.org/pnta/know-before-you-go/plan-your-trip/trail-towns-resupply/.
 * Republic is one town with three road accesses. Bellingham is one town
 * with two. Bow and Edison are one chart row, and both are listed.
 * Fiest Creek Falls Resort, Bonaparte Lake Resort, and Ross Lake Resort
 * are on the chart and are not pinned. No public resort point was found.
 * Town pins are USGS GNIS populated places. Loomis is the Okanogan County
 * place, not the Pacific County place.
 *
 * Camping: designated sites on the association Glacier, Olympic interior,
 * and Olympic coast permit planners, where a park or Recreation.gov point
 * exists. Hannegan Trailhead Camp uses the Forest Service trailhead.
 * North Cascades backcountry camps, Bear Skull Cabin, Hannegan Pass Trail
 * Camp, and the five Olympic National Forest sites on the interior planner
 * are not pinned. The park point file would not download, and no current
 * public point was found.
 *
 * Water: empty. The association does not publish a drinking-water chart.
 *
 * Miles are snapped with scripts/add-pnt-stop-miles.mjs.
 */
import { writeFileSync } from 'node:fs';
import { mileAlongPnt } from './add-pnt-stop-miles.mjs';

function round5(n) {
  return Number(Number(n).toFixed(5));
}

function finish(stop) {
  const { mile, offCorridorMi } = mileAlongPnt(stop);
  let note = stop.note;
  if (offCorridorMi >= 2) {
    const n = Math.round(offCorridorMi);
    note += ` On this corridor the pin is about ${n} ${n === 1 ? 'mile' : 'miles'} off the line.`;
  }
  return {
    id: stop.id,
    name: stop.name,
    lat: round5(stop.lat),
    lng: round5(stop.lng),
    kind: stop.kind,
    note,
    mile,
  };
}

const confirm =
  'The association does not publish a store list. What is open varies, so confirm before you ship a box.';

function distanceSentence(trail, road) {
  const trailText = trail == null ? null : `${trail} ${trail === 1 ? 'mile' : 'miles'} on trails`;
  const roadText = `${road} ${road === 1 ? 'mile' : 'miles'} by road`;
  if (trail == null) return `The chart leaves the trail distance blank and lists ${roadText}.`;
  if (trail === 0 && road === 0) return 'The chart places it on the primary route.';
  if (trail === 0) return `The chart lists 0 miles on trails and ${roadText}.`;
  if (road === 0) return `The chart lists ${trailText} and 0 miles by road.`;
  return `The chart lists ${trailText} and ${roadText}.`;
}

function town(id, name, lat, lng, where, extra, trail, road) {
  const sentences = [
    `The resupply chart names ${name}.`,
    trail == null && road == null ? null : distanceSentence(trail, road),
    extra,
    `The pin is the USGS populated place in ${where}.`,
    confirm,
  ].filter(Boolean);
  return { id, name, lat, lng, kind: 'resupply', note: sentences.join(' ') };
}

const resupply = [
  town(
    'east-glacier',
    'East Glacier',
    48.44692,
    -113.22316,
    'Glacier County, Montana',
    'The chart names the Amtrak station and prints the distance as 97 or 66.7 miles from the PNT. It is not on the primary-route mileage. The permits page says the eastern terminus is 60 miles north of East Glacier. USGS also maps a place named East Glacier Park about half a mile from East Glacier Park Village.',
    null,
    null,
  ),
  town('polebridge', 'Polebridge', 48.76525, -114.28515, 'Flathead County, Montana', 'The Glacier permit planner calls it an off-grid community with a hostel, a bakery, and a tavern. Backcountry permits are issued at the Polebridge Ranger Station.', 0, 0),
  town('eureka', 'Eureka', 48.87997, -115.05351, 'Lincoln County, Montana', '', 0, 0),
  town('rexford', 'Rexford', 48.89941, -115.17213, 'Lincoln County, Montana', '', null, 0.2),
  town('yaak', 'Yaak', 48.83302, -115.70881, 'Lincoln County, Montana', '', 0, 7.3),
  town('bonners-ferry', 'Bonners Ferry', 48.69133, -116.31632, 'Boundary County, Idaho', '', 0, 15),
  town('metaline-falls', 'Metaline Falls', 48.86382, -117.37248, 'Pend Oreille County, Washington', '', 0, 0),
  town('northport', 'Northport', 48.91603, -117.78166, 'Stevens County, Washington', '', 0, 0),
  town('orient', 'Orient', 48.86602, -118.2028, 'Ferry County, Washington', '', 0, 3.9),
  town(
    'curlew',
    'Curlew',
    48.88546,
    -118.59949,
    'Ferry County, Washington',
    'The chart names the access as Deer Creek Summit Campground.',
    0,
    10.7,
  ),
  town(
    'republic',
    'Republic',
    48.64822,
    -118.73782,
    'Ferry County, Washington',
    'The chart lists one town from three road accesses. From Sherman Pass it is 17.5 miles by road, at chart westbound mile 475. From Highway 21 it is 9.5 miles by road, at chart westbound mile 505. From Sweat Creek trailhead it is 8.7 miles by road, at chart westbound mile 529. This pin is the town, so those three accesses are one stop.',
    0,
    8.7,
  ),
  town(
    'omak',
    'Omak',
    48.41099,
    -119.52757,
    'Okanogan County, Washington',
    'The chart names the access as Whistler Canyon trailhead.',
    0,
    38.5,
  ),
  town('oroville', 'Oroville', 48.93906, -119.43564, 'Okanogan County, Washington', 'This is Oroville, Washington, not Oroville, California.', 0, 0),
  town(
    'loomis',
    'Loomis',
    48.82099,
    -119.63342,
    'Okanogan County, Washington',
    'USGS also maps a Loomis in Pacific County, on the coast. This pin is the Okanogan County place the chart names.',
    0,
    2.3,
  ),
  town(
    'mazama',
    'Mazama',
    48.59209,
    -120.404,
    'Okanogan County, Washington',
    'The chart names the access as East Bank trailhead, the same access it lists for Winthrop.',
    0,
    41.6,
  ),
  town(
    'winthrop',
    'Winthrop',
    48.47793,
    -120.18621,
    'Okanogan County, Washington',
    'The chart names the access as East Bank trailhead, the same access it lists for Mazama. The road distance on the chart is longer than the Mazama distance.',
    0,
    54.3,
  ),
  town(
    'glacier-wa',
    'Glacier',
    48.89013,
    -121.94572,
    'Whatcom County, Washington',
    'This is Glacier, Washington, not Glacier National Park. The chart names the access as Hannegan Pass Road. The North Cascades permits page lists the Glacier Public Service Center at 360-599-2714 for eastbound permit pickup.',
    0,
    13.2,
  ),
  town(
    'bellingham',
    'Bellingham',
    48.75956,
    -122.48824,
    'Whatcom County, Washington',
    'The chart lists one town from two accesses. From Hannegan Pass Road it is 48.7 miles by road, at the same chart mile as Glacier, Washington. From Squires Lake trailhead it is 11 miles by road. This pin is the town.',
    0,
    11,
  ),
  town(
    'concrete',
    'Concrete',
    48.53929,
    -121.74627,
    'Skagit County, Washington',
    'The chart names the access as Koma Kulshan Guard Station.',
    0,
    11.5,
  ),
  town(
    'sedro-woolley',
    'Sedro-Woolley',
    48.5039,
    -122.23613,
    'Skagit County, Washington',
    'The chart lists it by alternate routes, not on the primary-route mileage. The association office is in this town, at 209 Ferry Street.',
    22.5,
    11.5,
  ),
  town(
    'hamilton',
    'Hamilton',
    48.52151,
    -121.98933,
    'Skagit County, Washington',
    'The chart names the access as the Les Hilde Trail. This is Hamilton, Washington, not Hamilton, Ohio.',
    1.2,
    3.4,
  ),
  town(
    'lyman',
    'Lyman',
    48.52706,
    -122.06183,
    'Skagit County, Washington',
    'The chart names the access as Pipeline Road.',
    0.1,
    1.7,
  ),
  town('alger', 'Alger', 48.61984, -122.34129, 'Skagit County, Washington', '', 0, 0.7),
  town(
    'bow',
    'Bow',
    48.56178,
    -122.39823,
    'Skagit County, Washington',
    'The chart lists Bow and Edison as one row. Both towns are listed.',
    0,
    0,
  ),
  town(
    'edison',
    'Edison',
    48.56233,
    -122.44379,
    'Skagit County, Washington',
    'The chart lists Bow and Edison as one row. Both towns are listed.',
    0,
    0,
  ),
  town('anacortes', 'Anacortes', 48.51261, -122.61269, 'Skagit County, Washington', '', 0, 0),
  town('oak-harbor', 'Oak Harbor', 48.29316, -122.64324, 'Island County, Washington', '', 0, 3),
  town('coupeville', 'Coupeville', 48.21983, -122.6863, 'Island County, Washington', '', 0, 2.4),
  town(
    'port-townsend',
    'Port Townsend',
    48.11704,
    -122.76046,
    'Jefferson County, Washington',
    'The town page says historic Port Townsend is at mile 1,000. The chart places it on the primary route at westbound mile 1,018.',
    0,
    0,
  ),
  town(
    'port-angeles',
    'Port Angeles',
    48.11815,
    -123.43076,
    'Clallam County, Washington',
    'The chart names the access as the Hurricane Ridge alternate. The Olympic permits page lists the Wilderness Information Center at 3002 Mount Angeles Road, 360-565-3100, for permits and bear canister rental.',
    0,
    19,
  ),
  town(
    'forks',
    'Forks',
    47.95036,
    -124.3855,
    'Clallam County, Washington',
    'The coast planner lists Forks Outfitters for bear canister rental, hardware, and groceries, at 360-374-6161. The interior planner says the Bogachiel trailhead is 11 miles south of Forks.',
    0,
    5.4,
  ),
  town(
    'la-push',
    'La Push',
    47.90869,
    -124.63662,
    'Clallam County, Washington',
    'The coast planner says the primary route needs a boat ride across the river at the Quillayute Marina. Contact the harbor master, or take the alternate on Mora Road and La Push Road. The access trail to Second Beach passes through the Quileute Indian Reservation.',
    0,
    0.1,
  ),
  town(
    'ozette',
    'Ozette',
    48.15479,
    -124.66719,
    'Clallam County, Washington',
    'The chart gives it no primary-route mileage. Ozette Campground is a separate stop.',
    3.2,
    0,
  ),
];

function glac(id, name, lat, lng, area, opens, sites, reservable, storage, extra) {
  const sentences = [
    `${name} is on the association Glacier permit planner, in the ${area} area.`,
    `It opens ${opens}.`,
    `The planner lists ${sites} sites, ${reservable} of which can be reserved.`,
    `Food storage is ${storage}.`,
    'A wilderness permit is required.',
    extra,
    'The pin is the park wilderness campground waypoint.',
  ].filter(Boolean);
  return { id, name, lat, lng, kind: 'camping', note: sentences.join(' ') };
}

const camping = [
  glac('gable', 'Gable Creek Camp', 48.93476, -113.71307, 'Many Glacier', 'June 15', 4, 3, 'a bear hang or a wire'),
  glac('elizabeth', 'Elizabeth Lake Foot Camp', 48.89184, -113.72535, 'Many Glacier', 'June 15', 5, 4, 'a bear hang or a wire'),
  glac('cosley', 'Cosley Lake Camp', 48.92526, -113.75688, 'Many Glacier', 'June 15', 4, 3, 'a bear hang or a wire'),
  glac('glenns-foot', 'Glenns Lake Foot Camp', 48.91468, -113.77883, 'Many Glacier', 'June 15', 4, 3, 'a bear hang or a wire'),
  glac('glenns-head', 'Glenns Lake Head Camp', 48.89101, -113.80814, 'Many Glacier', 'June 15', 3, 2, 'a bear hang or a wire'),
  glac('mokowanis-lake', 'Mokowanis Lake Camp', 48.8779, -113.81247, 'Many Glacier', 'July 1', 2, 1, 'a bear hang or a wire'),
  glac('mokowanis-jct', 'Mokowanis Junction Camp', 48.88982, -113.81806, 'Many Glacier', 'June 15', 5, 4, 'a bear hang or a wire'),
  glac(
    'stoney',
    'Stoney Indian Lake Camp',
    48.8874,
    -113.86901,
    'Goat Haunt',
    'August 1',
    3,
    2,
    'a bear hang or a wire',
    'The planner says snow hazards may be present early in the season.',
  ),
  glac('kootenai', 'Kootenai Lake Camp', 48.92632, -113.90204, 'Goat Haunt', 'June 15', 4, 3, 'a bear hang or a wire'),
  glac(
    'goat-haunt',
    'Goat Haunt Shelters',
    48.95936,
    -113.88819,
    'Goat Haunt',
    'June 15',
    7,
    6,
    'a bear hang or a wire',
    'The park describes these as three-sided structures near the boat dock at the head of Waterton Lake.',
  ),
  glac(
    'waterton',
    'Waterton River Camp',
    48.95646,
    -113.89765,
    'Goat Haunt',
    'June 15',
    5,
    4,
    'a bear hang or a wire',
    'The planner says the northern terminus of the CDT is 3.6 miles north.',
  ),
  glac('janet', 'Lake Janet Camp', 48.94272, -113.95174, 'Goat Haunt', 'June 15', 2, 1, 'a bear hang or a wire'),
  glac(
    'francis',
    'Lake Francis Camp',
    48.94085,
    -114.00478,
    'Goat Haunt',
    'June 15',
    2,
    1,
    'a bear hang or a wire',
    'The planner spells it Francis. The park waypoint is labeled Lake Frances.',
  ),
  glac('hawksbill', 'Hawksbill Camp', 48.94597, -114.01094, 'Goat Haunt', 'June 15', 2, 2, 'a bear hang or a wire'),
  glac(
    'glac-hole',
    'Hole-in-the-Wall Camp',
    48.96522,
    -114.06812,
    'Goat Haunt',
    'August 1',
    4,
    3,
    'a bear hang or a wire',
    'The planner says snow hazards may be present early in the season. This is the Glacier site, not the Olympic coast site of the same name.',
  ),
  glac('brown', 'Brown Pass Camp', 48.95285, -114.0419, 'North Fork', 'July 15', 3, 2, 'a bear hang or a wire'),
  glac('bowman-head', 'Bowman Lake Head Camp', 48.90433, -114.12069, 'North Fork', 'June 15', 6, 5, 'a bear hang or a wire'),
  {
    id: 'bowman-cg',
    name: 'Bowman Lake Campground',
    lat: 48.82905,
    lng: -114.20313,
    kind: 'camping',
    note: 'On the association Glacier permit planner, in the North Fork. It opens May 28. The planner lists a 46-site campground, first come, first served, with a bear box, and 0 sites reservable in advance. This is not a wilderness permit site on that chart. The permits page says it is on the primary route, 7 miles north of Polebridge. The pin is the Recreation.gov facility point for Glacier National Park.',
  },
  {
    id: 'hannegan-th',
    name: 'Hannegan Trailhead Camp',
    lat: 48.91019,
    lng: -121.59199,
    kind: 'camping',
    note: 'On the association North Cascades permit planner, on the Mount Baker-Snoqualmie National Forest. The planner says food storage is a bear hang, and that the trailhead is 19 miles east of Glacier, Washington. The pass camp 4 miles farther along that planner is not pinned. Bear Skull Cabin is not pinned. The pin is the Forest Service trailhead.',
  },
];

function olym(id, name, lat, lng, sheet, storage, extra) {
  const where =
    sheet === 'coast'
      ? 'Olympic coast permit planner'
      : 'Olympic interior permit planner';
  const sentences = [
    `${name} is on the association ${where}.`,
    storage,
    extra,
    'The pin is the park camp area.',
  ].filter(Boolean);
  return { id, name, lat, lng, kind: 'camping', note: sentences.join(' ') };
}

const interior = 'A wilderness permit is required. The 2023 planner is the source for the storage note. The park page updated November 24, 2026 requires a bear canister for food, garbage, scented items, and beverages other than water.';
const quota =
  'The planner marks this as a limited quota site in the Sol Duc and Seven Lakes area. The park page updated November 24, 2026 says the Sol Duc quota is not part of the PNT zone permit. A specific site has to be booked. The same page says a hiker without that permit should be ready to hike 19 miles and 4,900 feet of gain through the area before staying in the Bogachiel zone.';
const canister = 'The planner says food storage is a bear canister only.';
const hang = 'The planner says food storage is a bear hang.';
const wire = 'The planner says food storage is a wire.';

camping.push(
  olym('home-lake', 'Home Lake Camp', 47.77112, -123.1637, 'interior', canister, interior),
  olym('sunnybrook', 'Sunnybrook Meadows Camp', 47.77014, -123.19268, 'interior', canister, interior),
  olym(
    'dose-forks',
    'Dose Forks Camp',
    47.74261,
    -123.19387,
    'interior',
    hang,
    `${interior} The planner says this is the access to the Dosewallips trailhead.`,
  ),
  olym('deception', 'Deception Creek Camp', 47.7974, -123.26504, 'interior', hang, interior),
  olym('bear', 'Bear Camp', 47.80915, -123.31396, 'interior', hang, interior),
  olym(
    'dose-meadows',
    'Dose Meadows Camp',
    47.7971,
    -123.34467,
    'interior',
    hang,
    `${interior} The planner says this is the access to the Grand Pass connection, stage 44C.`,
  ),
  olym(
    'hayes',
    'Hayes River Camp',
    47.80938,
    -123.45398,
    'interior',
    wire,
    `${interior} The planner lists a ranger station.`,
  ),
  olym('elkhorn', 'Elkhorn Camp', 47.87196, -123.46978, 'interior', wire, interior),
  olym('canyon', 'Canyon Camp', 47.88624, -123.47996, 'interior', 'The planner says food storage is a bear canister or a hang.', interior),
  olym('marys', "Mary's Falls Camp", 47.90231, -123.49033, 'interior', wire, interior),
  olym('lillian', 'Lillian River Camp', 47.93849, -123.51478, 'interior', wire, `${interior} The park camp area is labeled Lillian Camp.`),
  olym('humes', 'Humes Ranch Camp', 47.94859, -123.54628, 'interior', wire, interior),
  olym(
    'boulder-creek',
    'Boulder Creek Camp',
    47.97808,
    -123.68881,
    'interior',
    wire,
    `${interior} The planner says Olympic Hot Springs.`,
  ),
  olym(
    'appleton',
    'Appleton Pass Camp',
    47.93864,
    -123.71935,
    'interior',
    wire,
    `${interior} The planner says it is 23 miles to Hyak Shelter. The park page says hikers who cannot get a Sol Duc quota permit should stay here the night before that crossing.`,
  ),
  olym('appleton-jct', 'Appleton Junction Camp', 47.93221, -123.75187, 'interior', canister, `${quota} The planner says this is the access to the Sol Duc trailhead.`),
  olym('rocky', 'Rocky Creek Camp', 47.93188, -123.74826, 'interior', canister, quota),
  olym('sol-duc-crossing', 'Sol Duc Crossing', 47.93032, -123.73841, 'interior', canister, quota),
  olym('sol-duc-park', 'Sol Duc Park Camp', 47.91949, -123.72876, 'interior', canister, `${quota} The planner writes the name as Sol Duc Park Camp/s.`),
  olym('heart', 'Heart Lake Camp', 47.91085, -123.73312, 'interior', canister, quota),
  olym('hoh-lake', 'Hoh Lake Camp', 47.89754, -123.78892, 'interior', wire, quota),
  olym('lunch', 'Lunch Lake Camp', 47.9167, -123.78414, 'interior', canister, quota),
  olym('deer', 'Deer Lake Camp', 47.92652, -123.82212, 'interior', canister, `${quota} The planner says this is the access to the Sol Duc trailhead.`),
  olym(
    'hyak',
    'Hyak Shelter',
    47.92402,
    -123.9718,
    'interior',
    'The planner says food storage is a bear canister or a hang.',
    `${interior} The planner says it is 23 miles to Appleton Pass Camp.`,
  ),
  olym(
    'flapjack',
    'Flapjack Camp',
    47.88412,
    -124.08971,
    'interior',
    'The planner says food storage is a bear canister or a hang.',
    `${interior} The pin is the Bogachiel Flapjack camp area, not Flapjack Lakes.`,
  ),
  olym(
    'bogachiel',
    'Bogachiel Camp',
    47.88263,
    -124.16763,
    'interior',
    'The planner says food storage is a bear canister or a hang.',
    interior,
  ),
);

const coastZone =
  'The park page updated November 24, 2026 says a North Coast zone permit covers sites from Sand Point to Hole-in-the-Wall. Sites north of Sand Point, including Wedding Rocks and Cape Alava, have to be booked separately.';

camping.push(
  olym(
    'mosquito',
    'Mosquito Creek Camp',
    47.79801,
    -124.48111,
    'coast',
    canister,
    'A wilderness permit is required. The planner says there is a 2-foot tidal restriction between this camp and Oil City.',
  ),
  olym('toleak', 'Toleak Point Camp', 47.8346, -124.54036, 'coast', canister, 'A wilderness permit is required.'),
  olym('strawberry', 'Strawberry Point Camp', 47.84622, -124.55014, 'coast', canister, 'A wilderness permit is required.'),
  olym('scott', 'Scott Creek Camp', 47.86013, -124.55778, 'coast', canister, 'A wilderness permit is required.'),
  olym(
    'second-beach',
    'Second Beach Camp',
    47.89009,
    -124.62621,
    'coast',
    canister,
    'A wilderness permit is required. The planner says the access trail passes through the Quileute Indian Reservation.',
  ),
  olym(
    'olym-hole',
    'Hole-in-the-Wall Camp',
    47.94496,
    -124.65283,
    'coast',
    canister,
    `A wilderness permit is required. The planner says this is the access to the Rialto Beach trailhead. ${coastZone} This is the Olympic coast site, not the Glacier site of the same name.`,
  ),
  olym('chilean', 'Chilean Memorial Camp', 47.96386, -124.66397, 'coast', canister, 'A wilderness permit is required.'),
  olym('cedar', 'Cedar Creek Camp', 48.0195, -124.68026, 'coast', canister, 'A wilderness permit is required.'),
  olym('norwegian', 'Norwegian Memorial Camp', 48.03364, -124.68129, 'coast', canister, 'A wilderness permit is required.'),
  olym(
    'yellow-banks',
    'Yellow Banks Camp',
    48.0947,
    -124.68658,
    'coast',
    canister,
    `The planner marks permits as limited and says 100 percent of them may be reserved online in advance. ${coastZone}`,
  ),
  olym(
    'south-sand',
    'South Sand Point Camp',
    48.11915,
    -124.69682,
    'coast',
    canister,
    `The planner marks permits as limited and says 100 percent of them may be reserved online in advance. ${coastZone}`,
  ),
  olym(
    'sand-point',
    'Sand Point Camp',
    48.12578,
    -124.70938,
    'coast',
    canister,
    `The planner marks permits as limited and says this is the access to the Sand Point trailhead and Ozette. ${coastZone}`,
  ),
  olym(
    'wedding',
    'Wedding Rocks Camp',
    48.14519,
    -124.71692,
    'coast',
    canister,
    `The planner spells it Wedding Rock, marks permits as limited, and says 100 percent of them may be reserved online in advance. The park camp area is labeled Wedding Rocks. ${coastZone}`,
  ),
  olym(
    'cape-alava-camp',
    'Cape Alava Camp',
    48.16353,
    -124.73279,
    'coast',
    canister,
    `The planner marks permits as limited and lists this at the western terminus, with access from the Sand Point trailhead. ${coastZone}`,
  ),
  {
    id: 'ozette-cg',
    name: 'Ozette Campground',
    lat: 48.15324,
    lng: -124.66769,
    kind: 'camping',
    note: 'On the association Olympic coast permit planner. It lists 15 sites, first come, first served, and puts the campground 2 miles off the route. This is not a wilderness permit site on that chart. The pin is the Recreation.gov facility point for Olympic National Park.',
  },
  {
    id: 'lost-resort',
    name: 'Lost Resort',
    lat: 48.15068,
    lng: -124.65813,
    kind: 'camping',
    note: 'The coast planner calls this Lost Lake Resort. It lists 30 sites, says reservations are not required, and prints 800-950-2899. The resort page calls it the Lost Resort, at 20860 Hoko-Ozette Road, Clallam Bay, Washington 98326. Campsites do not take reservations. That phone number is for cabin reservations. The planner puts it 0.5 miles off the route. The pin is the Census geocode of the address on the resort page.',
  },
);

const data = {
  source:
    'Pacific Northwest Trail Association resupply chart V5.0, still published on the trail towns page, and the association Glacier, North Cascades, and Olympic permit planners. Camp pins are National Park Service wilderness campground waypoints, Recreation.gov facility points, one Forest Service trailhead, and one Census address geocode. Town pins are USGS GNIS populated places. Not FarOut, and not the PNT Digest.',
  resupply: resupply.map(finish).sort((a, b) => a.mile - b.mile || a.name.localeCompare(b.name)),
  camping: camping.map(finish).sort((a, b) => a.mile - b.mile || a.name.localeCompare(b.name)),
  water: [],
};

writeFileSync('content/data/pnt-field-stops.json', JSON.stringify(data, null, 2) + '\n');

console.log('resupply', data.resupply.length, 'camping', data.camping.length);
for (const stop of [...data.resupply, ...data.camping]) {
  console.log(String(stop.mile).padStart(4), stop.kind[0], stop.name);
}

const termini = [
  { name: 'Belly River TH', lat: 48.99593, lng: -113.65991 },
  { name: 'Cape Alava cape', lat: 48.1659, lng: -124.73248 },
];
for (const point of termini) {
  const snapped = mileAlongPnt(point);
  console.log('TERMINUS', point.name, snapped.mile, snapped.offCorridorMi);
}
