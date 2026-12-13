import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  todayIso, addDays, dowOf, sundayOf, normalizeDateTime, streakOf, eventsOn, eventEndDate,
  goalProgress, needsOwner, effectiveOwner,
} from '../public/js/logic.js';
import { seedState } from '../lib/model.js';

const MON = '2026-12-14';

test('datas em São Paulo, semana de domingo a sábado', () => {
  assert.equal(todayIso(new Date('2026-12-15T02:30:00Z')), '2026-12-14'); // 23h30 em SP
  assert.equal(dowOf(MON), 1);
  assert.equal(sundayOf(MON), '2026-12-13');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('horário com fuso vira hora local de SP (evento das 21h não pula de dia)', () => {
  assert.equal(normalizeDateTime('2026-12-15T00:00:00Z'), '2026-12-14T21:00');
  assert.equal(normalizeDateTime('2026-12-14T09:30:00-03:00'), '2026-12-14T09:30');
  assert.equal(normalizeDateTime('2026-12-14T09:30'), '2026-12-14T09:30');
  assert.equal(normalizeDateTime('2026-12-14'), '2026-12-14');
  assert.equal(normalizeDateTime('amanhã'), null);
});

test('evento de vários dias aparece em cada dia; fim de dia todo é exclusivo', () => {
  const s = seedState();
  s.events.push({ id: 'v', title: 'Viagem', start: '2026-12-14', end: '2026-12-17', allDay: true, person: 'familia', eventType: 'compromisso' });
  assert.equal(eventEndDate(s.events[0]), '2026-12-16');
  assert.equal(eventsOn(s, '2026-12-16').length, 1);
  assert.equal(eventsOn(s, '2026-12-17').length, 0);
});

function completeDay(s, person, date) {
  for (const i of s.routineItems.filter((x) => x.person === person && !x.archivedOn)) {
    s.completions.push({ itemId: i.id, person, date, points: i.points, at: `${date}T10:00:00Z` });
  }
}

test('sequência não quebra no fim de semana nem por hoje em andamento', () => {
  const s = seedState();
  for (const d of ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']) completeDay(s, 'benjamin', d);
  assert.equal(streakOf(s, 'benjamin', MON), 4); // seg ainda em andamento
  completeDay(s, 'benjamin', MON);
  assert.equal(streakOf(s, 'benjamin', MON), 5);
});

test('item novo não zera a sequência já conquistada', () => {
  const s = seedState();
  for (const d of ['2026-12-10', '2026-12-11']) completeDay(s, 'jose', d);
  s.routineItems.push({ id: 'jose-estudo', person: 'jose', title: 'Estudo', icon: 'estudo', days: [1, 2, 3, 4, 5], points: 10, order: 7, createdOn: MON, archivedOn: null });
  assert.equal(streakOf(s, 'jose', MON), 2);
});

test('meta conta só pontos desde que foi definida', () => {
  const s = seedState();
  completeDay(s, 'judah', '2026-12-10');
  s.goals.judah = { target: 100, reward: 'Picolé', since: '2026-12-11T00:00:00Z' };
  completeDay(s, 'judah', '2026-12-11');
  const g = goalProgress(s, 'judah');
  assert.equal(g.points, 70);
  assert.equal(g.remaining, 30);
  assert.equal(g.reached, false);
});

test('quem leva: adulto leva o próprio; menino sem responsável pede definição', () => {
  assert.equal(effectiveOwner({ person: 'dyanna', owner: null }), 'dyanna');
  assert.equal(needsOwner({ person: 'judah', owner: null, eventType: 'consulta' }), true);
  assert.equal(needsOwner({ person: 'judah', owner: 'wellington', eventType: 'consulta' }), false);
  assert.equal(needsOwner({ person: 'judah', owner: null, eventType: 'aniversario' }), false);
  assert.equal(needsOwner({ person: 'familia', owner: null, eventType: 'igreja' }), false);
});
