/* Semana da Família. Sem login por decisão da família: link não compartilhado,
   noindex, nenhuma camada sensível na visão sem PIN. */
import {
  PEOPLE, BOYS, ADULTS, TYPES, ICONS,
  todayIso, addDays, dowOf, dayOfMonth, monthIndex, sundayOf, isWeekend,
  itemsFor, currentItems, isDone, dayProgress, pointsOf, streakOf, goalProgress,
  eventsOn, eventTime, eventStartDate, effectiveOwner, needsOwner, pendingPrep, coveredUntil,
} from './js/logic.js';

const COLOR = Object.fromEntries(Object.keys(PEOPLE).map((k) => [k, `var(--${k})`]));
const DOW = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const DOW_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const ICON_NAMES = {
  acordar: 'Acordar', cafe: 'Café', dentes: 'Dentes', cama: 'Cama', roupa: 'Roupa', chores: 'Chores', brincar: 'Brincar',
  livro: 'Livro', estudo: 'Estudo', aula: 'Aula', banho: 'Banho', oracao: 'Oração', musica: 'Música', comer: 'Comer', dormir: 'Dormir', generico: 'Outro',
};

/* Imagens em SVG, grandes e reconhecíveis, sem depender de palavra. */
const PICS = {
  acordar: '<circle cx="32" cy="34" r="13" fill="#f59e0b"/><g stroke="#f59e0b" stroke-width="4" stroke-linecap="round"><path d="M32 8v7M12 16l5 5M52 16l-5 5M6 34h7M51 34h7"/></g><path d="M8 56h48" stroke="#0f766e" stroke-width="5" stroke-linecap="round"/>',
  cafe: '<path d="M12 24h34v14a12 12 0 0 1-12 12h-10A12 12 0 0 1 12 38z" fill="#b45309"/><path d="M46 28h4a7 7 0 0 1 0 14h-5" fill="none" stroke="#b45309" stroke-width="4"/><path d="M22 16c0-4 4-4 4-8M34 16c0-4 4-4 4-8" stroke="#94a3b8" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M10 56h40" stroke="#78716c" stroke-width="4" stroke-linecap="round"/>',
  dentes: '<path d="M20 12h24c6 0 10 5 9 11-.8 5-3 8-4 14-1 7-2 15-6 15-5 0-4-10-11-10s-6 10-11 10c-4 0-5-8-6-15-1-6-3-9-4-14-1-6 3-11 9-11z" fill="#e0f2fe" stroke="#0284c7" stroke-width="3"/><path d="M44 8l10 10" stroke="#0f766e" stroke-width="5" stroke-linecap="round"/><path d="M50 6l8 8-4 4-8-8z" fill="#2dd4bf"/>',
  cama: '<path d="M8 44V22" stroke="#6d28d9" stroke-width="6" stroke-linecap="round"/><rect x="8" y="36" width="48" height="10" rx="4" fill="#8b5cf6"/><rect x="12" y="28" width="16" height="10" rx="4" fill="#ede9fe" stroke="#6d28d9" stroke-width="2.5"/><path d="M28 36h28v6H28z" fill="#c4b5fd"/><path d="M12 52v4M52 52v4" stroke="#6d28d9" stroke-width="5" stroke-linecap="round"/>',
  roupa: '<path d="M24 10l-14 10 7 9 5-3v28h20V26l5 3 7-9-14-10a8 8 0 0 1-16 0z" fill="#2563eb"/><path d="M24 10a8 8 0 0 0 16 0" fill="none" stroke="#1e40af" stroke-width="3"/>',
  chores: '<path d="M40 6l6 6-18 22-6-6z" fill="#b45309"/><path d="M22 28l-8 26c8 4 18 4 26 0l-8-20z" fill="#f59e0b"/><path d="M18 44l16 4M20 36l14 4" stroke="#b45309" stroke-width="3" stroke-linecap="round"/>',
  brincar: '<circle cx="32" cy="32" r="24" fill="#fbbf24"/><path d="M32 8a24 24 0 0 0-17 41 30 30 0 0 1 17-41z" fill="#2563eb"/><path d="M32 8a24 24 0 0 1 17 41 30 30 0 0 0-17-41z" fill="#0f766e"/><path d="M15 49a24 24 0 0 0 34 0c-10-6-24-6-34 0z" fill="#f97316"/><circle cx="32" cy="32" r="24" fill="none" stroke="#1f1b17" stroke-opacity=".25" stroke-width="2"/><circle cx="32" cy="26" r="4" fill="#fff"/>',
  livro: '<path d="M32 14c-6-4-14-5-20-3v40c6-2 14-1 20 3 6-4 14-5 20-3V11c-6-2-14-1-20 3z" fill="#0f766e"/><path d="M32 14v40" stroke="#134e4a" stroke-width="3"/><path d="M17 20c4-.8 8-.4 11 1M17 28c4-.8 8-.4 11 1M36 21c3-1.4 7-1.8 11-1M36 29c3-1.4 7-1.8 11-1" stroke="#ccfbf1" stroke-width="3" stroke-linecap="round"/>',
  estudo: '<rect x="12" y="10" width="40" height="44" rx="5" fill="#fbbf24"/><path d="M20 22h24M20 32h24M20 42h14" stroke="#92400e" stroke-width="4" stroke-linecap="round"/>',
  aula: '<rect x="8" y="14" width="48" height="34" rx="5" fill="#292524"/><path d="M27 24l14 7-14 7z" fill="#2dd4bf"/><path d="M24 56h16" stroke="#292524" stroke-width="5" stroke-linecap="round"/>',
  banho: '<path d="M32 6v10" stroke="#0284c7" stroke-width="5" stroke-linecap="round"/><path d="M16 22a16 10 0 0 1 32 0z" fill="#38bdf8"/><g stroke="#0284c7" stroke-width="4" stroke-linecap="round"><path d="M20 32v6M32 34v6M44 32v6M26 46v6M38 46v6"/></g>',
  oracao: '<path d="M32 8c4 10 4 20 0 30-4-10-4-20 0-30z" fill="#f59e0b"/><path d="M18 56c6-8 22-8 28 0-6 3-22 3-28 0z" fill="#b45309"/>',
  musica: '<path d="M26 50V16l24-6v32" fill="none" stroke="#be185d" stroke-width="5" stroke-linejoin="round"/><circle cx="19" cy="50" r="8" fill="#be185d"/><circle cx="43" cy="42" r="8" fill="#be185d"/>',
  comer: '<circle cx="32" cy="34" r="20" fill="#e7e5e4" stroke="#a8a29e" stroke-width="3"/><circle cx="32" cy="34" r="11" fill="#f59e0b"/><path d="M10 12v14M6 12v8a4 4 0 0 0 8 0v-8" stroke="#78716c" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  dormir: '<path d="M44 8a24 24 0 1 0 12 32A26 26 0 0 1 44 8z" fill="#6d28d9"/><circle cx="50" cy="14" r="3" fill="#fbbf24"/><circle cx="56" cy="26" r="2.4" fill="#fbbf24"/>',
  generico: '<circle cx="32" cy="32" r="20" fill="none" stroke="#78716c" stroke-width="5"/><path d="M32 20v12l8 6" stroke="#78716c" stroke-width="5" fill="none" stroke-linecap="round"/>',
};
const pic = (icon) => `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${PICS[icon] ?? PICS.generico}</svg>`;
const NAV_ICONS = {
  hoje: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2"/></svg>',
  meninos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5S14.7 16.4 15.5 20"/><circle cx="17.5" cy="9" r="2.8"/><path d="M16 14.7c2.8.2 4.9 2 5.5 5.3"/></svg>',
  ajustes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.4"/><circle cx="10" cy="17" r="2.4"/></svg>',
};
const CHECK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6.5"/></svg>';
const SYNC_ICON = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M13 5.5A5.5 5.5 0 0 0 3.2 4M3 10.5A5.5 5.5 0 0 0 12.8 12"/><path d="M3 1.5V4h2.5M13 14.5V12h-2.5"/></svg>';

