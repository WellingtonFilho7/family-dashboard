// API do painel (celular dos adultos e iPad da casa).
// Sem login, por decisão da família. Qualquer um com a URL lê a semana e marca a
// fila dos meninos; o resto (compromissos, rotina, metas) pede o PIN dos adultos.
import { readState, mutate } from '../lib/store.js';
import { applyAction, publicView, ActionError } from '../lib/model.js';
import { json, readBody, checkPin, pause, errorStatus } from '../lib/http.js';

export default async function handler(req, res) {
  try {
    const pin = checkPin(req);
    if (pin === false) {
      await pause(700); // desestimula tentativa e erro
      return json(res, 401, { ok: false, error: 'PIN incorreto', pinRejected: true });
    }
    const adult = pin === true;

    if (req.method === 'GET') {
      const state = await readState();
      return json(res, 200, { ok: true, adult, state: adult ? state : publicView(state) });
    }
    if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'método não permitido' });

    const body = await readBody(req);
    const role = adult ? 'adult' : 'public';
    const { state, result } = await mutate((s) => applyAction(s, body.action, body, { actor: 'painel' }, role));
    return json(res, 200, { ok: true, adult, state: adult ? state : publicView(state), result });
  } catch (err) {
    const status = err instanceof ActionError ? err.status : errorStatus(err);
    if (status >= 500) console.error(err);
    return json(res, status, { ok: false, error: status >= 500 ? 'erro no servidor, tente de novo' : err.message });
  }
}
