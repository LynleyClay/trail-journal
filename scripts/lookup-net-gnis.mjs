/**
 * USGS GNIS populated places for towns named on the New England Trail section pages.
 * County is the one the section sits in when the name is shared.
 */
import { writeFileSync } from 'node:fs';

const towns = [
  ['guilford', 'Guilford', 'CT', 'New Haven'],
  ['madison', 'Madison', 'CT', 'New Haven'],
  ['north-branford', 'North Branford', 'CT', 'New Haven'],
  ['durham', 'Durham', 'CT', 'Middlesex'],
  ['haddam', 'Haddam', 'CT', 'Middlesex'],
  ['wallingford', 'Wallingford', 'CT', 'New Haven'],
  ['middlefield', 'Middlefield', 'CT', 'Middlesex'],
  ['meriden', 'Meriden', 'CT', 'New Haven'],
  ['middletown', 'Middletown', 'CT', 'Middlesex'],
  ['berlin', 'Berlin', 'CT', 'Hartford'],
  ['southington', 'Southington', 'CT', 'Hartford'],
  ['new-britain', 'New Britain', 'CT', 'Hartford'],
  ['plainville', 'Plainville', 'CT', 'Hartford'],
  ['farmington', 'Farmington', 'CT', 'Hartford'],
  ['west-hartford', 'West Hartford', 'CT', 'Hartford'],
  ['avon', 'Avon', 'CT', 'Hartford'],
  ['bloomfield', 'Bloomfield', 'CT', 'Hartford'],
  ['simsbury', 'Simsbury', 'CT', 'Hartford'],
  ['east-granby', 'East Granby', 'CT', 'Hartford'],
  ['suffield', 'Suffield', 'CT', 'Hartford'],
  ['southwick', 'Southwick', 'MA', 'Hampden'],
  ['agawam', 'Agawam', 'MA', 'Hampden'],
  ['westfield', 'Westfield', 'MA', 'Hampden'],
  ['west-springfield', 'West Springfield', 'MA', 'Hampden'],
  ['holyoke', 'Holyoke', 'MA', 'Hampden'],
  ['easthampton', 'Easthampton', 'MA', 'Hampshire'],
  ['hadley', 'Hadley', 'MA', 'Hampshire'],
  ['amherst', 'Amherst', 'MA', 'Hampshire'],
  ['south-hadley', 'South Hadley', 'MA', 'Hampshire'],
  ['granby', 'Granby', 'MA', 'Hampshire'],
  ['belchertown', 'Belchertown', 'MA', 'Hampshire'],
  ['pelham', 'Pelham', 'MA', 'Hampshire'],
  ['shutesbury', 'Shutesbury', 'MA', 'Franklin'],
  ['new-salem', 'New Salem', 'MA', 'Franklin'],
  ['wendell', 'Wendell', 'MA', 'Franklin'],
  ['montague', 'Montague', 'MA', 'Franklin'],
  ['erving', 'Erving', 'MA', 'Franklin'],
  ['northfield', 'Northfield', 'MA', 'Franklin'],
  ['warwick', 'Warwick', 'MA', 'Franklin'],
  ['royalston', 'Royalston', 'MA', 'Worcester'],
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
  const match = hits.find((hit) => hit.county === county) || (hits.length === 1 ? hits[0] : null);
  if (!match) {
    console.log('MISS', id, hits.map((h) => `${h.gazName} ${h.county} ${h.lat.toFixed(4)},${h.lng.toFixed(4)}`).join('; ') || 'none');
    continue;
  }
  if (match.county !== county) {
    console.log('REGION', id, 'wanted', county, 'gnis', match.county);
  }
  places.push({ id, ...match });
  console.log(id, match.lat.toFixed(5), match.lng.toFixed(5), match.county);
}

writeFileSync(new URL('./net-gnis-towns.json', import.meta.url), JSON.stringify(places, null, 2) + '\n');
