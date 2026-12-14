import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState, migrate, applyAction, publicView, buildBrief, ActionError } from '../lib/model.js';
import { pointsOf, currentItems } from '../public/js/logic.js';

const MON = '2026-12-14';
const ctx = (actor = 'painel') => ({ actor, today: MON });
const run = (s, action, body, role = 'adult', actor) => applyAction(s, action, body, ctx(actor ?? (role === 'bridge' ? 'muse-wellington' : 'painel')), role);

test('rotina inicial: 21 itens, seg a sex, 10 pontos, ordem ditada', () => {
  const s = seedState();
  assert.equal(s.routineItems.length, 21);
  const judah = s.routineItems.filter((i) => i.person === 'judah').map((i) => i.title);
  assert.deepEqual(judah, ['Acordar', 'Café da manhã', 'Escovar os dentes', 'Ajeitar a cama', 'Trocar de roupa', 'Chores', 'Brincar um pouco']);
  assert.ok(s.routineItems.every((i) => i.days.join() === '1,2,3,4,5' && i.points === 10));
});

test('sem PIN só dá para marcar a fila; o resto pede PIN', () => {
  const s = seedState();
  run(s, 'setCompletion', { itemId: 'judah-acordar', date: MON, done: true }, 'public');
  assert.equal(s.completions.length, 1);
  for (const [action, body] of [
    ['deleteEvent', { eventId: 'x' }], ['archiveRoutineItem', { itemId: 'judah-acordar' }],
    ['addEvent', { event: { title: 'x', start: MON } }], ['setGoal', { person: 'jose', target: 100, reward: 'x' }],
  ]) {
    assert.throws(() => run(s, action, body, 'public'), (e) => e instanceof ActionError && e.status === 401, action);
  }
  assert.throws(() => run(s, 'syncCalendar', { events: [] }, 'adult'), /não permitida/);
});

test('marcar é explícito e idempotente: toque duplo não desmarca', () => {
  const s = seedState();
  run(s, 'setCompletion', { itemId: 'jose-cafe', date: MON, done: true }, 'public');
  run(s, 'setCompletion', { itemId: 'jose-cafe', date: MON, done: true }, 'public');
  assert.equal(s.completions.length, 1);
  run(s, 'setCompletion', { itemId: 'jose-cafe', date: MON, done: false }, 'public');
  assert.equal(s.completions.length, 0);
});

test('sem PIN não marca dias distantes nem fim de semana', () => {
  const s = seedState();
  assert.throws(() => run(s, 'setCompletion', { itemId: 'jose-cafe', date: '2026-12-01', done: true }, 'public'), /hoje ou ontem/);
  assert.throws(() => run(s, 'setCompletion', { itemId: 'jose-cafe', date: '2026-12-13', done: true }, 'public'), /não está na fila/);
});

test('remover item da rotina guarda os pontos já ganhos', () => {
  const s = seedState();
  s.completions.push({ itemId: 'benjamin-cama', person: 'benjamin', date: '2026-12-11', points: 10, at: '2026-12-11T10:00:00Z' });
  run(s, 'archiveRoutineItem', { itemId: 'benjamin-cama' });
  assert.equal(pointsOf(s, 'benjamin'), 10);
  assert.equal(s.routineItems.find((i) => i.id === 'benjamin-cama').archivedOn, MON);
});

test('reordenar a fila: só com PIN, lista completa, não mexe nos outros meninos', () => {
  const s = seedState();
  const ids = currentItems(s, 'jose').map((i) => i.id);
  const novo = [ids[2], ...ids.filter((_, i) => i !== 2)];
  assert.throws(() => run(s, 'reorderRoutine', { person: 'jose', ids: novo }, 'public'), (e) => e.status === 401);
  assert.throws(() => run(s, 'reorderRoutine', { person: 'jose', ids: novo.slice(1) }), (e) => e.status === 409);
  assert.throws(() => run(s, 'reorderRoutine', { person: 'jose', ids: [...novo.slice(1), 'benjamin-cama'] }), (e) => e.status === 409);
  const antes = currentItems(s, 'benjamin').map((i) => i.id).join();
  run(s, 'reorderRoutine', { person: 'jose', ids: novo });
  assert.deepEqual(currentItems(s, 'jose').map((i) => i.id), novo);
  assert.equal(currentItems(s, 'benjamin').map((i) => i.id).join(), antes);
});

