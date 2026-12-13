/**
 * USGS GNIS populated places for Arizona Trail gateway communities.
 * County is the community on the Association list.
 */
import { writeFileSync } from 'node:fs';

const towns = [
  ['sierra-vista', 'Sierra Vista', 'AZ', 'Cochise'],
  ['patagonia', 'Patagonia', 'AZ', 'Santa Cruz'],
  ['sonoita', 'Sonoita', 'AZ', 'Santa Cruz'],
  ['vail', 'Vail', 'AZ', 'Pima'],
  ['tucson', 'Tucson', 'AZ', 'Pima'],
  ['summerhaven', 'Summerhaven', 'AZ', 'Pima'],
  ['oracle', 'Oracle', 'AZ', 'Pinal'],
  ['kearny', 'Kearny', 'AZ', 'Pinal'],
  ['superior', 'Superior', 'AZ', 'Pinal'],
  ['roosevelt', 'Roosevelt', 'AZ', 'Gila'],
  ['payson', 'Payson', 'AZ', 'Gila'],
  ['pine', 'Pine', 'AZ', 'Gila'],
  ['mormon-lake', 'Mormon Lake', 'AZ', 'Coconino'],
  ['flagstaff', 'Flagstaff', 'AZ', 'Coconino'],
  ['tusayan', 'Tusayan', 'AZ', 'Coconino'],
  ['grand-canyon-village', 'Grand Canyon Village', 'AZ', 'Coconino'],
  ['north-rim', 'North Rim', 'AZ', 'Coconino'],
  ['jacob-lake', 'Jacob Lake', 'AZ', 'Coconino'],
  ['kanab', 'Kanab', 'UT', 'Kane'],
  ['strawberry', 'Strawberry', 'AZ', 'Gila'],
  ['tonto-basin', 'Tonto Basin', 'AZ', 'Gila'],
  ['fredonia', 'Fredonia', 'AZ', 'Coconino'],
  ['grand-canyon', 'Grand Canyon', 'AZ', 'Coconino'],
];

async function query(name, state) {
  const where = `gaz_name='${name.replace(/'/g, "''")}' AND state_alpha='${state}'`;
  const url =
    'https://carto.nationalmap.gov/arcgis/rest/services/geonames/MapServer/3/query?where=' +
    encodeURIComponent(where) +
    '&outFields=gaz_id,gaz_name,state_alpha,county_name&returnGeometry=true&outSR=4326&f=json&resultRecordCount=20';
  const json = await fetch(url).then((r) => r.json());
  if (json.error) throw new Error(`${name}: ${JSON.stringify(json.error)}`);
  return (json.features || []).map((f) => ({
    gazId: f.attributes.gaz_id,
    gazName: f.attributes.gaz_name,
    state: f.attributes.state_alpha,
    county: f.attributes.county_name,
    lat: f.geometry.points[0][1],
    lng: f.geometry.points[0][0],
  }));
}

const places = [];
for (const [id, name, state, county] of towns) {
  const hits = await query(name, state);
  const match = hits.find((hit) => hit.county === county) || null;
  if (!match) {
    console.log('MISS', id, hits.map((h) => `${h.gazName} ${h.county}`).join('; ') || 'none');
    continue;
  }
  places.push({ id, ...match });
  console.log(id, match.lat.toFixed(5), match.lng.toFixed(5), match.county);
}

writeFileSync(new URL('./azt-gnis-towns.json', import.meta.url), JSON.stringify(places, null, 2) + '\n');
