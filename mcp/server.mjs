import { readFile } from 'node:fs/promises';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { closureOptions, districtAccess, pollingPlaces, selectComparison, selectDistrict } from '../site/assets/access.mjs';

const data = JSON.parse(await readFile(new URL('../data/processed/access.json', import.meta.url), 'utf8'));
const baseline = districtAccess(data);
const validIds = new Set(data.places.map(row => row.id));
const districtId = z.number().int().refine(id => validIds.has(id), '対象の投票区IDを指定してください。第54区は対象外です。');
const threshold = z.number().int().refine(n => data.assumptions.thresholdsMinutes.includes(n), '15・20・30分から選択してください。')
  .default(data.assumptions.defaultThresholdMinutes);
const travelMode = z.enum(data.assumptions.modes).default(data.assumptions.defaultMode);
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const server = new McpServer({ name: 'polling-access-lab', version: '1.0.0' });

const result = value => ({
  content: [{ type: 'text', text: JSON.stringify(value) }],
  structuredContent: value
});

server.registerTool('list_polling_places', {
  title: '高松市の投票所一覧',
  description: '収録版の投票所の ID、名称と位置を返す。第54区は対象外。',
  inputSchema: {},
  annotations
}, () => result(pollingPlaces(data)));

server.registerTool('district_access', {
  title: '投票区の現状のアクセス',
  description: '65歳以上の人口推計、基準を厳密に超える人口、片道時間の人口加重分位、未算定人口を返す。',
  inputSchema: { district_id: districtId, threshold_minutes: threshold, mode: travelMode },
  annotations
}, ({ district_id, threshold_minutes, mode }) =>
  result(selectDistrict(baseline, district_id, threshold_minutes, mode)));

server.registerTool('simulate_closure', {
  title: '投票所1か所の閉鎖案を試算',
  description: '代替先は閉鎖する投票所に近い5候補のいずれか。投票区の比較、高松市全体の前後、基準超過への変化を返す。',
  inputSchema: { closed_id: districtId, destination_id: districtId, threshold_minutes: threshold, mode: travelMode },
  annotations
}, ({ closed_id, destination_id, threshold_minutes, mode }) => {
  const closure = closureOptions(data, closed_id);
  if (!closure.candidates.some(option => option.destinationId === destination_id)) {
    return {
      isError: true,
      content: [{
        type: 'text',
        text: JSON.stringify({
          message: '代替先を次の候補IDから選択してください。',
          candidateIds: closure.candidates.map(option => option.destinationId),
          dataVersion: closure.dataVersion,
          assumptions: closure.assumptions,
          sources: closure.sources,
          evidenceIds: closure.evidenceIds
        })
      }]
    };
  }
  return result(selectComparison(baseline, closure, destination_id, threshold_minutes, mode));
});

await server.connect(new StdioServerTransport());
