// Regras do estado do painel: validação, migração e ações.
// Não sabe nada de HTTP nem de armazenamento; api/ decide quem pode chamar cada ação.
import { randomUUID } from 'node:crypto';
import {
  PEOPLE, BOYS, ADULTS, TYPES, ICONS, TZ,
  todayIso, addDays, isIsoDate, normalizeDateTime, eventStartDate, eventsOn, eventTime,
  effectiveOwner, needsOwner, pendingPrep, dayProgress, isItemActiveOn, isWeekend, dowOf,
} from '../public/js/logic.js';

export const STATE_VERSION = 2;
const SEED_DAY = '2026-01-01';
const LIMITS = { events: 2000, localPending: 200, prepItems: 10, routinePerBoy: 40 };

export class ActionError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
const fail = (msg, status) => { throw new ActionError(msg, status); };

export const newId = (prefix) => `${prefix}-${randomUUID().slice(0, 8)}`;
const has = (obj, key) => obj != null && Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined;
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const MORNING = [
  ['acordar', 'Acordar'], ['cafe', 'Café da manhã'], ['dentes', 'Escovar os dentes'],
  ['cama', 'Ajeitar a cama'], ['roupa', 'Trocar de roupa'], ['chores', 'Chores'], ['brincar', 'Brincar um pouco'],
];

export function seedState() {
  const routineItems = [];
  for (const person of BOYS) {
    MORNING.forEach(([key, title], i) => routineItems.push({
      id: `${person}-${key}`, person, title, icon: key,
      kind: key === 'chores' ? 'chore' : 'rotina',
      days: [1, 2, 3, 4, 5], timeLabel: null, points: 10, order: i,
      createdOn: SEED_DAY, archivedOn: null,
    }));
  }
  return {
    version: STATE_VERSION, routineItems, completions: [], events: [],
    goals: {}, goalHistory: [], syncedAt: null, syncedBy: null, syncRange: null,
    updatedAt: new Date().toISOString(),
  };
}

/** Leva um estado da versão 1 (pacote original) para a atual, sem perder nada. */
export function migrate(state) {
  if (!state || !Array.isArray(state.routineItems)) return seedState();
  state.version = STATE_VERSION;
  state.completions ??= [];
  state.events ??= [];
  state.goals ??= {};
  state.goalHistory ??= [];
  state.syncRange ??= null;
  state.syncedBy ??= null;
  for (const i of state.routineItems) {
    i.createdOn ??= SEED_DAY;
    i.archivedOn ??= null;
  }
  for (const e of state.events) {
    e.owner ??= null;
    e.prep ??= [];
    e.needsPush ??= false;
    e.pendingDelete ??= false;
    e.createdBy ??= e.source === 'google' ? 'google' : 'painel';
    const s = normalizeDateTime(e.start);
    if (s) e.start = s;
  }
  return state;
}

/* ---------- validação ---------- */