/* ---------- estado da tela ---------- */

const store = {
  get pin() { return localStorage.getItem('painel-pin') ?? ''; },
  set pin(v) { v ? localStorage.setItem('painel-pin', v) : localStorage.removeItem('painel-pin'); },
  get casa() { return localStorage.getItem('painel-casa') === '1'; },
  set casa(v) { v ? localStorage.setItem('painel-casa', '1') : localStorage.removeItem('painel-casa'); },
};

let state = null;
let adult = false;
let view = 'hoje';
let boy = 'benjamin';
let weekOffset = 0;
let reordering = null; // menino cuja fila está sendo reorganizada (só com PIN)
let casa = store.casa || new URLSearchParams(location.search).has('casa');
const pendingMarks = new Map(); // itemId|date -> done, enquanto o servidor não confirma
let popKey = null;

const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const today = () => todayIso();
const dateLabel = (iso) => `${cap(DOW[dowOf(iso)])}, ${dayOfMonth(iso)} de ${MONTHS[monthIndex(iso)]}`;
const shortDate = (iso) => `${dayOfMonth(iso)}/${String(monthIndex(iso) + 1).padStart(2, '0')}`;

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ---------- servidor ---------- */

function headers() {
  const h = { 'Content-Type': 'application/json' };
  if (store.pin) h['x-painel-pin'] = store.pin;
  return h;
}

function applyPendingMarks() {
  for (const [key, done] of pendingMarks) {
    const [itemId, date] = key.split('|');
    const idx = state.completions.findIndex((c) => c.itemId === itemId && c.date === date);
    const item = state.routineItems.find((i) => i.id === itemId);
    if (done && idx < 0 && item) state.completions.push({ itemId, person: item.person, date, points: item.points, at: new Date().toISOString() });
    if (!done && idx >= 0) state.completions.splice(idx, 1);
  }
}

async function receive(res) {
  const data = await res.json().catch(() => ({ ok: false, error: 'resposta inválida' }));
  if (data.pinRejected) {
    store.pin = '';
    adult = false;
    throw new Error('PIN incorreto. Desbloqueie de novo em Ajustes.');
  }
  if (!data.ok) throw new Error(data.error ?? 'algo deu errado');
  state = data.state;
  adult = Boolean(data.adult);
  applyPendingMarks();
  return data;
}

async function api(action, payload = {}) {
  const res = await fetch('/api/state', { method: 'POST', headers: headers(), body: JSON.stringify({ action, ...payload }) });
  return (await receive(res)).result;
}

async function load() {
  await receive(await fetch('/api/state', { headers: headers(), cache: 'no-store' }));
  render();
}

/* ---------- peças ---------- */

function personChip(key) {
  const p = PEOPLE[key] ?? PEOPLE.familia;
  return `<span class="person-chip" style="--c:${COLOR[key] ?? COLOR.familia}"><span class="dot" aria-hidden="true"></span>${p.name}</span>`;
}

function prepList(e, { interactive }) {
  const items = e.prep ?? [];
  if (!items.length) return '';
  return `<ul class="prep" aria-label="Antes de ir">${items.map((p) => `
    <li><label class="${p.done ? 'done' : ''}">
      <input type="checkbox" data-act="prep" data-event="${esc(e.id)}" data-prep="${esc(p.id)}" ${p.done ? 'checked' : ''} ${interactive ? '' : 'disabled'}>
      <span>${esc(p.text)}</span></label></li>`).join('')}</ul>`;
}

