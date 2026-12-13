import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { freshStore, call } from './helpers.js';
import { mutate, readState } from '../lib/store.js';
import { todayIso, isWeekend, addDays } from '../public/js/logic.js';
import stateApi from '../api/state.js';
import bridgeApi from '../api/bridge.js';

process.env.PAINEL_PIN = 'pin-de-teste-123';
process.env.BRIDGE_SECRET_WELLINGTON = 'segredo-w';
process.env.BRIDGE_SECRET_DYANNA = 'segredo-d';
delete process.env.BLOB_READ_WRITE_TOKEN;

let weekday = todayIso();
while (isWeekend(weekday)) weekday = addDays(weekday, -1);

before(freshStore);

test('21 marcações simultâneas: nenhuma se perde', async () => {
  await freshStore();
  const ids = ['benjamin', 'jose', 'judah'].flatMap((b) => ['acordar', 'cafe', 'dentes', 'cama', 'roupa', 'chores', 'brincar'].map((k) => `${b}-${k}`));
  await Promise.all(ids.map((itemId) => mutate((s) => {
    s.completions.push({ itemId, person: itemId.split('-')[0], date: weekday, points: 10, at: new Date().toISOString() });
  })));
  const s = await readState();
  assert.equal(s.completions.length, 21);
});

test('API sem PIN: lê e marca; não apaga', async () => {
  await freshStore();
  const get = await call(stateApi);
  assert.equal(get.status, 200);
  assert.equal(get.json.adult, false);
  assert.equal(get.json.state.routineItems.length, 21);
  if (!isWeekend(todayIso())) {
    const mark = await call(stateApi, { method: 'POST', body: { action: 'setCompletion', itemId: 'judah-acordar', date: todayIso(), done: true } });
    assert.equal(mark.status, 200, JSON.stringify(mark.json));
  }
  const del = await call(stateApi, { method: 'POST', body: { action: 'archiveRoutineItem', itemId: 'judah-acordar' } });
  assert.equal(del.status, 401);
});

test('API com PIN errado espera e recusa; com PIN certo libera', async () => {
  await freshStore();
  const t0 = Date.now();
  const bad = await call(stateApi, { headers: { 'x-painel-pin': 'errado' } });
  assert.equal(bad.status, 401);
  assert.ok(Date.now() - t0 >= 600);
  const ok = await call(stateApi, { method: 'POST', headers: { 'x-painel-pin': 'pin-de-teste-123' }, body: { action: 'addEvent', event: { title: 'Consulta', start: '2026-12-17T09:00', person: 'judah', owner: 'dyanna' } } });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.result.event.pendingSync, true);
});

test('ponte: recusa sem segredo, identifica cada Muse e entrega o resumo', async () => {
  await freshStore();
  assert.equal((await call(bridgeApi)).status, 401);
  assert.equal((await call(bridgeApi, { headers: { 'x-bridge-secret': 'chute' } })).status, 401);
  const created = await call(bridgeApi, { method: 'POST', headers: { 'x-bridge-secret': 'segredo-d' }, body: { action: 'upsertEvent', event: { title: 'Natação', start: '2026-12-16T15:00', person: 'benjamin' } } });
  assert.equal(created.status, 200);
  assert.equal(created.json.actor, 'muse-dyanna');
  assert.equal(created.json.result.event.createdBy, 'muse-dyanna');
  const pend = await call(bridgeApi, { headers: { 'x-bridge-secret': 'segredo-w' } });
  assert.equal(pend.json.pendingLocalEvents.length, 1);
  const brief = await call(bridgeApi, { url: '/api/bridge?view=brief&date=2026-12-14', headers: { 'x-bridge-secret': 'segredo-d' } });
  assert.equal(brief.status, 200);
  assert.equal(brief.json.brief.forWho, 'dyanna');
  assert.equal(brief.json.brief.ownerQuestions[0].title, 'Natação');
});

test('JSON inválido e corpo grande demais são recusados', async () => {
  const bad = await call(stateApi, { method: 'POST', body: undefined, headers: {} });
  assert.equal(bad.status, 400); // sem action
  const big = await call(stateApi, { method: 'POST', body: { action: 'setCompletion', pad: 'x'.repeat(70000) } });
  assert.equal(big.status, 413);
});
