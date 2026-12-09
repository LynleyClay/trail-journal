/**
 * Save the USGS GNIS populated place used for each NCT resupply town.
 * When a name occurs more than once, county is the place on the NCT.
 */
import { writeFileSync } from 'node:fs';

const towns = [
  ['lisbon-nd', 'Lisbon', 'ND', 'Ransom'],
  ['abercrombie', 'Abercrombie', 'ND', 'Richland'],
  ['fergus-falls', 'Fergus Falls', 'MN', 'Otter Tail'],
  ['frazee', 'Frazee', 'MN', 'Becker'],
  ['walker', 'Walker', 'MN', 'Cass'],
  ['cohasset', 'Cohasset', 'MN', 'Itasca'],
  ['grand-rapids', 'Grand Rapids', 'MN', 'Itasca'],
  ['ely', 'Ely', 'MN', 'St. Louis'],
  ['solon-springs', 'Solon Springs', 'WI', 'Douglas'],
  ['mellen', 'Mellen', 'WI', 'Ashland'],
  ['marquette', 'Marquette', 'MI', 'Marquette'],
  ['grand-marais', 'Grand Marais', 'MI', 'Alger'],
  ['st-ignace', 'Saint Ignace', 'MI', 'Mackinac'],
  ['mackinaw-city', 'Mackinaw City', 'MI', 'Cheboygan'],
  ['petoskey', 'Petoskey', 'MI', 'Emmet'],
  ['kalkaska', 'Kalkaska', 'MI', 'Kalkaska'],
  ['fife-lake', 'Fife Lake', 'MI', 'Grand Traverse'],
  ['white-cloud', 'White Cloud', 'MI', 'Newaygo'],
  ['lowell', 'Lowell', 'MI', 'Kent'],
  ['middleville', 'Middleville', 'MI', 'Barry'],
  ['augusta', 'Augusta', 'MI', 'Kalamazoo'],
  ['battle-creek', 'Battle Creek', 'MI', 'Calhoun'],
  ['marshall', 'Marshall', 'MI', 'Calhoun'],
  ['albion', 'Albion', 'MI', 'Calhoun'],
  ['litchfield', 'Litchfield', 'MI', 'Hillsdale'],
  ['napoleon', 'Napoleon', 'OH', 'Henry'],
  ['defiance', 'Defiance', 'OH', 'Defiance'],
  ['delphos', 'Delphos', 'OH', 'Allen'],
  ['spencerville', 'Spencerville', 'OH', 'Allen'],
  ['st-marys', 'Saint Marys', 'OH', 'Auglaize'],
  ['fort-loramie', 'Fort Loramie', 'OH', 'Shelby'],
  ['piqua', 'Piqua', 'OH', 'Miami'],
  ['troy', 'Troy', 'OH', 'Miami'],
  ['dayton', 'Dayton', 'OH', 'Montgomery'],
  ['yellow-springs', 'Yellow Springs', 'OH', 'Greene'],
  ['xenia', 'Xenia', 'OH', 'Greene'],
  ['spring-valley', 'Spring Valley', 'OH', 'Greene'],
  ['loveland', 'Loveland', 'OH', 'Clermont'],
  ['milford', 'Milford', 'OH', 'Clermont'],
  ['peebles', 'Peebles', 'OH', 'Adams'],
  ['shawnee', 'Shawnee', 'OH', 'Perry'],
  ['deersville', 'Deersville', 'OH', 'Harrison'],
  ['zoar', 'Zoar', 'OH', 'Tuscarawas'],
  ['lisbon-oh', 'Lisbon', 'OH', 'Columbiana'],
  ['darlington', 'Darlington', 'PA', 'Beaver'],
  ['wampum', 'Wampum', 'PA', 'Lawrence'],
  ['parker', 'Parker', 'PA', 'Armstrong'],
  ['canastota', 'Canastota', 'NY', 'Madison'],
  ['north-creek', 'North Creek', 'NY', 'Warren'],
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
  const match = hits.find((hit) => hit.county === county);
  if (!match) {
    throw new Error(`${id} missing ${name}, ${county} ${state}. Got ${hits.map((h) => h.county).join(', ')}`);
  }
  places.push({ id, ...match });
  console.log(id, match.county, match.lat.toFixed(5), match.lng.toFixed(5));
}

writeFileSync(new URL('./nct-gnis-towns.json', import.meta.url), JSON.stringify({ places }, null, 2) + '\n');
console.log('wrote', places.length);