/** showPrep: 'all' mostra a lista de preparação; 'count' mostra só um aviso. */
function eventHtml(e, { showPrep = 'count' } = {}) {
  const owner = effectiveOwner(e);
  const tag = adult ? 'button' : 'div';
  const prepLeft = pendingPrep(e).length;
  return `<${tag} class="event" ${adult ? `data-act="edit-event" data-id="${esc(e.id)}" type="button"` : ''}>
    <span class="bar" style="background:${COLOR[e.person] ?? COLOR.familia}" aria-hidden="true"></span>
    <span class="when">${esc(eventTime(e))}</span>
    <span class="body">
      <span class="what">${esc(e.title)}</span>
      <span class="meta">
        ${personChip(e.person)}
        <span>${esc(TYPES[e.eventType] ?? 'Compromisso')}</span>
        ${owner && owner !== e.person ? `<span class="owner">leva: ${PEOPLE[owner].name}</span>` : ''}
        ${needsOwner(e) ? '<span class="flag">falta definir quem leva</span>' : ''}
        ${e.location ? `<span>${esc(e.location)}</span>` : ''}
        ${e.pendingSync ? `<span class="pending">${SYNC_ICON} aguardando sincronizar</span>` : ''}
        ${e.needsPush ? `<span class="pending">${SYNC_ICON} mudança aguardando o Muse</span>` : ''}
        ${showPrep === 'count' && prepLeft ? `<span class="prep-count">antes de ir: ${prepLeft}</span>` : ''}
        ${!adult && e.prepCount ? '<span class="prep-count">tem preparação</span>' : ''}
      </span>
    </span>
  </${tag}>${showPrep === 'all' ? prepList(e, { interactive: adult }) : ''}`;
}

function dayCard(iso, tag) {
  const events = eventsOn(state, iso);
  return `<section class="day-card ${tag === 'Hoje' ? 'today' : ''}" aria-label="${tag}, ${dateLabel(iso)}">
    <div class="day-head">
      <span class="dnum">${dayOfMonth(iso)}</span>
      <span class="dow">${cap(DOW[dowOf(iso)])}</span>
      <span class="tag">${tag}</span>
    </div>
    ${events.length ? events.map((e) => eventHtml(e, { showPrep: 'all' })).join('') : '<p class="empty">Nada marcado.</p>'}
  </section>`;
}

function boysTodaySummary() {
  const d = today();
  if (isWeekend(d)) return '';
  return `<div class="boys-summary" aria-label="Fila da manhã hoje">${BOYS.map((b) => {
    const { done, total } = dayProgress(state, b, d);
    return `<span>${personChip(b)} <span class="count">${done} de ${total}${total && done === total ? ' ✓' : ''}</span></span>`;
  }).join('')}</div>`;
}

