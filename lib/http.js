// Utilitários HTTP comuns às funções da Vercel (req/res do Node).
import { createHash, timingSafeEqual } from 'node:crypto';
import { usingBlob } from './store.js';

const MAX_BODY = 64 * 1024;

export function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw Object.assign(new Error('pedido grande demais'), { status: 413 });
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error('JSON inválido'), { status: 400 });
  }
}

/** Compara segredos em tempo constante, qualquer que seja o tamanho. */
export function sameSecret(a, b) {
  if (!a || !b) return false;
  const ha = createHash('sha256').update(String(a)).digest();
  const hb = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

export const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * PIN dos adultos (variável PAINEL_PIN). Sem PIN configurado, só libera no
 * desenvolvimento local; em produção, as ações de adulto ficam bloqueadas.
 * Retorna true, false (PIN errado) ou null (nenhum PIN enviado).
 */
export function checkPin(req) {
  const given = req.headers['x-painel-pin'];
  const pin = process.env.PAINEL_PIN ?? '';
  if (!pin) return usingBlob() ? (given ? false : null) : true;
  if (!given) return null;
  return sameSecret(pin, given);
}

export function errorStatus(err) {
  return Number.isInteger(err?.status) ? err.status : 500;
}