test('sync: defaults só valem na primeira vez; correção feita no painel fica', () => {
  const s = seedState();
  const ev = { id: 'g-psico', title: 'Psicóloga Benjamin', start: '2026-12-17T14:00', end: '2026-12-17T15:00', defaults: { person: 'benjamin' } };
  run(s, 'syncCalendar', { events: [ev] }, 'bridge');
  assert.equal(s.events[0].person, 'benjamin');
  run(s, 'updateEvent', { event: { id: 'g-psico', owner: 'dyanna', prep: [{ text: 'Levar relatório' }] } });
  run(s, 'markSynced', { eventIds: ['g-psico'] }, 'bridge'); // agenda só leitura: nada a gravar no Google
  run(s, 'updateEvent', { event: { id: 'g-psico', person: 'familia' } });
  run(s, 'markSynced', { eventIds: ['g-psico'] }, 'bridge');
  run(s, 'syncCalendar', { events: [ev] }, 'bridge');
  const e = s.events.find((x) => x.id === 'g-psico');
  assert.equal(e.person, 'familia');
  assert.equal(e.owner, 'dyanna');
  assert.equal(e.prep.length, 1);
});

test('ponte: order 0 é respeitado', () => {
  const s = seedState();
  const { item } = run(s, 'upsertRoutineItem', { item: { person: 'judah', title: 'Oração', icon: 'oracao', order: 0 } }, 'bridge');
  assert.equal(item.order, 0);
});

test('compromisso criado aqui mantém pessoa, tipo, quem leva e preparação depois do Google', () => {
  const s = seedState();
  const { event } = run(s, 'addEvent', { event: { title: 'Pediatra', start: '2026-12-17T09:00', person: 'judah', eventType: 'consulta', owner: 'dyanna', prep: ['Levar carteirinha'] } });
  assert.equal(event.pendingSync, true);
  run(s, 'markSynced', { mappings: [{ id: event.id, googleId: 'g-ped' }] }, 'bridge');
  run(s, 'syncCalendar', { range: { from: '2026-12-13', to: '2026-12-26' }, events: [{ id: 'g-ped', title: 'Pediatra', start: '2026-12-17T12:00:00Z' }] }, 'bridge');
  const e = s.events.find((x) => x.id === 'g-ped');
  assert.deepEqual([e.person, e.eventType, e.owner, e.prep[0].text, e.start], ['judah', 'consulta', 'dyanna', 'Levar carteirinha', '2026-12-17T09:00']);
  assert.equal(s.events.length, 1);
});

test('se o sync trouxer o evento antes do markSynced, os dois viram um só', () => {
  const s = seedState();
  const { event } = run(s, 'addEvent', { event: { title: 'Dentista', start: '2026-12-18', person: 'jose', owner: 'wellington' } });
  run(s, 'syncCalendar', { events: [{ id: 'g-den', title: 'Dentista', start: '2026-12-18' }] }, 'bridge');
  assert.equal(s.events.length, 2);
  run(s, 'markSynced', { mappings: [{ id: event.id, googleId: 'g-den' }] }, 'bridge');
  assert.equal(s.events.length, 1);
  assert.equal(s.events[0].owner, 'wellington');
  assert.equal(s.events[0].person, 'jose');
});

test('sync com período só troca eventos do Google dentro dele', () => {
  const s = seedState();
  run(s, 'syncCalendar', { events: [{ id: 'old', title: 'Antigo', start: '2026-11-02' }, { id: 'a', title: 'A', start: MON }] }, 'bridge');
  run(s, 'syncCalendar', { range: { from: '2026-12-13', to: '2026-12-26' }, events: [{ id: 'b', title: 'B', start: '2026-12-15' }] }, 'bridge');
  assert.deepEqual(s.events.map((e) => e.id).sort(), ['b', 'old']);
  assert.deepEqual(s.syncRange, { from: '2026-12-13', to: '2026-12-26' });
});