function syncLine() {
  if (!state.syncedAt) return 'calendários ainda não sincronizados';
  const d = new Date(state.syncedAt);
  return `calendários de ${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'numeric' })}, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

function viewHoje() {
  const t = today();
  const sunday = addDays(sundayOf(t), weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
  const until = coveredUntil(state);
  const past = days.filter((d) => d < t);
  const rest = days.filter((d) => d >= t);

  const weekDay = (d) => {
    const events = eventsOn(state, d);
    const beyond = until && d > until && d >= t;
    return `<div class="week-day ${d < t ? 'past' : ''} ${d === t ? 'is-today' : ''} ${events.length ? '' : 'is-empty'}">
      <div class="wd-date"><span class="dow">${DOW_SHORT[dowOf(d)]}</span> <span class="dnum">${dayOfMonth(d)}</span></div>
      <div>${events.length ? events.map((e) => eventHtml(e)).join('') : `<span class="empty-inline">${beyond ? 'fora do período sincronizado' : 'livre'}</span>`}</div>
    </div>`;
  };

  return `
  <h1>${dateLabel(t)}</h1>
  <div class="duo">${dayCard(t, 'Hoje')}${dayCard(addDays(t, 1), 'Amanhã')}</div>
  ${boysTodaySummary()}
  <div class="row-actions">
    ${adult ? '<button class="btn small" data-act="new-event" type="button">+ Novo compromisso</button>' : ''}
  </div>
  <div class="week-nav">
    <h2>Semana de ${dayOfMonth(sunday)} de ${MONTHS[monthIndex(sunday)]}</h2>
    <span class="spacer"></span>
    <button class="btn small" data-act="week-prev" type="button" aria-label="Semana anterior">‹</button>
    ${weekOffset !== 0 ? '<button class="btn small" data-act="week-now" type="button">Esta semana</button>' : ''}
    <button class="btn small" data-act="week-next" type="button" aria-label="Próxima semana">›</button>
  </div>
  ${until ? `<p class="hint">Calendário sincronizado até ${shortDate(until)}.</p>` : ''}
  ${past.length && weekOffset === 0
    ? `<details class="past-days"><summary>Dias que já passaram (${past.length})</summary>${past.map(weekDay).join('')}</details>`
    : past.map(weekDay).join('')}
  ${rest.map(weekDay).join('')}`;
}

/* ---------- meninos ---------- */

function taskButton(item, iso, person) {
  const done = isDone(state, item.id, iso);
  const key = `${item.id}|${iso}`;
  return `<button type="button" class="task ${done ? 'done' : ''} ${popKey === key ? 'pop' : ''}"
    style="--c:${COLOR[person]}" data-act="mark" data-id="${esc(item.id)}" data-date="${iso}"
    aria-pressed="${done}">
    <span class="pic">${pic(item.icon)}</span>
    <span class="label-wrap"><span class="label">${esc(item.title)}</span>
    ${item.timeLabel ? `<span class="sub">${esc(item.timeLabel)}</span>` : ''}</span>
    <span class="pts" aria-hidden="true">${done ? `+${item.points}` : ''}</span>
    <span class="check" aria-hidden="true">${CHECK}</span>
  </button>`;
}

function judahTile(item, iso) {
  const done = isDone(state, item.id, iso);
  const key = `${item.id}|${iso}`;
  return `<button type="button" class="judah-tile ${done ? 'done' : ''} ${popKey === key ? 'pop' : ''}"
    data-act="mark" data-id="${esc(item.id)}" data-date="${iso}" aria-pressed="${done}">
    ${pic(item.icon)}
    <span class="label">${esc(item.title)}</span>
    <span class="badge" aria-hidden="true">${done ? `✓ +${item.points}` : ''}</span>
  </button>`;
}

function goalLine(person, { started }) {
  const g = goalProgress(state, person);
  if (!g || (!started && g.points === 0)) return '';
  const pct = Math.min(100, Math.round((g.points / g.target) * 100));
  return `<div class="goal" style="--c:${COLOR[person]}">
    <div class="goal-text">${g.reached
      ? `<strong>Meta alcançada!</strong> ${esc(g.reward)}`
      : `Faltam <strong>${g.remaining}</strong> pontos para: ${esc(g.reward)}`}</div>
    <div class="goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${g.target}" aria-valuenow="${Math.min(g.points, g.target)}" aria-label="Meta de ${PEOPLE[person].name}"><span style="width:${pct}%"></span></div>
  </div>`;
}

function boySection(person, iso, { compact = false } = {}) {
  const items = itemsFor(state, person, iso);
  const { done, total, complete } = dayProgress(state, person, iso);
  const weekend = isWeekend(iso);
  const streak = streakOf(state, person, iso);
  const points = pointsOf(state, person);
  const list = person === 'judah'
    ? `<div class="judah-grid">${items.map((i) => judahTile(i, iso)).join('')}</div>`
    : `<div class="task-list" style="--n:${items.length}">${items.map((i) => taskButton(i, iso, person)).join('')}</div>`;
  // Nada de placar zerado antes da ação: números só aparecem depois que existe conquista.
  const extras = [
    streak > 0 ? `${streak} dia${streak === 1 ? '' : 's'} seguidos` : '',
    points > 0 && !compact ? `${points} pontos` : '',
  ].filter(Boolean).join(' · ');
  return `
    <div class="boy-head">
      ${weekend || total === 0 ? '' : `<span class="progress">${done} de ${total}</span>`}
      ${extras ? `<span class="streak">${extras}</span>` : ''}
    </div>
    ${weekend || total === 0
      ? `<p class="weekend-note">${weekend ? 'Fim de semana livre. A fila da manhã volta na segunda.' : 'Sem fila hoje.'}</p>`
      : list}
    ${complete ? `<p class="celebrate" style="--c:${COLOR[person]}">Dia completo, ${PEOPLE[person].name}!</p>` : ''}
    ${goalLine(person, { started: done > 0 })}`;
}

function viewMeninos() {
  const t = today();
  return `
  <h1>Meninos</h1>
  <div class="boys-tabs" role="group" aria-label="Escolher menino">
    ${BOYS.map((b) => `<button type="button" class="boy-tab" style="--c:${COLOR[b]}" data-act="boy" data-boy="${b}" aria-pressed="${boy === b}"><span class="dot" aria-hidden="true"></span>${PEOPLE[b].name}</button>`).join('')}
  </div>
  <section class="boy-panel" style="--c:${COLOR[boy]}" aria-label="${PEOPLE[boy].name}">
    ${boySection(boy, t)}
  </section>`;
}

/* ---------- ajustes ---------- */

function viewAjustes() {
  const lock = adult
    ? `<div class="card">
        <h2>Este aparelho está desbloqueado</h2>
        <p class="hint">Dá para criar e corrigir compromissos, rotina e metas. Bloqueie no iPad da casa.</p>
        <button class="btn" data-act="lock" type="button">Bloquear este aparelho</button>
      </div>`
    : `<form class="card" id="pin-form">
        <h2>Desbloquear para adultos</h2>
        <p class="hint">Os meninos marcam a fila sem PIN. Compromissos, rotina, metas e a preparação dos compromissos pedem o PIN, uma vez por aparelho.</p>
        <div class="field"><label for="pin">PIN</label>
          <input id="pin" name="pin" type="password" inputmode="text" autocomplete="current-password" required></div>
        <button class="btn primary" type="submit">Desbloquear</button>
      </form>`;

  const routine = BOYS.map((b) => {
    const items = currentItems(state, b);
    const sorting = adult && reordering === b;
    const row = (i) => `
        <div class="routine-row" data-id="${esc(i.id)}">
          <span class="pic">${pic(i.icon)}</span>
          <div class="grow"><strong>${esc(i.title)}</strong>
            <div class="sub">${i.days.map((d) => DOW_SHORT[d]).join(', ')} · ${i.points} pontos${i.timeLabel ? ` · ${esc(i.timeLabel)}` : ''}</div></div>
          ${sorting
            ? `<span class="move-btns">
                <button class="btn small icon" type="button" data-act="move-up" aria-label="Subir ${esc(i.title)}">↑</button>
                <button class="btn small icon" type="button" data-act="move-down" aria-label="Descer ${esc(i.title)}">↓</button>
              </span>`
            : adult ? `<button class="btn small" type="button" data-act="edit-item" data-id="${esc(i.id)}">Editar</button>` : ''}
        </div>`;
    return `<section class="card routine" style="--c:${COLOR[b]}">
      <h3>${personChip(b)}</h3>
      ${sorting ? '<p class="hint">Arraste para mudar a ordem, ou use as setas.</p>' : ''}
      <div class="routine-list ${sorting ? 'reordering' : ''}" data-boy="${b}">
        ${items.map(row).join('') || '<p class="empty">Nenhum item.</p>'}
      </div>
      ${sorting
        ? `<div class="row-actions">
            <button class="btn primary small" type="button" data-act="reorder-done" data-boy="${b}">Pronto</button>
            <button class="btn small" type="button" data-act="reorder-cancel">Cancelar</button>
          </div>`
        : adult ? `<button class="btn small" type="button" data-act="new-item" data-boy="${b}">+ Item para ${PEOPLE[b].name}</button>
            ${items.length > 1 ? '<p class="hint small-hint">Para mudar a ordem, segure um item por dois segundos.</p>' : ''}` : ''}
    </section>`;
  }).join('');

  const goals = BOYS.map((b) => {
    const g = goalProgress(state, b);
    return `<form class="goal-form" data-boy="${b}" style="--c:${COLOR[b]}">
      <h3>${personChip(b)}</h3>
      ${g ? `<p class="hint">${g.points} de ${g.target} pontos para: <strong>${esc(g.reward)}</strong>${g.reached ? ' (alcançada)' : ''}</p>` : ''}
      ${g?.reached ? `<button class="btn primary small" type="button" data-act="deliver-goal" data-boy="${b}">Entregue! Começar outra</button>` : ''}
      ${adult ? `
        <div class="field-row goal-row">
          <div class="field"><label for="goal-target-${b}">Pontos</label><input id="goal-target-${b}" name="target" type="number" min="10" step="10" value="${g?.target ?? 200}" required></div>
          <div class="field"><label for="goal-reward-${b}">Vale</label><input id="goal-reward-${b}" name="reward" maxlength="80" placeholder="Passeio de sábado" value="${esc(g?.reward ?? '')}" required></div>
        </div>
        <div class="row-actions">
          <button class="btn small" type="submit">${g ? 'Mudar meta' : 'Definir meta'}</button>
          ${g ? `<button class="btn small" type="button" data-act="clear-goal" data-boy="${b}">Tirar meta</button>` : ''}
        </div>` : ''}
    </form>`;
  }).join('');

  return `
  <h1>Ajustes</h1>
  <p class="lede">A semana se monta conversando com o Muse. Aqui é para corrigir o que estiver fora do lugar.</p>
  ${lock}
  <div class="card">
    <h2>Tela da casa</h2>
    <p class="hint">Para o iPad deitado. Os três meninos lado a lado, sem navegação. Este aparelho passa a abrir sempre nela; para sair, segure “sair” por dois segundos.</p>
    <button class="btn primary" data-act="casa" type="button">Usar este aparelho como tela da casa</button>
  </div>
  <div class="card">
    <h2>Atualizar</h2>
    <p class="hint">${esc(cap(syncLine()))}${coveredUntil(state) ? `, cobrindo até ${shortDate(coveredUntil(state))}` : ''}. O Muse atualiza os calendários toda manhã e quando vocês pedirem.</p>
    <button class="btn" data-act="refresh" type="button">Recarregar agora</button>
  </div>
  <h2>Rotina</h2>
  ${routine}
  <h2>Metas de pontos</h2>
  <p class="hint">Opcional. A meta aparece para o menino só depois que ele marca algo, nunca como placar zerado.</p>
  <div class="card">${goals}</div>
  <div class="card">
    <h2>Instalar como app</h2>
    <p class="hint">No iPad e no celular: abra o link no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>
  </div>`;
}

/* ---------- tela da casa ---------- */

function viewCasa() {
  const t = today();
  const sunday = sundayOf(t);
  const events = eventsOn(state, t);
  return `<div class="casa">
    <header class="casa-head">
      <span class="dow">${cap(DOW[dowOf(t)])}</span>
      <span class="date">${dayOfMonth(t)} de ${MONTHS[monthIndex(t)]}</span>
      <div class="casa-events">${events.slice(0, 4).map((e) => `<span>${personChip(e.person)} <strong>${esc(e.title)}</strong> <span class="muted">${esc(eventTime(e))}</span></span>`).join('')}</div>
      <button class="exit" data-hold="exit-casa" type="button" aria-label="Sair da tela da casa (segure)">sair</button>
    </header>
    <div class="casa-boys">
      ${BOYS.map((b) => `<section class="casa-boy ${b === 'judah' ? 'is-judah' : ''}" style="--c:${COLOR[b]}" aria-label="${PEOPLE[b].name}">
        <h2>${PEOPLE[b].name}</h2>
        ${boySection(b, t, { compact: true })}
      </section>`).join('')}
    </div>
    <div class="casa-week" aria-label="Semana de domingo a sábado">
      ${Array.from({ length: 7 }, (_, i) => addDays(sunday, i)).map((d) => {
        const evs = eventsOn(state, d);
        return `<div class="wd ${d === t ? 'is-today' : ''} ${d < t ? 'past' : ''}">
          <div class="dow">${DOW_SHORT[dowOf(d)]} ${dayOfMonth(d)}</div>
          ${evs.slice(0, 3).map((e) => `<div class="what" style="--c:${COLOR[e.person] ?? COLOR.familia}"><span class="dot" aria-hidden="true"></span><span>${esc(e.title)}</span></div>`).join('')}
          ${evs.length > 3 ? `<div class="what more">+${evs.length - 3}</div>` : ''}
          ${evs.length ? '' : '<div class="what free">livre</div>'}
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

/* ---------- diálogos ---------- */

const dialog = document.getElementById('sheet');

function openSheet(html, onSubmit) {
  dialog.innerHTML = html;
  dialog.showModal();
  const form = dialog.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitter = e.submitter;
    if (submitter?.value === 'cancel') { dialog.close(); return; }
    form.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    try {
      const msg = await onSubmit(new FormData(form), submitter?.value ?? 'save', form);
      if (msg === false) { form.querySelectorAll('button').forEach((b) => { b.disabled = false; }); return; }
      dialog.close();
      if (msg) toast(msg);
      render();
    } catch (err) {
      form.querySelectorAll('button').forEach((b) => { b.disabled = false; });
      toast(err.message);
    }
  });
}

const options = (entries, selected) => entries.map(([k, label]) => `<option value="${k}" ${k === selected ? 'selected' : ''}>${esc(label)}</option>`).join('');

function confirmStep(form, button, label) {
  if (button.dataset.armed === '1') return true;
  button.dataset.armed = '1';
  button.textContent = label;
  return false;
}

function eventSheet(e) {
  const isNew = !e;
  e ??= { title: '', start: today(), person: 'familia', eventType: 'compromisso', owner: null, prep: [] };
  const date = eventStartDate(e);
  const time = String(e.start).includes('T') ? String(e.start).slice(11, 16) : '';
  const allDay = !isNew && !time;
  openSheet(`<form method="dialog" class="sheet-form">
    <h2>${isNew ? 'Novo compromisso' : 'Compromisso'}</h2>
    <div class="field"><label for="ev-title">O que é</label>
      <input id="ev-title" name="title" required maxlength="140" value="${esc(e.title)}" placeholder="Pediatra do Judah, exame, reunião da escola…"></div>
    <div class="field-row when">
      <div class="field"><label for="ev-date">Dia</label><input id="ev-date" name="date" type="date" required value="${date}"></div>
      <div class="field"><label for="ev-time">Hora</label><input id="ev-time" name="time" type="time" value="${time}" ${allDay ? 'disabled' : ''}></div>
    </div>
    <label class="check"><input type="checkbox" name="allDay" id="ev-allday" ${allDay ? 'checked' : ''}> O dia todo, sem hora</label>
    <div class="field-row">
      <div class="field"><label for="ev-person">De quem é</label>
        <select id="ev-person" name="person">${options(Object.entries(PEOPLE).map(([k, p]) => [k, p.name]), e.person)}</select></div>
      <div class="field"><label for="ev-type">Tipo</label>
        <select id="ev-type" name="eventType">${options(Object.entries(TYPES), e.eventType)}</select></div>
    </div>
    <div class="field"><label for="ev-owner">Quem leva ou resolve</label>
      <select id="ev-owner" name="owner">${options([['', 'Ainda não definido'], ...ADULTS.map((a) => [a, PEOPLE[a].name])], e.owner ?? '')}</select></div>
    <div class="field"><label for="ev-prep">Antes de ir (um por linha)</label>
      <textarea id="ev-prep" name="prep" rows="3" placeholder="Exemplo:&#10;Jejum desde as 22h&#10;Levar pedido médico">${esc((e.prep ?? []).map((p) => p.text).join('\n'))}</textarea></div>
    <p class="hint">${isNew ? 'Fica no painel como “aguardando sincronizar” até o Muse levar para o Google Calendar.' : e.source === 'google' ? 'Veio do Google. A mudança fica aqui na hora e o Muse leva para o Google depois.' : 'Ainda aguardando o Muse levar para o Google.'}</p>
    <div class="sheet-actions">
      <button class="btn primary" value="save">Salvar</button>
      <button class="btn" value="cancel" formnovalidate>Cancelar</button>
      ${isNew ? '' : '<button class="btn danger push" value="delete" formnovalidate>Remover</button>'}
    </div>
  </form>`, async (fd, act, form) => {
    if (act === 'delete') {
      if (!confirmStep(form, form.querySelector('[value=delete]'), 'Confirmar remoção')) return false;
      await api('deleteEvent', { eventId: e.id });
      return 'Compromisso removido.';
    }
    const known = new Map((e.prep ?? []).map((p) => [p.text.toLowerCase(), p]));
    const prep = String(fd.get('prep') ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
      .map((t) => ({ text: t, ...(known.get(t.toLowerCase()) ? { id: known.get(t.toLowerCase()).id, done: known.get(t.toLowerCase()).done } : {}) }));
    const t = fd.get('allDay') ? '' : fd.get('time');
    const event = {
      title: fd.get('title'),
      start: t ? `${fd.get('date')}T${t}` : fd.get('date'),
      allDay: !t,
      person: fd.get('person'),
      eventType: fd.get('eventType'),
      owner: fd.get('owner') || null,
      prep,
    };
    if (!isNew && eventStartDate(e) === fd.get('date') && e.end && !t === Boolean(e.allDay)) event.end = e.end;
    else if (!isNew) event.end = null;
    if (isNew) await api('addEvent', { event });
    else await api('updateEvent', { event: { ...event, id: e.id } });
    return isNew ? 'Compromisso adicionado à semana.' : 'Compromisso atualizado.';
  });
  const allDayBox = dialog.querySelector('#ev-allday');
  const timeInput = dialog.querySelector('#ev-time');
  allDayBox.addEventListener('change', () => {
    timeInput.disabled = allDayBox.checked;
    if (!allDayBox.checked) timeInput.focus();
  });
}

function itemSheet(item, person) {
  const isNew = !item;
  item ??= { person, title: '', icon: 'generico', days: [1, 2, 3, 4, 5], points: 10, timeLabel: '' };
  openSheet(`<form method="dialog" class="sheet-form">
    <h2>${isNew ? `Novo item para ${PEOPLE[item.person].name}` : `Item de ${PEOPLE[item.person].name}`}</h2>
    <div class="field"><label for="it-title">Item</label>
      <input id="it-title" name="title" required maxlength="80" value="${esc(item.title)}" placeholder="Estudo, banho…"></div>
    <fieldset class="field"><legend>Imagem</legend>
      <div class="icon-pick">${ICONS.map((k) => `<label title="${ICON_NAMES[k]}"><input type="radio" name="icon" value="${k}" ${k === item.icon ? 'checked' : ''}>${pic(k)}<span>${ICON_NAMES[k]}</span></label>`).join('')}</div>
    </fieldset>
    <fieldset class="field"><legend>Dias</legend>
      <div class="days-pick">${DOW_SHORT.map((d, i) => `<label><input type="checkbox" name="days" value="${i}" ${item.days.includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div>
    </fieldset>
    <div class="field-row">
      <div class="field"><label for="it-points">Pontos</label><input id="it-points" name="points" type="number" min="0" max="100" step="5" value="${item.points}"></div>
      <div class="field"><label for="it-time">Horário (opcional)</label><input id="it-time" name="timeLabel" maxlength="20" value="${esc(item.timeLabel ?? '')}" placeholder="7h"></div>
    </div>
    ${isNew ? '' : '<p class="hint">Remover tira o item da fila a partir de hoje. Os pontos e a sequência que ele já deu ficam.</p>'}
    <div class="sheet-actions">
      <button class="btn primary" value="save">Salvar</button>
      <button class="btn" value="cancel" formnovalidate>Cancelar</button>
      ${isNew ? '' : '<button class="btn danger push" value="delete" formnovalidate>Remover</button>'}
    </div>
  </form>`, async (fd, act, form) => {
    if (act === 'delete') {
      if (!confirmStep(form, form.querySelector('[value=delete]'), 'Confirmar remoção')) return false;
      await api('archiveRoutineItem', { itemId: item.id });
      return 'Item tirado da rotina.';
    }
    const payload = {
      title: fd.get('title'), icon: fd.get('icon'), days: fd.getAll('days').map(Number),
      points: Number(fd.get('points')), timeLabel: fd.get('timeLabel'), person: item.person,
    };
    if (!payload.days.length) throw new Error('Escolha pelo menos um dia.');
    if (isNew) await api('addRoutineItem', { item: payload });
    else await api('updateRoutineItem', { item: { ...payload, id: item.id } });
    return isNew ? 'Item adicionado.' : 'Item atualizado.';
  });
}

/* ---------- desenho ---------- */

function render() {
  if (!state) return;
  if (dialog.open) return; // não apaga o que está sendo editado
  document.body.classList.toggle('is-casa', casa);
  if (casa) {
    app.innerHTML = viewCasa();
  } else {
    app.innerHTML = `
    <div class="shell">
      <div class="topbar"><span class="brand">Semana da Família</span><span class="sync">${esc(syncLine())}</span></div>
      <main>${view === 'hoje' ? viewHoje() : view === 'meninos' ? viewMeninos() : viewAjustes()}</main>
    </div>
    <nav class="bottom-nav" aria-label="Navegação principal"><div class="inner">
      ${[['hoje', 'Hoje'], ['meninos', 'Meninos'], ['ajustes', 'Ajustes']].map(([k, label]) => `
        <button type="button" data-act="nav" data-view="${k}" ${view === k ? 'aria-current="page"' : ''}>${NAV_ICONS[k]}<span>${label}</span></button>`).join('')}
    </div></nav>`;
    bindForms();
  }
  popKey = null;
}

function bindForms() {
  document.getElementById('pin-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = new FormData(e.target).get('pin');
    store.pin = String(pin);
    try {
      await load();
      if (!adult) { store.pin = ''; toast('Sem PIN configurado no servidor.'); return; }
      toast('Aparelho desbloqueado.');
    } catch (err) { toast(err.message); render(); }
  });
  document.querySelectorAll('form.goal-form').forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    try {
      await api('setGoal', { person: form.dataset.boy, target: Number(fd.get('target')), reward: fd.get('reward') });
      toast('Meta definida.');
      render();
    } catch (err) { toast(err.message); }
  }));
}

