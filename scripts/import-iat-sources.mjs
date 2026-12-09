/**
 * Download the Ice Age Trail Alliance public hiker-map layers used by
 * scripts/build-iat-field-stops.mjs.
 *
 * IAT_Possible_Water is the same table as IAT_Potable_Water. The hiker map
 * filters that table: potable is potability 1, and possible water is
 * potability 2 or 9. The build applies that filter.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const layers = {
  communities: 'Ice_Age_Trail_Communities_View',
  'car-camping': 'IAT_Car_Camping',
  'backpack-campsite': 'IAT_Backpack_Campsite',
  'shelter-cabin': 'IAT_-_Camping_view',
  dca: 'IAT_Dispersed_Camping_Areas_(DCAs)',
  'potable-water': 'IAT_Potable_Water',
  'primitive-camping': 'IAT_PrimitiveCamping',
  'visitor-center': 'IceAgeVisitorCenter_HQ',
};

const outDir = 'scripts/iat-sources';
mkdirSync(outDir, { recursive: true });

async function fetchLayer(name) {
  const features = [];
  let offset = 0;
  for (;;) {
    const url =
      `https://services.arcgis.com/EeCmkqXss9GYEKIZ/arcgis/rest/services/${encodeURIComponent(name)}/FeatureServer/0/query` +
      `?where=1%3D1&outFields=*&outSR=4326&f=json&returnGeometry=true&resultOffset=${offset}&resultRecordCount=2000`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${name} ${res.status}`);
    const json = await res.json();
    if (json.error) throw new Error(`${name} ${JSON.stringify(json.error)}`);
    const batch = json.features || [];
    features.push(...batch);
    if (!json.exceededTransferLimit && batch.length < 2000) break;
    offset += batch.length;
    if (batch.length === 0) break;
  }
  return features;
}

function slim(feature) {
  const geometry = feature.geometry || {};
  return {
    ...feature.attributes,
    lat: geometry.y ?? null,
    lng: geometry.x ?? null,
  };
}

for (const [key, name] of Object.entries(layers)) {
  const rows = (await fetchLayer(name)).map(slim);
  writeFileSync(`${outDir}/${key}.json`, JSON.stringify(rows, null, 2) + '\n');
  console.log(`${key}: ${rows.length}`);
}