test('mudança feita aqui num evento do Google não é desfeita pelo próximo sync', () => {
  const s = seedState();
  run(s, 'syncCalendar', { events: [{ id: 'g1', title: 'Exame', start: '2026-12-16T07:30', person: 'dyanna' }] }, 'bridge');
  run(s, 'updateEvent', { event: { id: 'g1', prep: ['Jejum desde 22h'] } });
  assert.equal(s.events[0].needsPush, true);
  run(s, 'syncCalendar', { events: [{ id: 'g1', title: 'Exame', start: '2026-12-16T07:30' }] }, 'bridge');
  assert.equal(s.events[0].prep[0].text, 'Jejum desde 22h');
  run(s, 'markSynced', { eventIds: ['g1'] }, 'bridge');
  assert.equal(s.events[0].needsPush, false);
  // depois de levado, o Google devolve a preparação e o "feito" daqui é preservado
  run(s, 'setPrepDone', { eventId: 'g1', prepId: s.events[0].prep[0].id, done: true });
  run(s, 'markSynced', { eventIds: ['g1'] }, 'bridge');
  run(s, 'syncCalendar', { events: [{ id: 'g1', title: 'Exame', start: '2026-12-16T07:30', prep: ['Jejum desde 22h'] }] }, 'bridge');
  assert.equal(s.events[0].prep[0].done, true);
});

test('apagar no painel um evento do Google: some da tela e fica para o Muse', () => {
  const s = seedState();
  run(s, 'syncCalendar', { events: [{ id: 'g1', title: 'Reunião', start: MON }] }, 'bridge');
  run(s, 'deleteEvent', { eventId: 'g1' });
  assert.equal(publicView(s).events.length, 0);
  run(s, 'syncCalendar', { events: [{ id: 'g1', title: 'Reunião', start: MON }] }, 'bridge');
  assert.equal(s.events[0].pendingDelete, true);
  run(s, 'markSynced', { deleted: ['g1'] }, 'bridge');
  assert.equal(s.events.length, 0);
});

test('visão sem PIN não mostra a preparação (pode ser saúde)', () => {
  const s = seedState();
  run(s, 'addEvent', { event: { title: 'Exame', start: MON, person: 'dyanna', prep: ['Jejum'] } });
  const pub = publicView(s).events[0];
  assert.deepEqual(pub.prep, []);
  assert.equal(pub.prepCount, 1);
});

test('migração do estado do pacote original', () => {
  const v1 = { version: 1, routineItems: seedState().routineItems.map(({ createdOn, archivedOn, ...i }) => i), completions: [], events: [{ id: 'e', title: 'X', start: '2026-12-14T21:00:00Z', person: 'familia', source: 'google' }] };
  const s = migrate(v1);
  assert.equal(s.version, 2);
  assert.equal(s.routineItems[0].createdOn, '2026-01-01');
  assert.equal(s.events[0].start, '2026-12-14T18:00');
  assert.deepEqual(s.events[0].prep, []);
});

test('resumo da manhã: hoje, amanhã, preparação e quem leva', () => {
  const s = seedState();
  run(s, 'syncCalendar', { range: { from: '2026-12-13', to: '2026-12-26' }, events: [
    { id: 'g1', title: 'Exame de sangue', start: '2026-12-15T07:30', person: 'dyanna', eventType: 'exame', prep: ['Jejum desde 22h'] },
    { id: 'g2', title: 'Pediatra', start: '2026-12-17T09:00', person: 'judah', eventType: 'consulta' },
  ] }, 'bridge');
  const b = buildBrief(s, { date: MON, forWho: 'dyanna' });
  assert.equal(b.tomorrowEvents[0].prepPending[0].text, 'Jejum desde 22h');
  assert.equal(b.tomorrowEvents[0].mine, true);
  assert.equal(b.ownerQuestions[0].title, 'Pediatra');
  assert.match(b.text, /antes: Jejum desde 22h/);
  assert.match(b.text, /Falta definir quem leva/);
  assert.equal(b.boys.length, 3);
});

test('meta: definir, alcançar e entregar', () => {
  const s = seedState();
  run(s, 'setGoal', { person: 'benjamin', target: 20, reward: 'Escolher o passeio' });
  run(s, 'setCompletion', { itemId: 'benjamin-acordar', date: MON, done: true }, 'public');
  run(s, 'setCompletion', { itemId: 'benjamin-cafe', date: MON, done: true }, 'public');
  run(s, 'deliverGoal', { person: 'benjamin' });
  assert.equal(s.goals.benjamin, undefined);
  assert.equal(s.goalHistory.length, 1);
  assert.throws(() => run(s, 'setGoal', { person: 'benjamin', target: 0, reward: 'x' }), /10 pontos/);
});
