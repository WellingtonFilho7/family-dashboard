// Persistência do painel: um JSON só, com escrita condicional.
// Produção: Vercel Blob privado. Cada gravação só vale se ninguém gravou desde
// a leitura (ETag + ifMatch); se alguém gravou, relê e aplica de novo.
// Local: data/state.json com a mesma regra, para os testes exercitarem o conflito.
import { migrate, seedState } from './model.js';

const BLOB_PATH = 'painel/state.json';
const MAX_ATTEMPTS = 8;

export class ConflictError extends Error {}

/* ---------- Vercel Blob ---------- */

const blobBackend = {
  async read() {
    const { get, head, BlobNotFoundError } = await import('@vercel/blob');
    // A versão (ETag) vem do head(), no mesmo formato que o put({ ifMatch }) compara;
    // o ETag do get() vem do cabeçalho HTTP, em outro formato, e nunca bate.
    // head() antes do get(): se alguém gravar entre os dois, a versão fica velha,
    // a gravação é recusada e refeita. Nada se perde.
    let etag;
    try {
      etag = (await head(BLOB_PATH)).etag;
    } catch (err) {
      if (err instanceof BlobNotFoundError) return { state: null, etag: null };
      throw err;
    }
    const result = await get(BLOB_PATH, { access: 'private', useCache: false });
    if (!result) return { state: null, etag: null };
    const text = await new Response(result.stream).text();
    return { state: JSON.parse(text), etag };
  },
  async write(state, etag) {
    const { put, BlobPreconditionFailedError } = await import('@vercel/blob');
    try {
      await put(BLOB_PATH, JSON.stringify(state), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        cacheControlMaxAge: 60,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
    } catch (err) {
      if (err instanceof BlobPreconditionFailedError) throw new ConflictError('estado mudou');
      // Primeira gravação disputada: se o arquivo passou a existir, outro pedido criou antes.
      if (!etag && (await blobBackend.read()).etag) throw new ConflictError('estado criado por outro pedido');
      throw err;
    }
  },
};

/* ---------- arquivo local ---------- */

let localLock = Promise.resolve();
function withLocalLock(fn) {
  const run = localLock.then(fn, fn);
  localLock = run.catch(() => {});
  return run;
}

function fileBackend(dir) {
  const paths = async () => {
    const path = await import('node:path');
    const base = dir ?? path.join(process.cwd(), 'data');
    return { base, file: path.join(base, 'state.json') };
  };
  const readRaw = async () => {
    const fs = await import('node:fs/promises');
    const { file } = await paths();
    try {
      const doc = JSON.parse(await fs.readFile(file, 'utf8'));
      return doc.__rev ? { state: doc.state, etag: String(doc.__rev) } : { state: doc, etag: 'legacy' };
    } catch {
      return { state: null, etag: null };
    }
  };
  return {
    read: readRaw,
    async write(state, etag) {
      // Compara e grava sem intervalo entre as duas coisas, como o ifMatch do Blob.
      await withLocalLock(async () => {
        const fs = await import('node:fs/promises');
        const { base, file } = await paths();
        const current = await readRaw();
        if (current.etag !== etag) throw new ConflictError('estado mudou');
        await fs.mkdir(base, { recursive: true });
        const rev = (Number(current.etag) || 0) + 1;
        await fs.writeFile(file, JSON.stringify({ __rev: rev, state }, null, 1));
      });
    },
  };
}

let override = null;
/** Para testes: troca o armazenamento (ex.: pasta temporária). */
export function useBackend(backend) { override = backend; }
export const localBackend = (dir) => fileBackend(dir);
export const usingBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

function backend() {
  if (override) return override;
  return usingBlob() ? blobBackend : fileBackend();
}

/* ---------- API ---------- */

export async function readState() {
  const { state } = await backend().read();
  return state ? migrate(state) : seedState();
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Lê, aplica a mutação e grava só se ninguém tiver gravado no meio.
 * Em conflito, relê e aplica de novo. `fn` precisa poder rodar mais de uma vez.
 */
export async function mutate(fn) {
  const store = backend();
  for (let attempt = 1; ; attempt++) {
    const { state: raw, etag } = await store.read();
    const state = raw ? migrate(raw) : seedState();
    const result = fn(state);
    state.updatedAt = new Date().toISOString();
    try {
      await store.write(state, etag);
      return { state, result };
    } catch (err) {
      if (!(err instanceof ConflictError) || attempt >= MAX_ATTEMPTS) throw err;
      await pause(15 * attempt + Math.random() * 40);
    }
  }
}
