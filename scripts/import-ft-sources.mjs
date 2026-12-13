/**
 * Download the public Florida National Scenic Trail layers used by
 * scripts/build-ft-field-stops.mjs.
 *
 * The Forest Service web map (florida-trail.maps.arcgis.com item
 * 1fdda9c6e059474fb72c721d96940efe) publishes gateway communities and
 * campsites. It does not publish a drinking-water layer.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const layers = {
  gateways: 'FT_Gateway_Communities',
  campsites: 'FT_Campsites',
};

const outDir = 'scripts/ft-sources';
mkdirSync(outDir, { recursive: true });

async function fetchLayer(name) {
  const features = [];
  let offset = 0;
  for (;;) {
    const url =
      `https://services9.arcgis.com/soy9dtLUh5hYXg8U/arcgis/rest/services/${encodeURIComponent(name)}/FeatureServer/0/query` +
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
