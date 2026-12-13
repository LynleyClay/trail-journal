/**
 * Download public Arizona Trail Association layers from the official
 * interactive map (Aaron Seifert, ATA GIS).
 *
 * Feature service:
 * https://services3.arcgis.com/IKBBLZOXy58PXgpl/arcgis/rest/services/Arizona_National_Scenic_Trail_Feature_Layers_view/FeatureServer
 *
 * Layer 0 is water. Layer 1 is waypoints, including campgrounds.
 * The FarOut water report is not used.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE =
  'https://services3.arcgis.com/IKBBLZOXy58PXgpl/arcgis/rest/services/Arizona_National_Scenic_Trail_Feature_Layers_view/FeatureServer';

const layers = {
  water: 0,
  points: 1,
};

const outDir = 'scripts/azt-sources';
mkdirSync(outDir, { recursive: true });

async function fetchLayer(id) {
  const features = [];
  let offset = 0;
  for (;;) {
    const url =
      `${BASE}/${id}/query?where=1%3D1&outFields=*&outSR=4326&f=json` +
      `&returnGeometry=true&resultOffset=${offset}&resultRecordCount=1000`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`layer ${id} ${res.status}`);
    const json = await res.json();
    if (json.error) throw new Error(`layer ${id} ${JSON.stringify(json.error)}`);
    const batch = json.features || [];
    features.push(...batch);
    if (!json.exceededTransferLimit && batch.length < 1000) break;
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

for (const [key, id] of Object.entries(layers)) {
  const rows = (await fetchLayer(id)).map(slim);
  writeFileSync(`${outDir}/${key}.json`, JSON.stringify(rows));
  console.log(`${key}: ${rows.length}`);
}