/* ---------- marcação dos meninos ---------- */

async function mark(btn) {
  const { id, date } = btn.dataset;
  const key = `${id}|${date}`;
  if (pendingMarks.has(key)) return; // toque duplo não desfaz
  const done = !isDone(state, id, date);
  pendingMarks.set(key, done);
  applyPendingMarks();
  if (done) popKey = key;
  render();
  if (done) celebrate(key);
  try {
    await api('setCompletion', { itemId: id, date, done });
  } catch (err) {
    toast(err.message);
  } finally {
    pendingMarks.delete(key);
  }
  render();
}

function celebrate(key) {
  const [itemId] = key.split('|');
  const el = app.querySelector(`[data-act="mark"][data-id="${CSS.escape(itemId)}"]`);
  const item = state.routineItems.find((i) => i.id === itemId);
  if (!el || !item) return;
  const burst = document.createElement('span');
  burst.className = 'burst';
  burst.textContent = `+${item.points}`;
  burst.style.setProperty('--c', COLOR[item.person]);
  el.appendChild(burst);
  setTimeout(() => burst.remove(), 900);
}

/* ---------- eventos ---------- */

document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  try {
    if (act === 'nav') { view = btn.dataset.view; weekOffset = 0; reordering = null; render(); window.scrollTo(0, 0); }
    else if (act === 'boy') { boy = btn.dataset.boy; render(); }
    else if (act === 'week-prev') { weekOffset--; render(); }
    else if (act === 'week-next') { weekOffset++; render(); }
    else if (act === 'week-now') { weekOffset = 0; render(); }
    else if (act === 'mark') { await mark(btn); }
    else if (act === 'new-event') { eventSheet(null); }
    else if (act === 'edit-event') { eventSheet(state.events.find((x) => x.id === btn.dataset.id)); }
    else if (act === 'new-item') { itemSheet(null, btn.dataset.boy); }
    else if (act === 'edit-item') { itemSheet(state.routineItems.find((x) => x.id === btn.dataset.id)); }
    else if (act === 'casa') {
      casa = true;
      store.casa = true;
      render();
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (act === 'lock') { store.pin = ''; await load(); toast('Aparelho bloqueado.'); }
    else if (act === 'move-up' || act === 'move-down') {
      const r = btn.closest('.routine-row');
      const other = act === 'move-up' ? r.previousElementSibling : r.nextElementSibling;
      if (other) { act === 'move-up' ? other.before(r) : other.after(r); btn.focus(); }
    } else if (act === 'reorder-cancel') { reordering = null; render(); }
    else if (act === 'reorder-done') {
      const list = app.querySelector(`.routine-list[data-boy="${btn.dataset.boy}"]`);
      const ids = [...list.querySelectorAll('.routine-row')].map((r) => r.dataset.id);
      btn.disabled = true;
      try { await api('reorderRoutine', { person: btn.dataset.boy, ids }); toast('Ordem salva.'); }
      finally { reordering = null; render(); }
    }
    else if (act === 'refresh') { await load(); toast('Atualizado.'); }
    else if (act === 'deliver-goal') { await api('deliverGoal', { person: btn.dataset.boy }); toast('Meta entregue. Defina a próxima quando quiserem.'); render(); }
    else if (act === 'clear-goal') { await api('clearGoal', { person: btn.dataset.boy }); toast('Meta retirada.'); render(); }
  } catch (err) {
    toast(err.message);
  }
});

