import { readFileSync, writeFileSync } from 'node:fs';

const geo = JSON.parse(readFileSync('tmp-at-shelters.json', 'utf8'));

function slug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function mentionsWater(notes) {
  return /\b(water|spring|stream|creek|well|pump|faucet|cistern|lake)\b/i.test(notes);
}

function noWater(notes) {
  return /\bno water\b/i.test(notes);
}

const camping = [];
const water = [];

for (const feature of geo.features) {
  const name = feature.properties.NAME?.trim();
  if (!name) continue;
  const [lng, lat] = feature.geometry.coordinates;
  const type = feature.properties.TYPE || 'Shelter';
  const cap = feature.properties.CAPACITY;
  const state = feature.properties.STATE;
  const notes = (feature.properties.NOTES || '').trim();
  const id = slug(name);
  const kind = /hostel/i.test(type) ? 'resupply' : 'camping';
  const noteParts = [
    `Official A.T. ${type.toLowerCase()} from the NPS/ATC public GIS layer (${state}).`,
  ];
  if (cap > 0) noteParts.push(`Listed capacity ${cap}.`);
  if (/hostel/i.test(type)) {
    noteParts.push('Off-trail lodging. Not a backcountry water source.');
  } else {
    noteParts.push('ATC: first-come, first-served except in Great Smoky Mountains National Park. Most shelters have a spring or creek nearby; treat all water.');
  }
  camping.push({
    id,
    name,
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    kind,
    note: noteParts.join(' '),
  });
  if (kind === 'camping' && !noWater(notes)) {
    const waterName = mentionsWater(notes) ? `${name} water` : `${name} spring`;
    water.push({
      id: `${id}-water`,
      name: waterName,
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      kind: 'water',
      note: mentionsWater(notes)
        ? 'ATC/NPS shelter record notes water at or near this site. Treat. Seasonal sources can dry in late summer.'
        : 'ATC: most, but not all, A.T. shelters are near a creek or spring. Treat. Confirm current flow.',
    });
  }
}

writeFileSync(
  'content/data/at-nps-shelters.json',
  JSON.stringify({ camping, water, source: 'NPS PASDA Appalachian National Scenic Trail Shelter Locations' }, null, 2),
);
console.log(`camping ${camping.length}, water ${water.length}`);
