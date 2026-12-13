# Semana da Família

Painel da semana da família, com URL própria, para Wellington, Dyanna e o iPad da casa. A ideia, as decisões e o uso estão em [docs/IDEIA-FUNCIONAMENTO-E-USO.md](docs/IDEIA-FUNCIONAMENTO-E-USO.md). O contrato com os Muses está em [docs/PONTE-MUSE.md](docs/PONTE-MUSE.md).

## Como funciona

- **Frontend estático** em `public/` (PWA instalável, Lexend, sem serifadas). Telas: Hoje, Meninos, Ajustes e a tela da casa para o iPad deitado.
- **Lógica compartilhada** em `public/js/logic.js`: a mesma conta de datas (fuso de São Paulo), fila, sequência, pontos e metas roda na tela e no servidor.
- **API** em `api/state.js` (painel) e `api/bridge.js` (Muses).
- **Estado** num JSON no Vercel Blob privado (`painel/state.json`), com escrita condicional: se duas gravações se cruzam, a segunda relê e aplica de novo, nada se perde. Localmente, usa `data/state.json` com a mesma regra.

## Quem pode o quê

Sem login, por decisão da família.

| | Sem PIN (qualquer um com a URL) | Com PIN (`PAINEL_PIN`) | Muse (segredo próprio) |
|---|---|---|---|
| Ver a semana e a fila | sim, sem a preparação dos compromissos | sim, completo | sim |
| Marcar a fila dos meninos (hoje ou ontem) | sim | sim | sim |
| Criar, corrigir e remover compromissos | não | sim | sim |
| Rotina e metas | não | sim | sim |
| Sincronizar com o Google | não | não | sim |

O PIN é digitado uma vez por aparelho, em Ajustes. No iPad da casa, deixe bloqueado.

## Variáveis de ambiente (Vercel)

| Variável | Para quê |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Criada pela Vercel ao ligar o Blob ao projeto. |
| `PAINEL_PIN` | PIN dos adultos. Use 8 caracteres ou mais. Sem ele, as ações de adulto ficam bloqueadas em produção. |
| `BRIDGE_SECRET_WELLINGTON` | Segredo do Muse do Wellington. |
| `BRIDGE_SECRET_DYANNA` | Segredo do Muse da Dyanna. |

## Desenvolvimento

```bash
npm install
npm test          # testes de lógica, regras, API e concorrência
npm run dev       # http://localhost:4173 (sem PAINEL_PIN, tudo liberado localmente)
```
