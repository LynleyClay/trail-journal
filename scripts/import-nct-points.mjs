/**
 * Download the public NCTA point layer (camping, shelter, water).
 * Source: North Country Trail Association FeatureServer nct_public / Point Data - Public.
 * https://services2.arcgis.com/UfGVyqUm4GHa2zrj/ArcGIS/rest/services/nct_public/FeatureServer/1
 */
import { writeFileSync } from 'node:fs';

const BASE =
  'https://services2.arcgis.com/UfGVyqUm4GHa2zrj/ArcGIS/rest/services/nct_public/FeatureServer/1/query';
const FIELDS =
  'waypointName,waypointID,wptType,lat,lon,state,descriptionText,owner,source,iconSet,public_map,chapter';
const TYPES = ['Shelter', 'Water', 'Camping', 'Developed Water Source'];

async function pull(where) {
  const params = new URLSearchParams({
    where,
    outFields: FIELDS,
    returnGeometry: 'false',
    f: 'json',
    resultRecordCount: '2000',
  });
  const res = await fetch(`${BASE}?${params}`);
  if (!res.ok) throw new Error(`${res.status} ${where}`);
  const json = await res.json();
  if (json.error) throw new Error(JSON.stringify(json.error));
  if (json.exceededTransferLimit) {
    throw new Error(`page limit hit for ${where}; got ${json.features.length}`);
  }
  return json.features.map((f) => f.attributes);
}

const all = {};
for (const type of TYPES) {
  const where = `wptType='${type}'`;
  all[type] = await pull(where);
  console.log(type, all[type].length);
}

writeFileSync(new URL('./nct-points-raw.json', import.meta.url), JSON.stringify(all));
console.log('wrote scripts/nct-points-raw.json');
