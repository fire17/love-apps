import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createPreview} from './preview.mjs';

const file = name => new URL(name, import.meta.url);
const preview = await createPreview(readFileSync(file('flow.wasm')));
const cases = [];
for (const sample of ['mock', 'stock', 'next', 'fault']) {
  const source = readFileSync(file(sample + '.love'), 'utf8');
  cases.push({source, action: 'check', name: '', value: 0});
  for (const value of [1, 4, -2, 0, 1000000000]) cases.push({source, action: 'simulate', name: 'add', value});
}
for (const source of ['bad syntax', 'input x = 1', 'request x שלב בדיקה\ninput x = 1\nprocess Alpha\nmock f on x\nemit y = value']) {
  cases.push({source, action: 'simulate', name: 'x', value: 7});
}
const input = cases.map(c => JSON.stringify({...c, generation: 0, owner: '', incident: 0})).join('\n') + '\n';
const native = spawnSync(fileURLToPath(file('engine')), [], {input, encoding:'utf8', maxBuffer: 8 * 1024 * 1024});
assert.equal(native.status, 0, native.stderr);
const replies = native.stdout.trimEnd().split('\n').map(row => JSON.parse(row));
assert.equal(replies.length, cases.length);
for (const [i, c] of cases.entries()) {
  const result = preview(c.source, c);
  assert.deepEqual(result, replies[i], 'Preview disagrees with native command ' + i);
  assert.equal(result.accepted, false);
}
assert.equal(replies[0].ok, false);
assert.equal(replies[2].frame[0].value, 1);
assert.equal(replies[8].frame[0].value, 4);
assert.equal(replies[14].frame[0].value, 16);
assert.equal(replies.at(-1).plan.requests[0].text, 'שלב בדיקה');
assert.throws(() => preview('', {action: 'swap'}));
console.log('PASS', cases.length, 'native and WebAssembly report pairs, including Unicode, arithmetic faults and draft-only mocks');