document.addEventListener('change', async (e) => {
  const box = e.target.closest('input[data-act="prep"]');
  if (!box) return;
  try {
    await api('setPrepDone', { eventId: box.dataset.event, prepId: box.dataset.prep, done: box.checked });
    render();
  } catch (err) { box.checked = !box.checked; toast(err.message); }
});

// Saída da tela da casa: segurar por 2 segundos, para não sair sem querer.
let holdTimer = null;
document.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('[data-hold="exit-casa"]');
  if (!btn) return;
  btn.classList.add('holding');
  holdTimer = setTimeout(() => {
    casa = false;
    store.casa = false;
    history.replaceState(null, '', location.pathname);
    document.exitFullscreen?.().catch(() => {});
    view = 'ajustes';
    render();
  }, 2000);
});
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
  document.addEventListener(type, () => {
    clearTimeout(holdTimer);
    document.querySelector('.holding')?.classList.remove('holding');
  });
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-hold="exit-casa"]')) toast('Segure “sair” por dois segundos.');
});

// Ordem da rotina (só com PIN): segurar um item 2 s entra no modo de organizar, como no iPhone.
let sortHold = null;
document.addEventListener('pointerdown', (e) => {
  if (!adult || reordering || e.button > 0) return;
  const r = e.target.closest('.routine-list:not(.reordering) .routine-row');
  if (!r || e.target.closest('button')) return;
  const boyKey = r.parentElement.dataset.boy;
  r.classList.add('holding');
  sortHold = { row: r, x: e.clientX, y: e.clientY, timer: setTimeout(() => {
    sortHold = null;
    reordering = boyKey;
    render();
  }, 2000) };
});
function stopSortHold() {
  if (!sortHold) return;
  clearTimeout(sortHold.timer);
  sortHold.row.classList.remove('holding');
  sortHold = null;
}
document.addEventListener('pointermove', (e) => {
  if (sortHold && Math.hypot(e.clientX - sortHold.x, e.clientY - sortHold.y) > 10) stopSortHold();
});
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, stopSortHold);
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.routine-row')) e.preventDefault(); });

