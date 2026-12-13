import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import { directTrips, loadFeed, parseCsv, servicesOn } from '../packages/transit-core/dist/index.js';
import { assumptions } from './conditions.mjs';
import { distanceKm, inPolygon, landLookup, polygons, simplifyBoundary } from './geo.mjs';
import { accessTimes, stopCandidates, summarize, transitions } from './model.mjs';
import { populationInputs } from './population.mjs';
import { contentHash, readBoundary, sha256 } from './provenance.mjs';

const root = new URL('../', import.meta.url);
const local = async path => readFile(new URL(path, root));
const manifest = JSON.parse(await local('data/manifests/source-manifest.json'));
const inputs = new Map(await Promise.all(manifest.sources.map(async source => {
  const bytes = await local('.cache/raw/' + source.file);
  if (await contentHash(source.id, bytes) !== source.contentSha256) {
    throw new Error(`原本のハッシュが版と不一致: ${source.id}`);
  }
  return [source.id, bytes];
})));

const numbers = Array.from({length: 71}, (_, index) => index + 1).filter(id => id !== 54);
const library = parseCsv(inputs.get('library').toString()).find(row => row['#property'] === '4');
assert.equal(library?.name, '高松市国分寺図書館');
const places = parseCsv(inputs.get('polling').toString()).map(row => {
  const id = Number(row.votingDistrict.normalize('NFKC').match(/^第(\d+)投票区$/)?.[1]);
  const correction = id === 63;
  const source = correction ? library : row;
  return {
    id,
    name: correction ? '国分寺図書館研修展示室' : row.name,
    latitude: Number(source.latitude),
    longitude: Number(source.longitude),
    sourceIds: correction ? ['library', 'district-pdf'] : ['polling'],
    evidenceId: `polling:${id}`
  };
}).sort((a, b) => a.id - b.id);
assert.deepEqual(places.map(place => place.id), numbers);
assert.ok(places.every(p => p.latitude > 34 && p.latitude < 35 && p.longitude > 133 && p.longitude < 135));
const pinnedLocations = parseCsv((await local('reference/data_c/polling_places_takamatsu.csv')).toString());
assert.deepEqual(places.map(p => [p.id, p.latitude, p.longitude]),
  pinnedLocations.map(p => [Number(p.district), Number(p.latitude), Number(p.longitude)]),
  '支給資料と採用座標が不一致です。データ更新時は位置の照合をやり直してください');

const { features: smallAreaFeatures } = await readBoundary(inputs.get('areas'));
const shapes = new Map();
for (const [key, geometry] of smallAreaFeatures) {
  if (!key.startsWith('37201')) continue;
  const code = key.slice(5);
  shapes.set(code, [...(shapes.get(code) ?? []), ...polygons(geometry)]);
}

const cityZip = unzipSync(inputs.get('city'));
const cityFeatures = JSON.parse(new TextDecoder().decode(Object.entries(cityZip).find(([file]) => file.endsWith('.geojson'))[1])).features;
const boundary = cityFeatures.filter(row => row.properties.N03_007 === '37201')
  .flatMap(row => polygons(row.geometry));
assert.ok(boundary.length);
const land = landLookup(boundary);
const officialCensus = new TextDecoder('shift_jis').decode(inputs.get('census'));
const csvText = (await local('reference/data_c/census_age_takamatsu_37201.utf8.csv')).toString();
const cityCensus = text => parseCsv(text.split(/\r?\n/).slice(4).join('\n'))
  .filter(row => row['市区町村コード'] === '37201');
assert.deepEqual(cityCensus(csvText), cityCensus(officialCensus),
  '支給資料と国勢調査原本が不一致です。データ更新時は高松市の行を抽出し直してください');
const privateText = (await local('_private_inputs/districts_takamatsu.csv').catch(error => {
  if (error.code !== 'ENOENT') throw error;
  throw new Error('README の手順に沿って _private_inputs/districts_takamatsu.csv を用意してください');
})).toString();
const districtSource = manifest.sources.find(source => source.id === 'district-pdf');
const splitAudit = await local('reference/data_c/small_areas_split.csv').catch(error => {
  if (error.code === 'ENOENT') return null;
  throw error;
});
const { districtRows, incomplete, counts: populationCounts } =
  populationInputs(csvText, privateText, shapes, places, districtSource.url, splitAudit?.toString());