export function cleanRoutineItem(input = {}, existing = {}, today = todayIso()) {
  const person = has(input, 'person') ? input.person : existing.person;
  if (!BOYS.includes(person)) fail('menino inválido');
  const title = text(has(input, 'title') ? input.title : existing.title, 80);
  if (!title) fail('o item precisa de um nome');
  const days = has(input, 'days')
    ? [...new Set([].concat(input.days).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
    : existing.days ?? [1, 2, 3, 4, 5];
  if (!days.length) fail('escolha pelo menos um dia');
  const points = has(input, 'points') ? Number(input.points) : existing.points ?? 10;
  return {
    id: existing.id ?? newId(person),
    person,
    title,
    icon: ICONS.includes(input.icon) ? input.icon : existing.icon ?? 'generico',
    kind: has(input, 'kind') ? (input.kind === 'chore' ? 'chore' : 'rotina') : existing.kind ?? 'rotina',
    days,
    timeLabel: has(input, 'timeLabel') ? (text(input.timeLabel, 20) || null) : existing.timeLabel ?? null,
    points: Number.isFinite(points) ? Math.max(0, Math.min(100, Math.round(points))) : 10,
    order: has(input, 'order') && Number.isFinite(Number(input.order)) ? Number(input.order) : existing.order ?? 99,
    createdOn: existing.createdOn ?? today,
    archivedOn: existing.archivedOn ?? null,
  };
}

function cleanPrep(list, existing = []) {
  if (!Array.isArray(list)) fail('prep deve ser uma lista');
  const byId = new Map(existing.map((p) => [p.id, p]));
  const byText = new Map(existing.map((p) => [p.text.toLowerCase(), p]));
  return list.slice(0, LIMITS.prepItems).map((raw) => {
    const item = typeof raw === 'string' ? { text: raw } : raw ?? {};
    const t = text(item.text, 120);
    if (!t) return null;
    const known = byId.get(item.id) ?? byText.get(t.toLowerCase());
    return {
      id: known?.id ?? (typeof item.id === 'string' && item.id ? item.id.slice(0, 40) : newId('prep')),
      text: t,
      done: has(item, 'done') ? Boolean(item.done) : Boolean(known?.done),
    };
  }).filter(Boolean);
}

/** Mescla só os campos enviados sobre o evento existente. */
export function cleanEvent(input = {}, existing = {}) {
  const title = text(has(input, 'title') ? input.title : existing.title, 140);
  if (!title) fail('o compromisso precisa de um nome');
  const start = has(input, 'start') ? normalizeDateTime(input.start) : existing.start;
  if (!start) fail('data de início inválida');
  let end = has(input, 'end') ? (input.end ? normalizeDateTime(input.end) : null) : existing.end ?? null;
  if (has(input, 'end') && input.end && !end) fail('data de fim inválida');
  const allDay = has(input, 'allDay') ? Boolean(input.allDay) : existing.allDay ?? !start.includes('T');
  const pick = (key, allowed, fallback) => {
    if (!has(input, key)) return existing[key] ?? fallback;
    if (input[key] === null && fallback === null) return null;
    if (!allowed.includes(input[key])) fail(`${key} inválido`);
    return input[key];
  };
  return {
    id: existing.id ?? (typeof input.id === 'string' && input.id ? input.id.slice(0, 200) : newId('ev')),
    title,
    start,
    end,
    allDay,
    location: has(input, 'location') ? (text(input.location, 140) || null) : existing.location ?? null,
    person: pick('person', Object.keys(PEOPLE), 'familia'),
    eventType: pick('eventType', Object.keys(TYPES), 'compromisso'),
    owner: pick('owner', ADULTS, null),
    prep: has(input, 'prep') ? cleanPrep(input.prep, existing.prep ?? []) : existing.prep ?? [],
    calendarKey: has(input, 'calendarKey') ? text(input.calendarKey, 30) || null : existing.calendarKey ?? null,
    source: existing.source ?? 'local',
    pendingSync: existing.pendingSync ?? false,
    needsPush: existing.needsPush ?? false,
    pendingDelete: existing.pendingDelete ?? false,
    createdBy: existing.createdBy ?? 'painel',
    updatedAt: new Date().toISOString(),
  };
}

/* ---------- ações ---------- */
// ctx: { actor: 'painel' | 'muse-wellington' | 'muse-dyanna' | 'muse', today: 'YYYY-MM-DD' }

function findEvent(s, id) {
  const e = s.events.find((x) => x.id === id);
  if (!e) fail('compromisso não encontrado', 404);
  return e;
}
function findItem(s, id) {
  const i = s.routineItems.find((x) => x.id === id);
  if (!i) fail('item não encontrado', 404);
  return i;
}

function setCompletion(s, body, ctx) {
  const { itemId, date } = body;
  if (!isIsoDate(date)) fail('data inválida');
  if (ctx.actor === 'painel' && date !== ctx.today && date !== addDays(ctx.today, -1)) {
    fail('só dá para marcar hoje ou ontem');
  }
  const item = findItem(s, itemId);
  if (!isItemActiveOn(item, date)) fail('este item não está na fila desse dia');
  const done = Boolean(body.done);
  const idx = s.completions.findIndex((c) => c.itemId === itemId && c.date === date);
  if (done && idx < 0) {
    s.completions.push({ itemId, person: item.person, date, points: item.points, at: new Date().toISOString() });
  } else if (!done && idx >= 0) {
    s.completions.splice(idx, 1);
  }
  return { itemId, date, done, points: done ? item.points : 0 };
}

function addEvent(s, body, ctx) {
  if (s.events.filter((e) => e.pendingSync).length >= LIMITS.localPending) fail('compromissos demais aguardando sincronizar');
  if (s.events.length >= LIMITS.events) fail('limite de compromissos atingido');
  const event = cleanEvent(body.event ?? {}, {});
  event.id = newId('local');
  event.source = 'local';
  event.pendingSync = true;
  event.createdBy = ctx.actor;
  s.events.push(event);
  return { event };
}

function updateEvent(s, body) {
  const known = findEvent(s, body.event?.id);
  const { id, source, pendingSync, needsPush, pendingDelete, createdBy, ...changes } = body.event;
  const updated = cleanEvent(changes, known);
  // Evento que já está no Google: a mudança precisa ser levada de volta pelo Muse.
  if (updated.source === 'google') updated.needsPush = true;
  Object.assign(known, updated);
  return { event: known };
}

function deleteEvent(s, body) {
  const known = findEvent(s, body.eventId);
  if (known.source === 'local' && known.pendingSync) {
    s.events = s.events.filter((e) => e.id !== known.id);
    return { deleted: known.id };
  }
  // Do Google: some da tela e fica para o Muse apagar lá.
  known.pendingDelete = true;
  known.updatedAt = new Date().toISOString();
  return { pendingDelete: known.id };
}

function setPrepDone(s, body) {
  const e = findEvent(s, body.eventId);
  const p = (e.prep ?? []).find((x) => x.id === body.prepId);
  if (!p) fail('item de preparação não encontrado', 404);
  p.done = Boolean(body.done);
  if (e.source === 'google') e.needsPush = true;
  return { eventId: e.id, prepId: p.id, done: p.done };
}

function addRoutineItem(s, body, ctx) {
  const item = cleanRoutineItem({ ...(body.item ?? {}), id: undefined }, {}, ctx.today);
  if (s.routineItems.filter((i) => i.person === item.person && !i.archivedOn).length >= LIMITS.routinePerBoy) fail('rotina cheia');
  if (!has(body.item, 'order')) {
    item.order = Math.max(-1, ...s.routineItems.filter((i) => i.person === item.person).map((i) => i.order)) + 1;
  }
  s.routineItems.push(item);
  return { item };
}

function updateRoutineItem(s, body, ctx) {
  const known = findItem(s, body.item?.id);
  Object.assign(known, cleanRoutineItem({ ...body.item, person: known.person }, known, ctx.today));
  return { item: known };
}

/** Nova ordem da fila de um menino: recebe todos os itens ativos dele, na ordem desejada. */
function reorderRoutine(s, body) {
  const { person, ids } = body;
  if (!BOYS.includes(person)) fail('menino inválido');
  if (!Array.isArray(ids)) fail('ids deve ser uma lista');
  const active = s.routineItems.filter((i) => i.person === person && !i.archivedOn);
  const given = new Set(ids);
  if (given.size !== ids.length || ids.length !== active.length || active.some((i) => !given.has(i.id))) {
    fail('a rotina mudou enquanto você organizava; abra de novo e tente outra vez', 409);
  }
  ids.forEach((id, index) => { findItem(s, id).order = index; });
  return { person, ids };
}

/** Arquiva em vez de apagar: os pontos e a sequência já conquistados ficam. */
function archiveRoutineItem(s, body, ctx) {
  const known = findItem(s, body.itemId);
  if (known.archivedOn) return { archived: known.id };
  if (known.createdOn >= ctx.today) {
    // Criado hoje por engano: some de vez, junto com marcações de hoje.
    s.routineItems = s.routineItems.filter((i) => i.id !== known.id);
    s.completions = s.completions.filter((c) => c.itemId !== known.id);
    return { removed: known.id };
  }
  known.archivedOn = ctx.today;
  s.completions = s.completions.filter((c) => !(c.itemId === known.id && c.date >= ctx.today));
  return { archived: known.id };
}

function upsertRoutineItem(s, body, ctx) {
  const known = s.routineItems.find((i) => i.id === body.item?.id);
  if (known) return updateRoutineItem(s, body, ctx);
  const item = cleanRoutineItem(body.item ?? {}, {}, ctx.today);
  if (typeof body.item?.id === 'string' && body.item.id) item.id = body.item.id.slice(0, 60);
  if (!has(body.item, 'order')) {
    item.order = Math.max(-1, ...s.routineItems.filter((i) => i.person === item.person).map((i) => i.order)) + 1;
  }
  s.routineItems.push(item);
  return { item };
}

function setGoal(s, body) {
  const { person } = body;
  if (!BOYS.includes(person)) fail('menino inválido');
  const target = Math.round(Number(body.target));
  if (!Number.isFinite(target) || target < 10 || target > 100000) fail('meta deve ser de 10 pontos ou mais');
  const reward = text(body.reward, 80);
  if (!reward) fail('escreva o que a meta vale');
  const keepSince = s.goals[person]?.since;
  s.goals[person] = { target, reward, since: body.restart === false && keepSince ? keepSince : new Date().toISOString() };
  return { goal: s.goals[person] };
}

function deliverGoal(s, body) {
  const goal = s.goals[body.person];
  if (!goal) fail('sem meta definida', 404);
  s.goalHistory.push({ person: body.person, ...goal, deliveredAt: new Date().toISOString() });
  delete s.goals[body.person];
  return { delivered: body.person };
}

function clearGoal(s, body) {
  if (!BOYS.includes(body.person)) fail('menino inválido');
  delete s.goals[body.person];
  return { cleared: body.person };
}

/* ---------- ações exclusivas da ponte do Muse ---------- */

/**
 * Recebe o retrato dos calendários Google. Com `range`, troca só os eventos do
 * Google dentro do período; sem `range`, troca todos. Preserva o que foi definido
 * aqui (pessoa, tipo, quem leva, preparação, marcações) quando o Google não manda.
 */
function syncCalendar(s, body, ctx) {
  const incomingRaw = Array.isArray(body.events) ? body.events : fail('events deve ser uma lista');
  const range = body.range && isIsoDate(body.range.from) && isIsoDate(body.range.to) ? { from: body.range.from, to: body.range.to } : null;
  if (body.range && !range) fail('range inválido: use { from, to } em YYYY-MM-DD');
  const previous = new Map(s.events.map((e) => [e.id, e]));
  const seen = new Set();
  const incoming = [];
  for (const raw of incomingRaw) {
    const id = String(raw.id ?? raw.eventId ?? '');
    if (!id) fail('evento sem id');
    if (seen.has(id)) continue;
    seen.add(id);
    const known = previous.get(id);
    if (known && (known.needsPush || known.pendingDelete)) {
      // Mudança feita aqui ainda não foi levada ao Google: mantém a versão daqui.
      incoming.push(known);
      continue;
    }
    const { source, pendingSync, needsPush, pendingDelete, createdBy, defaults, ...fields } = raw;
    // defaults: palpite do Muse (pessoa, tipo) que só vale na primeira vez que o evento aparece;
    // depois disso, o que foi corrigido no painel prevalece.
    const guess = !known && defaults && typeof defaults === 'object'
      ? Object.fromEntries(['person', 'eventType', 'owner'].filter((k) => has(defaults, k) && !has(fields, k)).map((k) => [k, defaults[k]]))
      : {};
    const event = cleanEvent({ ...guess, ...fields, id }, known ?? { id, source: 'google', createdBy: 'google' });
    event.source = 'google';
    event.pendingSync = false;
    event.needsPush = false;
    event.pendingDelete = false;
    incoming.push(event);
  }
  const inRange = (e) => !range || (eventStartDate(e) >= range.from && eventStartDate(e) <= range.to);
  const kept = s.events.filter((e) => !seen.has(e.id) && !(e.source === 'google' && inRange(e)));
  s.events = [...incoming, ...kept];
  s.syncedAt = new Date().toISOString();
  s.syncedBy = ctx.actor;
  s.syncRange = range;
  return { synced: incoming.length, kept: kept.length, range };
}

/** Upsert vindo da conversa com o Muse. Novo evento nasce local, aguardando ir ao Google. */
function upsertEvent(s, body, ctx) {
  const known = s.events.find((e) => e.id === body.event?.id);
  if (known) {
    const { id, source, pendingSync, needsPush, pendingDelete, createdBy, ...changes } = body.event;
    Object.assign(known, cleanEvent(changes, known));
    return { event: known };
  }
  const event = cleanEvent(body.event ?? {}, {});
  if (body.event?.source === 'google' && body.event?.id) {
    event.source = 'google';
    event.pendingSync = false;
  } else {
    event.id = newId('local');
    event.source = 'local';
    event.pendingSync = true;
  }
  event.createdBy = ctx.actor;
  s.events.push(event);
  return { event };
}

/**
 * Confirma o que o Muse já levou ao Google.
 * - mappings: [{ id, googleId }] troca o id local pelo do Google (preserva pessoa, tipo, quem leva e preparação).
 * - eventIds: [id] limpa pendingSync/needsPush sem trocar id.
 * - deleted: [id] remove eventos já apagados no Google.
 */
function markSynced(s, body) {
  let mapped = 0;
  for (const { id, googleId } of body.mappings ?? []) {
    const local = s.events.find((e) => e.id === id);
    if (!local || !googleId) continue;
    const gid = String(googleId).slice(0, 200);
    const twin = s.events.find((e) => e.id === gid && e !== local);
    if (twin) {
      // A sincronização já trouxe a cópia do Google: leva os dados daqui para ela.
      for (const key of ['person', 'eventType', 'owner', 'prep', 'createdBy']) twin[key] = local[key];
      s.events = s.events.filter((e) => e !== local);
    } else {
      local.id = gid;
      local.source = 'google';
      local.pendingSync = false;
      local.needsPush = false;
    }
    mapped++;
  }
  const ids = new Set(body.eventIds ?? []);
  for (const e of s.events) {
    if (ids.has(e.id)) {
      e.pendingSync = false;
      e.needsPush = false;
      e.source = 'google';
    }
  }
  const deleted = new Set(body.deleted ?? []);
  s.events = s.events.filter((e) => !deleted.has(e.id));
  return { mapped, marked: ids.size, deleted: deleted.size };
}

/** Compatibilidade com o contrato antigo: alterna a marcação. */
function toggleCompletion(s, body, ctx) {
  const done = !s.completions.some((c) => c.itemId === body.itemId && c.date === body.date);
  return setCompletion(s, { ...body, done }, ctx);
}

export const ACTIONS = {
  // quem pode: 'public' (qualquer um com a URL), 'adult' (PIN), 'bridge' (Muse)
  setCompletion: { run: setCompletion, who: ['public', 'adult', 'bridge'] },
  addEvent: { run: addEvent, who: ['adult'] },
  updateEvent: { run: updateEvent, who: ['adult', 'bridge'] },
  deleteEvent: { run: deleteEvent, who: ['adult', 'bridge'] },
  setPrepDone: { run: setPrepDone, who: ['adult', 'bridge'] },
  addRoutineItem: { run: addRoutineItem, who: ['adult'] },
  updateRoutineItem: { run: updateRoutineItem, who: ['adult', 'bridge'] },
  archiveRoutineItem: { run: archiveRoutineItem, who: ['adult', 'bridge'] },
  reorderRoutine: { run: reorderRoutine, who: ['adult', 'bridge'] },
  deleteRoutineItem: { run: archiveRoutineItem, who: ['bridge'] },
  setGoal: { run: setGoal, who: ['adult', 'bridge'] },
  deliverGoal: { run: deliverGoal, who: ['adult', 'bridge'] },
  clearGoal: { run: clearGoal, who: ['adult', 'bridge'] },
  syncCalendar: { run: syncCalendar, who: ['bridge'] },
  upsertEvent: { run: upsertEvent, who: ['bridge'] },
  upsertRoutineItem: { run: upsertRoutineItem, who: ['bridge'] },
  markSynced: { run: markSynced, who: ['bridge'] },
  toggleCompletion: { run: toggleCompletion, who: ['bridge'] },
};

export function applyAction(state, action, body, ctx, role) {
  const def = ACTIONS[action];
  if (!def) fail('ação desconhecida');
  if (!def.who.includes(role)) {
    fail(role === 'public' ? 'desbloqueie os Ajustes com o PIN para fazer isso' : 'ação não permitida', role === 'public' ? 401 : 403);
  }
  return def.run(state, body, { today: todayIso(), ...ctx });
}

/* ---------- visões ---------- */

/** O que qualquer um com a URL vê: sem preparação (pode ser saúde) e sem quem lançou. */
export function publicView(state) {
  return {
    ...state,
    events: state.events
      .filter((e) => !e.pendingDelete)
      .map(({ prep, createdBy, location, ...e }) => ({ ...e, prep: [], prepCount: (prep ?? []).length })),
  };
}

const DOW = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dayLabel = (iso) => `${DOW[dowOf(iso)]}, ${Number(iso.slice(8))} de ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

function briefEvent(e, forWho) {
  const owner = effectiveOwner(e);
  return {
    id: e.id,
    title: e.title,
    time: eventTime(e),
    person: e.person,
    personName: PEOPLE[e.person]?.name ?? 'Família toda',
    eventType: e.eventType,
    typeName: TYPES[e.eventType] ?? 'Compromisso',
    owner,
    ownerName: owner ? PEOPLE[owner].name : null,
    needsOwner: needsOwner(e),
    prepPending: pendingPrep(e).map((p) => ({ id: p.id, text: p.text })),
    location: e.location ?? null,
    mine: Boolean(forWho) && (owner === forWho || e.person === forWho),
  };
}

/**
 * Resumo da manhã para o Muse mandar no WhatsApp. `forWho` destaca o que é
 * de quem vai receber. Devolve dados estruturados e um texto pronto.
 */
export function buildBrief(state, { date = todayIso(), forWho = null, horizon = 7 } = {}) {
  if (!isIsoDate(date)) fail('date inválida');
  if (forWho && !ADULTS.includes(forWho)) fail('for deve ser wellington ou dyanna');
  const tomorrow = addDays(date, 1);
  const today = eventsOn(state, date).map((e) => briefEvent(e, forWho));
  const tom = eventsOn(state, tomorrow).map((e) => briefEvent(e, forWho));
  const ownerQuestions = [];
  const seen = new Set();
  for (let i = 0; i <= horizon; i++) {
    const d = addDays(date, i);
    for (const e of eventsOn(state, d)) {
      if (needsOwner(e) && !seen.has(e.id)) {
        seen.add(e.id);
        ownerQuestions.push({ ...briefEvent(e, forWho), date: d, dayLabel: dayLabel(d) });
      }
    }
  }
  const boys = isWeekend(date) ? [] : BOYS.map((b) => ({ person: b, name: PEOPLE[b].name, ...dayProgress(state, b, date) }));
  const coverage = state.syncRange?.to ?? null;

  const line = (e) => {
    const bits = [`${e.time === 'dia todo' ? 'dia todo' : e.time} ${e.title}`];
    if (e.person !== 'familia') bits.push(`(${e.personName})`);
    if (e.ownerName && e.owner !== e.person) bits.push(`leva: ${e.ownerName}`);
    if (e.needsOwner) bits.push('falta definir quem leva');
    const head = bits.join(' · ');
    let s = `• ${e.mine ? `*${head}*` : head}`;
    if (e.prepPending.length) s += `\n   antes: ${e.prepPending.map((p) => p.text).join('; ')}`;
    return s;
  };
  const parts = [`*Hoje, ${dayLabel(date)}*`];
  parts.push(today.length ? today.map(line).join('\n') : 'Nada marcado.');
  parts.push(`\n*Amanhã, ${dayLabel(tomorrow)}*`);
  parts.push(tom.length ? tom.map(line).join('\n') : 'Nada marcado.');
  if (ownerQuestions.length) {
    parts.push('\n*Falta definir quem leva*');
    parts.push(ownerQuestions.map((e) => `• ${e.dayLabel}, ${e.time}: ${e.title} (${e.personName})`).join('\n'));
  }
  if (boys.length) parts.push(`\nFila da manhã: ${boys.map((b) => `${b.name} ${b.done}/${b.total}`).join(' · ')}`);
  if (!coverage || coverage < tomorrow) parts.push('\n(Calendário ainda não sincronizado até amanhã.)');

  return {
    date, tomorrow, forWho, timezone: TZ,
    today, tomorrowEvents: tom, ownerQuestions, boys,
    coveredUntil: coverage, syncedAt: state.syncedAt,
    text: parts.join('\n'),
  };
}
