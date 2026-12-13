const ref = name => ({ $ref: '#/components/schemas/' + name });
const count = { type: 'integer', minimum: 0 };
const nullableCount = { type: ['integer', 'null'], minimum: 0 };
const nullableTime = { type: ['number', 'null'], minimum: 0 };
const object = properties => ({ type: 'object', required: Object.keys(properties), properties });
const array = items => ({ type: 'array', items });
const str = { type: 'string' };
const version = object({ retrievedOn: { type: 'string', format: 'date' }, sha256Prefix: { type: 'string', pattern: '^[a-f0-9]{12}$' } });
const counts = { type: 'object', additionalProperties: count };
const keyedThresholds = name => object(Object.fromEntries([15, 20, 30].map(n => [n, ref(name)])));
const modes = name => object({ walk: ref(name), bus_walk: ref(name) });
const response = value => ({
  '200': { description: '収録版の JSON', content: { 'application/json': { schema: ref(value) } } }
});
const withMeta = properties => ({ allOf: [ref('Metadata'), object(properties)] });

export function openApi(data) {
  const ids = data.places.map(p => p.id);
  return {
    openapi: '3.1.0',
    info: { title: '投票所まで何分', version: '1.0.0', description: '各比較は投票所を仮に1か所閉じた場合の試算です。どの投票所についても、高松市が閉鎖を計画・検討していることや、実際の閉鎖案を示すものではありません。 高松市の65歳以上人口を投票区単位で推計します。静的JSONの読み取り専用APIです。null はデータなし。' },
    servers: [{ url: 'https://driedsandwich.github.io/polling-access-lab/api/v1' }, { url: './api/v1' }],
    'x-data-version': data.dataVersion,
    paths: {
      '/index.json': { get: { operationId: 'listEndpoints', summary: 'エンドポイント一覧と有効な投票区ID', responses: response('Index') } },
      '/polling-places.json': { get: { operationId: 'listPollingPlaces', summary: '投票所の位置と出典ID', responses: response('PollingPlaces') } },
      '/districts.json': { get: { operationId: 'districtAccess', summary: '現状の分布と基準超過人口', responses: response('Districts') } },
      '/closure/{districtId}.json': {
        get: {
          operationId: 'simulateClosure', summary: '投票所を仮に1か所閉じた場合の代替先5件の比較',
          parameters: [{ name: 'districtId', in: 'path', required: true, schema: ref('DistrictId') }],
          responses: { ...response('Closure'), '404': { description: '対象IDの静的ファイルがありません' } }
        }
      },
      '/assumptions.json': { get: { operationId: 'getAssumptions', summary: '試算条件、ダイヤの版、有効期間、件数', responses: response('Assumptions') } }
    },
    components: { schemas: {
      DistrictId: { type: 'integer', enum: ids },
      Metadata: object({
        dataVersion: version, sources: array(object({ id: str, title: str, url: str, page: str, termsUrl: str, license: str, sha256: str })),
        assumptions: { type: 'object', example: data.assumptions }, evidenceIds: array(str)
      }),
      Index: withMeta({ files: { type: 'object', additionalProperties: str }, districtIds: array(ref('DistrictId')) }),
      Place: object({ id: ref('DistrictId'), name: str, latitude: { type: 'number' }, longitude: { type: 'number' }, sourceIds: array(str), evidenceId: str }),
      PollingPlaces: withMeta({ pollingPlaces: array(ref('Place')) }),
      Threshold: object({ over: nullableCount, estimated: count, uncalculated: count }),
      Thresholds: keyedThresholds('Threshold'),
      Distribution: object({ minMinutes: nullableTime, medianMinutes: nullableTime, p90Minutes: nullableTime, maxMinutes: nullableTime }),
      AccessSummary: object({ distribution: ref('Distribution'), thresholds: ref('Thresholds') }),
      District: object({
        id: ref('DistrictId'), pollingPlaceId: ref('DistrictId'), estimatedPopulation: nullableCount,
        unmatchedAreaRows: count, current: modes('AccessSummary'), evidenceId: str
      }),
      Districts: withMeta({ districts: array(ref('District')), city: modes('Thresholds'), counts }),
      Transition: object({ newOver: nullableCount, relieved: nullableCount, newlyUncalculated: count, newlyCalculated: count, comparable: count }),
      ThresholdTransitions: keyedThresholds('Transition'),
      Change: object({ overDelta: { type: ['integer', 'null'] }, uncalculatedDelta: { type: 'integer' } }),
      Changes: object({ medianMinutesDelta: { type: ['number', 'null'] }, thresholds: keyedThresholds('Change') }),
      Candidate: object({
        destinationId: ref('DistrictId'), distanceKm: { type: 'number', minimum: 0 }, changed: modes('AccessSummary'),
        transitions: modes('ThresholdTransitions'), changes: modes('Changes'), evidenceId: str
      }),
      Closure: withMeta({ closedId: ref('DistrictId'), candidates: { ...array(ref('Candidate')), minItems: 5, maxItems: 5 } }),
      Assumptions: withMeta({ feed: object({ version: str, start: str, end: str }), counts })
    } }
  };
}