const feed = loadFeed(inputs.get('bus'));
assert.deepEqual(feed.warnings, []);
const service = servicesOn(feed, assumptions.serviceDate);
assert.equal(service.status, 'ok');
assert.equal(new Date(assumptions.serviceDate).getUTCDay(), 0);
const sundayServices = new Set(service.service_ids);
const sundayTrips = [...feed.trips.values()].filter(trip => sundayServices.has(trip.service_id)).length;
const routingStops = [...feed.stops.values()]
  .filter(stop => stop.location_type === 0 && stop.stop_lon !== null && stop.stop_lat !== null)
  .map(stop => {
    const point = [stop.stop_lon, stop.stop_lat];
    return { id: stop.stop_id, point, land: land(point) };
  });
// 市内の停留所のみ地図に載せる。経路検索にはフィード全体を使う。
const mapStops = routingStops.filter(stop => boundary.some(part => inPolygon(stop.point, part)));

function endpoint(point) {
  const context = { point, land: point ? land(point) : null };
  return { ...context, stops: point ? stopCandidates(context, routingStops) : [] };
}

function search(from, to) {
  return directTrips(feed, {
    date: assumptions.serviceDate, from, to, mode: 'depart_after',
    time: assumptions.departureFrom, all_stop_pairs: true
  }).trips;
}

const byId = new Map(places.map(place => [place.id, endpoint([place.longitude, place.latitude])]));
const districts = places.map(place => {
  const present = byId.get(place.id);
  const eligible = places.filter(p => p.id !== place.id).map(p => ({
    id: p.id, distance: distanceKm(present.point, byId.get(p.id).point)
  })).sort((a, b) => a.distance - b.distance || a.id - b.id).slice(0, assumptions.candidateCount);
  const residents = districtRows.get(place.id).map(row => ({ population: row.population, ...endpoint(row.point) }));
  const calculate = destination => residents.map(origin => ({
    population: origin.population, ...accessTimes(origin, destination, search)
  }));
  const summarizeModes = times => Object.fromEntries(assumptions.modes.map(mode => [mode, summarize(times, mode)]));
  const current = calculate(present);
  return {
    id: place.id,
    estimatedPopulation: residents.length ? residents.reduce((total, row) => total + row.population, 0) : null,
    unmatchedAreaRows: incomplete.get(place.id),
    current: summarizeModes(current),
    candidates: eligible.map(candidate => {
      const changed = calculate(byId.get(candidate.id));
      return {
        destinationId: candidate.id,
        distanceKm: Number(candidate.distance.toFixed(3)),
        changed: summarizeModes(changed),
        transitions: Object.fromEntries(assumptions.modes.map(mode => [mode, transitions(current, changed, mode)]))
      };
    })
  };
});

const counts = {
  districts: districts.length,
  pollingPlaces: places.length,
  gtfsStops: feed.counts.stops,
  gtfsRoutingStops: routingStops.length,
  cityMapStops: mapStops.length,
  gtfsTrips: feed.counts.trips,
  sundayTrips,
  gtfsRoutes: feed.counts.routes,
  gtfsStopTimes: feed.counts.stop_times,
  ...populationCounts,
  closureOptions: districts.reduce((total, row) => total + row.candidates.length, 0)
};
assert.equal(districts.reduce((total, row) => total + (row.estimatedPopulation ?? 0), 0), counts.estimatedPopulation);
const calculation = {
  assumptions,
  sources: manifest.sources.map(({ file, ...source }) => source),
  dataVersion: {
    retrievedOn: manifest.sources.map(s => s.retrievedAt.slice(0, 10)).sort().at(-1),
    sha256Prefix: sha256(JSON.stringify({
      sources: manifest.sources.map(s => s.contentSha256), assumptions, places, districts
    })).slice(0, 12)
  },
  feed: { version: feed.feedInfo.feed_version, start: service.feed_period.start, end: service.feed_period.end },
  counts, places, districts
};
await writeFile(new URL('data/processed/access.json', root), JSON.stringify(calculation) + '\n');
await writeFile(new URL('data/processed/map.json', root), JSON.stringify({
  dataVersion: calculation.dataVersion,
  boundary: simplifyBoundary(boundary),
  stops: mapStops.map(stop => stop.point.map(value => Number(value.toFixed(6)))),
  sourceIds: ['city', 'bus']
}) + '\n');
console.log(JSON.stringify({ dataVersion: calculation.dataVersion, counts, feed: calculation.feed }, null, 2));