// Arrastar no modo de organizar.
let drag = null;
document.addEventListener('pointerdown', (e) => {
  const r = e.target.closest('.routine-list.reordering .routine-row');
  if (!r || e.target.closest('button')) return;
  e.preventDefault();
  r.setPointerCapture?.(e.pointerId);
  r.classList.add('dragging');
  drag = { row: r, id: e.pointerId };
});
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { row } = drag;
  const prev = row.previousElementSibling;
  const next = row.nextElementSibling;
  const mid = (el) => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
  if (prev && e.clientY < mid(prev)) prev.before(row);
  else if (next && e.clientY > mid(next)) next.after(row);
  // Rola a página quando o dedo chega perto da borda.
  if (e.clientY < 70) window.scrollBy(0, -12);
  else if (e.clientY > window.innerHeight - 110) window.scrollBy(0, 12);
});
for (const type of ['pointerup', 'pointercancel']) {
  document.addEventListener(type, () => {
    if (!drag) return;
    drag.row.classList.remove('dragging');
    drag = null;
  });
}

// Mantém a tela em dia sem atrapalhar quem está digitando.
function busy() {
  if (dialog.open || pendingMarks.size || reordering) return true;
  const a = document.activeElement;
  return Boolean(a && a.closest('form') && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName));
}
function refresh() {
  if (!document.hidden && state && !busy()) load().catch(() => {});
}
document.addEventListener('visibilitychange', refresh);
setInterval(refresh, casa ? 60 * 1000 : 3 * 60 * 1000);
// Virada do dia com o iPad ligado.
let lastDay = today();
setInterval(() => { if (today() !== lastDay) { lastDay = today(); refresh(); } }, 30 * 1000);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

load().catch((err) => {
  app.innerHTML = `<div class="shell"><h1>Semana da Família</h1>
    <p class="lede">Não consegui carregar agora: ${esc(err.message)}. Confira a conexão e recarregue a página.</p>
    <button class="btn" type="button" onclick="location.reload()">Tentar de novo</button></div>`;
});
