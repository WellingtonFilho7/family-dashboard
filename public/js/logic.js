// Lógica pura compartilhada entre o servidor (api/) e a tela (public/).
// Sem DOM e sem Node: só funções sobre o estado. Datas sempre em 'YYYY-MM-DD',
// no fuso de São Paulo, para o celular, o iPad e o servidor concordarem sobre "hoje".

export const TZ = 'America/Sao_Paulo';

export const PEOPLE = {
  wellington: { name: 'Wellington' },
  dyanna: { name: 'Dyanna' },
  benjamin: { name: 'Benjamin' },
  jose: { name: 'José' },
  judah: { name: 'Judah' },
  familia: { name: 'Família toda' },
};
export const BOYS = ['benjamin', 'jose', 'judah'];
export const ADULTS = ['wellington', 'dyanna'];
export const TYPES = {
  compromisso: 'Compromisso', consulta: 'Consulta', exame: 'Exame', casa: 'Casa',
  igreja: 'Igreja', aniversario: 'Aniversário', escola: 'Escola',
};
export const ICONS = ['acordar', 'cafe', 'dentes', 'cama', 'roupa', 'chores', 'brincar', 'livro', 'estudo', 'aula', 'banho', 'oracao', 'musica', 'comer', 'dormir', 'generico'];

/* ---------- datas ---------- */

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDate = (s) => typeof s === 'string' && ISO_RE.test(s);

export function todayIso(now = new Date(), tz = TZ) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
function utcNoon(iso) { return new Date(`${iso}T12:00:00Z`); }
export function addDays(iso, n) {
  const d = utcNoon(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function dowOf(iso) { return utcNoon(iso).getUTCDay(); }
export function dayOfMonth(iso) { return Number(iso.slice(8, 10)); }
export function monthIndex(iso) { return Number(iso.slice(5, 7)) - 1; }
export function sundayOf(iso) { return addDays(iso, -dowOf(iso)); }
export const isWeekend = (iso) => dowOf(iso) === 0 || dowOf(iso) === 6;

/**
 * Normaliza o início/fim de um evento para hora local de São Paulo sem fuso:
 * 'YYYY-MM-DD' (dia todo) ou 'YYYY-MM-DDTHH:MM'. Aceita entrada com 'Z' ou offset
 * e converte, para um evento das 21h não cair no dia seguinte.
 */
export function normalizeDateTime(value, tz = TZ) {
  const s = String(value ?? '').trim();
  if (ISO_RE.test(s)) return s;
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(s);
  if (!m) return null;
  if (!m[4]) return `${m[1]}T${m[2]}:${m[3]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/* ---------- rotina e marcações ---------- */

export function isItemActiveOn(item, iso) {
  if (item.createdOn && iso < item.createdOn) return false;
  if (item.archivedOn && iso >= item.archivedOn) return false;
  return item.days.includes(dowOf(iso));
}
export function itemsFor(state, person, iso) {
  return state.routineItems
    .filter((i) => i.person === person && isItemActiveOn(i, iso))
    .sort((a, b) => a.order - b.order);
}
export function currentItems(state, person) {
  return state.routineItems.filter((i) => i.person === person && !i.archivedOn).sort((a, b) => a.order - b.order);
}
export function isDone(state, itemId, iso) {
  return state.completions.some((c) => c.itemId === itemId && c.date === iso);
}
export function dayProgress(state, person, iso) {
  const items = itemsFor(state, person, iso);
  const done = items.filter((i) => isDone(state, i.id, iso)).length;
  return { done, total: items.length, complete: items.length > 0 && done === items.length };
}
export function pointsOf(state, person) {
  return state.completions.filter((c) => c.person === person).reduce((s, c) => s + (c.points ?? 0), 0);
}

/**
 * Sequência de dias completos. Conta só dias em que havia fila para o menino
 * (o fim de semana não quebra), compara cada dia com os itens que existiam
 * naquele dia (item novo não zera o passado) e não deixa hoje, ainda em
 * andamento, quebrar a sequência.
 */
export function streakOf(state, person, today) {
  const firstDay = state.routineItems
    .filter((i) => i.person === person)
    .reduce((min, i) => (i.createdOn && i.createdOn < min ? i.createdOn : min), today);
  let streak = 0;
  let cursor = today;
  for (let guard = 0; guard < 800 && cursor >= firstDay; guard++, cursor = addDays(cursor, -1)) {
    const { total, complete } = dayProgress(state, person, cursor);
    if (total === 0) continue;
    if (complete) streak++;
    else if (cursor !== today) break;
  }
  return streak;
}

export function goalProgress(state, person) {
  const goal = state.goals?.[person];
  if (!goal) return null;
  const points = state.completions
    .filter((c) => c.person === person && c.at >= goal.since)
    .reduce((s, c) => s + (c.points ?? 0), 0);
  return { ...goal, points, remaining: Math.max(0, goal.target - points), reached: points >= goal.target };
}

/* ---------- compromissos ---------- */

export const eventStartDate = (e) => String(e.start).slice(0, 10);
export function eventEndDate(e) {
  const start = eventStartDate(e);
  if (!e.end) return start;
  let end = String(e.end).slice(0, 10);
  // No Google, o fim de um evento de dia todo é exclusivo.
  if (e.allDay || !String(e.end).includes('T')) end = addDays(end, -1);
  if (end < start) return start;
  return end > addDays(start, 31) ? addDays(start, 31) : end;
}
export function eventTime(e) {
  if (e.allDay || !String(e.start).includes('T')) return 'dia todo';
  return String(e.start).slice(11, 16);
}
export const isVisible = (e) => !e.pendingDelete;
export function eventsOn(state, iso) {
  return state.events
    .filter((e) => isVisible(e) && eventStartDate(e) <= iso && iso <= eventEndDate(e))
    .sort((a, b) => {
      const ta = a.allDay || !String(a.start).includes('T') ? '' : String(a.start).slice(11);
      const tb = b.allDay || !String(b.start).includes('T') ? '' : String(b.start).slice(11);
      return ta.localeCompare(tb) || a.title.localeCompare(b.title);
    });
}

/** Quem leva/resolve. Compromisso de um adulto é dele mesmo, salvo indicação. */
export function effectiveOwner(e) {
  if (e.owner) return e.owner;
  if (ADULTS.includes(e.person)) return e.person;
  return null;
}
/** Precisa de alguém para levar: compromisso de menino, sem responsável, que não é aniversário. */
export function needsOwner(e) {
  return BOYS.includes(e.person) && !effectiveOwner(e) && e.eventType !== 'aniversario';
}
export const pendingPrep = (e) => (e.prep ?? []).filter((p) => !p.done);

/** Até quando o retrato do calendário cobre. null = desconhecido. */
export function coveredUntil(state) {
  return state.syncRange?.to ?? null;
}
