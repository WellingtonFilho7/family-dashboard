// Ponte dos Muses (Wellington e Dyanna). Cada um tem o próprio segredo em
// variável de ambiente, nunca exposto no cliente. O segredo identifica quem lançou.
// Contrato completo em docs/PONTE-MUSE.md.
import { readState, mutate } from '../lib/store.js';
import { applyAction, buildBrief, ActionError } from '../lib/model.js';
import { json, readBody, sameSecret, pause, errorStatus } from '../lib/http.js';

const SECRETS = [
  ['BRIDGE_SECRET_WELLINGTON', 'muse-wellington'],
  ['BRIDGE_SECRET_DYANNA', 'muse-dyanna'],
  ['BRIDGE_SECRET', 'muse'], // compatibilidade com o pacote original
];

function actorOf(req) {
  const given = req.headers['x-bridge-secret'];
  if (!given) return null;
  let actor = null;
  // Compara com todos, sempre, para o tempo de resposta não revelar qual existe.
  for (const [env, name] of SECRETS) {
    if (sameSecret(process.env[env], given) && !actor) actor = name;
  }
  return actor;
}

export default async function handler(req, res) {
  const actor = actorOf(req);
  if (!actor) {
    await pause(500);
    return json(res, 401, { ok: false, error: 'não autorizado' });
  }
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url, 'http://local');
      const state = await readState();
      if (url.searchParams.get('view') === 'brief') {
        const brief = buildBrief(state, {
          date: url.searchParams.get('date') ?? undefined,
          forWho: url.searchParams.get('for') ?? (actor === 'muse-dyanna' ? 'dyanna' : actor === 'muse-wellington' ? 'wellington' : null),
        });
        return json(res, 200, { ok: true, actor, brief });
      }
      return json(res, 200, {
        ok: true,
        actor,
        state,
        pendingLocalEvents: state.events.filter((e) => e.pendingSync && !e.pendingDelete),
        pendingUpdates: state.events.filter((e) => e.needsPush && !e.pendingDelete && e.source === 'google'),
        pendingDeletes: state.events.filter((e) => e.pendingDelete),
      });
    }
    if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'método não permitido' });

    const body = await readBody(req);
    const { state, result } = await mutate((s) => applyAction(s, body.action, body, { actor }, 'bridge'));
    return json(res, 200, { ok: true, actor, result, updatedAt: state.updatedAt });
  } catch (err) {
    const status = err instanceof ActionError ? err.status : errorStatus(err);
    if (status >= 500) console.error(err);
    return json(res, status, { ok: false, error: status >= 500 ? 'erro no servidor, tente de novo' : err.message });
  }
}
