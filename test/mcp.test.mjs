import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { selectComparison, selectDistrict } from '../site/assets/access.mjs';

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const client = new Client({ name: 'polling-access-lab-test', version: '1.0.0' });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [fileURLToPath(new URL('../mcp/server.mjs', import.meta.url))],
  stderr: 'pipe'
});
const baseline = json('../site/api/v1/districts.json');
beforeAll(() => client.connect(transport));
afterAll(() => client.close());

test('MCP が標準入出力で3つの読み取り専用道具を広告', async () => {
  const {tools} = await client.listTools();
  expect(tools.map(tool => tool.name).sort()).toEqual(['district_access', 'list_polling_places', 'simulate_closure']);
  expect(tools.every(tool => tool.annotations.readOnlyHint && tool.annotations.openWorldHint === false)).toBe(true);
});

test('MCP の結果は静的 API と同じ版・同じ関数に一致', async () => {
  const places = await client.callTool({ name: 'list_polling_places', arguments: {} });
  expect(places.structuredContent).toEqual(json('../site/api/v1/polling-places.json'));
  const district = await client.callTool({ name: 'district_access', arguments: { district_id: 5 } });
  expect(district.structuredContent).toEqual(selectDistrict(baseline, 5, 20, 'bus_walk'));
  const closed = await client.callTool({ name: 'simulate_closure', arguments: { closed_id: 5, destination_id: 6 } });
  expect(closed.structuredContent).toEqual(selectComparison(baseline, json('../site/api/v1/closure/5.json'), 6, 20, 'bus_walk'));
});

test('MCP の候補外の回答は公開されている候補IDのみを案内し、欠番は却下', async () => {
  const invalid = await client.callTool({ name: 'simulate_closure', arguments: { closed_id: 5, destination_id: 5 } });
  expect(invalid.isError).toBe(true);
  expect(JSON.parse(invalid.content[0].text).candidateIds).toEqual([4, 3, 2, 1, 6]);
  const missing = await client.callTool({ name: 'district_access', arguments: { district_id: 54 } });
  expect(missing.isError).toBe(true);
});
