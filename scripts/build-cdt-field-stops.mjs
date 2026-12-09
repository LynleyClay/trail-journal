/**
 * Build content/data/cdt-field-stops.json.
 *
 * Resupply: towns on the CDTC page "Best Practices for Resupplying on the CDT"
 * (chart updated February 14, 2024). Coordinates come from the CDTC gateway
 * community layer when that point is the town, otherwise from USGS GNIS.
 * Water: the CDTC water cache layer. Not a spring inventory.
 * Camping: CDTC national park campsite layers within 1.5 miles of the CDTC centerline.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { withMiles } from './add-cdt-stop-miles.mjs';

const CHART = 'On the CDTC resupply chart (February 2024).';
const GATEWAY = 'CDTC gateway community.';

function round5(n) {
  return Number(n.toFixed(5));
}

function slug(name) {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const gateway = JSON.parse(readFileSync(new URL('./cdt-gateway-communities.geojson', import.meta.url), 'utf8'));
const gnis = JSON.parse(readFileSync(new URL('./cdt-gnis-towns.json', import.meta.url), 'utf8'));
const caches = JSON.parse(readFileSync(new URL('./cdt-water-caches.geojson', import.meta.url), 'utf8'));
const campFile = JSON.parse(readFileSync(new URL('./cdt-nps-camps.json', import.meta.url), 'utf8'));

function fromGateway(name) {
  const feature = gateway.features.find((f) => f.properties.NAME === name);
  if (!feature) throw new Error(`missing gateway town ${name}`);
  const [lng, lat] = feature.geometry.coordinates;
  return { lat: round5(lat), lng: round5(lng) };
}

function fromGnis(name) {
  const place = gnis.places.find((p) => p.name === name);
  if (!place) throw new Error(`missing GNIS place ${name}`);
  return { lat: place.lat, lng: place.lng };
}

const resupplyInput = [
  { id: 'lordsburg', name: 'Lordsburg', ...fromGnis('Lordsburg'), note: `${CHART} ${GATEWAY} Hidalgo County is the gateway. The trail passes through Lordsburg.` },
  { id: 'silver-city', name: 'Silver City', ...fromGateway('Silver City'), note: `${CHART} ${GATEWAY} Full services before the Gila.` },
  { id: 'doc-campbells', name: "Doc Campbell's Post", ...fromGnis('Gila Hot Springs'), note: `${CHART} Store at Gila Hot Springs on the Gila River alternate, not the official CDT. Call before you ship a box.` },
  { id: 'pie-town', name: 'Pie Town', ...fromGnis('Pie Town'), note: `${CHART} Small town. Services are limited. Not a designated gateway community.` },
  { id: 'grants', name: 'Grants', ...fromGateway('Grants'), note: `${CHART} ${GATEWAY}` },
  { id: 'cuba', name: 'Cuba', ...fromGateway('Cuba'), note: `${CHART} ${GATEWAY}` },
  { id: 'chama', name: 'Chama', ...fromGateway('Chama'), note: `${CHART} ${GATEWAY} Side trip from Cumbres Pass.` },
  { id: 'pagosa-springs', name: 'Pagosa Springs', ...fromGateway('Pagosa Springs'), note: `${CHART} ${GATEWAY} CDTC lists Pagosa Springs and South Fork together, via Wolf Creek Pass.` },
  { id: 'south-fork', name: 'South Fork', ...fromGateway('South Fork'), note: `${CHART} ${GATEWAY} CDTC lists this with Pagosa Springs, via Wolf Creek Pass.` },
  { id: 'lake-city', name: 'Lake City', ...fromGateway('Lake City'), note: `${CHART} ${GATEWAY} Side trip from Spring Creek Pass.` },
  { id: 'salida', name: 'Salida', ...fromGateway('Salida'), note: `${CHART} ${GATEWAY} Side trip from Monarch Pass.` },
  { id: 'twin-lakes', name: 'Twin Lakes', ...fromGateway('Twin Lakes'), note: `${CHART} ${GATEWAY} CDTC lists Twin Lakes with Leadville.` },
  { id: 'leadville', name: 'Leadville', ...fromGateway('Leadville'), note: `${CHART} ${GATEWAY} CDTC lists Leadville with Twin Lakes.` },
  { id: 'breckenridge', name: 'Breckenridge', ...fromGnis('Breckenridge'), note: `${CHART} CDTC lists Breckenridge and Frisco together.` },
  { id: 'frisco', name: 'Frisco', ...fromGnis('Frisco'), note: `${CHART} CDTC lists Frisco and Breckenridge together. The trail meets the I-70 corridor here.` },
  { id: 'winter-park', name: 'Winter Park', ...fromGateway('Winter Park'), note: `${CHART} ${GATEWAY} CDTC lists Winter Park and Fraser together.` },
  { id: 'fraser', name: 'Fraser', ...fromGateway('Fraser'), note: `${CHART} ${GATEWAY} CDTC lists Fraser with Winter Park.` },
  { id: 'grand-lake', name: 'Grand Lake', ...fromGateway('Grand Lake'), note: `${CHART} ${GATEWAY} The CDT passes through town. Rocky Mountain National Park is next, and a park permit is required there.` },
  { id: 'steamboat-springs', name: 'Steamboat Springs', ...fromGateway('Steamboat Springs'), note: `${CHART} ${GATEWAY} Side trip from Rabbit Ears Pass.` },
  { id: 'encampment', name: 'Encampment', ...fromGateway('Encampment'), note: `${CHART} ${GATEWAY} CDTC lists Encampment and Riverside together, via Battle Pass.` },
  { id: 'riverside', name: 'Riverside', ...fromGateway('Riverside'), note: `${CHART} ${GATEWAY} CDTC lists Riverside with Encampment, via Battle Pass.` },
  { id: 'rawlins', name: 'Rawlins', ...fromGateway('Rawlins'), note: `${CHART} ${GATEWAY} South edge of the Great Divide Basin. CDTC says water there is sparse and alkaline.` },
  { id: 'south-pass-city', name: 'South Pass City', ...fromGnis('South Pass City'), note: `${CHART} Historic site near the trail. USGS place location. CDTC lists it with Lander. The gateway map point for this town is only approximate, so it is not used.` },
  { id: 'lander', name: 'Lander', ...fromGateway('Lander'), note: `${CHART} ${GATEWAY} CDTC lists Lander with South Pass City. Full services. The town is a side trip from the trail.` },
  { id: 'pinedale', name: 'Pinedale', ...fromGateway('Pinedale'), note: `${CHART} ${GATEWAY} Wind River Range resupply. Side trip from the trail.` },
  { id: 'dubois', name: 'Dubois', ...fromGnis('Dubois'), note: `${CHART} On the old CDT alternate via Togwotee Pass, not the official line.` },
  { id: 'old-faithful', name: 'Old Faithful Village', lat: 44.46056, lng: -110.82806, note: `${CHART} Developed village in Yellowstone. A park permit is still required once you leave the developed area.` },
  { id: 'island-park', name: 'Island Park', ...fromGnis('Island Park'), note: `${CHART} On the Mack's Inn alternate, not the official CDT. CDTC lists Island Park and Mack's Inn together.` },
  { id: 'lima', name: 'Lima', ...fromGateway('Lima'), note: `${CHART} ${GATEWAY} CDTC places the town about 15 miles from Monida Pass.` },
  { id: 'leadore', name: 'Leadore', ...fromGnis('Leadore'), note: `${CHART} Lemhi County is the gateway. This pin is the USGS place for Leadore, via Bannock Pass. The county point on the gateway map is not the town.` },
  { id: 'darby', name: 'Darby', ...fromGnis('Darby'), note: `${CHART} Side trip from Chief Joseph Pass.` },
  { id: 'anaconda', name: 'Anaconda', ...fromGateway('Anaconda'), note: `${CHART} ${GATEWAY} CDTC lists Anaconda on the cutoff, not on the official line.` },
  { id: 'butte', name: 'Butte', ...fromGateway('Butte'), note: `${CHART} ${GATEWAY} CDTC lists Butte and Helena as a choice for the same stretch, not as two stops in a row.` },
  { id: 'helena', name: 'Helena', ...fromGateway('Helena'), note: `${CHART} ${GATEWAY} CDTC lists Helena and Butte as a choice for the same stretch, not as two stops in a row.` },
  { id: 'lincoln', name: 'Lincoln', ...fromGateway('Lincoln'), note: `${CHART} ${GATEWAY}` },
  { id: 'augusta', name: 'Augusta', ...fromGnis('Augusta'), note: `${CHART} Small town east of the Bob Marshall. Not a designated gateway community.` },
  { id: 'east-glacier', name: 'East Glacier Village', ...fromGnis('East Glacier Park'), note: `${CHART} Last town on the chart before Glacier National Park. A park permit is required inside the park.` },
];

function placePhrase(offMi) {
  if (offMi < 0.05) return 'The mapped point is on the CDTC centerline.';
  return `The mapped point is about ${(Math.round(offMi * 10) / 10).toFixed(1)} mi from the CDTC centerline.`;
}

function campNote(camp) {
  const parts = [
    `NPS ${camp.park} site on the CDTC map. ${placePhrase(camp.offMi)}`,
    'A park backcountry permit is required.',
  ];
  if (camp.type === 'S' || /Stock/.test(camp.name)) parts.push('This record is a group and stock site.');
  else if (camp.type === 'G' || /\(Group\)/.test(camp.name)) parts.push('This record is a group site.');
  parts.push('Most nights outside these parks are dispersed camping and are not listed.');
  return parts.join(' ');
}

function near(a, b) {
  return Math.hypot(a.lat - b.lat, a.lng - b.lng) * 69 < 0.05;
}

const campingInput = [];
for (const camp of campFile.camps) {
  if (campingInput.some((kept) => near(kept, camp))) continue;
  campingInput.push({
    id: slug(`${camp.park}-${camp.name}`),
    name: camp.name,
    lat: camp.lat,
    lng: camp.lng,
    kind: 'camping',
    note: campNote(camp),
  });
}

function cacheNote(props) {
  if (props.State === 'Wyoming') {
    return 'CDTC water cache box in the Great Divide Basin. CDTC says basin water is sparse and alkaline. A cache can be empty. This is not a spring.';
  }
  return 'CDTC water cache box between the southern terminus and Lordsburg. A cache can be empty. Label your containers and pack them out. Do not take water left for someone else. This is not a spring.';
}

const waterInput = caches.features.map((feature) => {
  const [lng, lat] = feature.geometry.coordinates;
  return {
    id: slug(feature.properties.Name),
    name: feature.properties.Name,
    lat: round5(lat),
    lng: round5(lng),
    kind: 'water',
    note: cacheNote(feature.properties),
  };
});

const resupply = withMiles(
  resupplyInput.map((stop) => ({ ...stop, kind: 'resupply' })),
).map(({ offCorridorMi, ...stop }) => stop);
const camping = withMiles(campingInput).map(({ offCorridorMi, ...stop }) => stop);
const water = withMiles(waterInput).map(({ offCorridorMi, ...stop }) => stop);

const data = {
  source:
    'CDTC resupply chart (February 14, 2024), CDTC Gateway Communities layer, CDTC water cache layer, and CDTC NPS campsite layers for Glacier, Yellowstone, and Rocky Mountain. Town points without a gateway location use USGS GNIS. Not Yogi, and not FarOut.',
  mileNote:
    "Miles are northbound estimates snapped to this app's CDT corridor (3,100 mi), not CDTC centerline miles.",
  coverage:
    'Resupply is the public CDTC chart, including alternates the chart names. Camping is designated park sites on that CDTC map within 1.5 miles of the centerline. Most of the CDT is dispersed camping and is not listed. Water is the seven CDTC cache boxes. CDTC does not publish a spring layer. Basin water is sparse and alkaline.',
  resupply,
  camping,
  water,
};

writeFileSync(
  new URL('../content/data/cdt-field-stops.json', import.meta.url),
  JSON.stringify(data, null, 2) + '\n',
);

console.log(`resupply ${resupply.length} miles ${resupply[0].mile}-${resupply.at(-1).mile}`);
console.log(`camping ${camping.length} miles ${camping[0].mile}-${camping.at(-1).mile}`);
console.log(`water ${water.length} miles ${water[0].mile}-${water.at(-1).mile}`);
console.log('\nResupply:');
for (const stop of resupply) console.log(`  ${stop.mile}\t${stop.name}`);
console.log('\nWater:');
for (const stop of water) console.log(`  ${stop.mile}\t${stop.name}`);
