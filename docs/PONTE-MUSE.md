# Ponte do Muse: contrato

Este documento é para configurar o Muse do Wellington e o Muse da Dyanna. O painel não fala com o Google nem com o WhatsApp: quem faz isso são os Muses, pela ponte `/api/bridge`.

## Autenticação

Toda chamada leva o header `x-bridge-secret` com o segredo **daquele** Muse:

| Variável na Vercel | Quem usa | Aparece no painel como |
|---|---|---|
| `BRIDGE_SECRET_WELLINGTON` | Muse do Wellington | `muse-wellington` |
| `BRIDGE_SECRET_DYANNA` | Muse da Dyanna | `muse-dyanna` |

Sem segredo ou com segredo errado: `401`. Para tirar o acesso de um Muse, troque só o segredo dele na Vercel.

Gerar um segredo (rode no seu computador e cole na Vercel e no Muse; nunca no chat):

```bash
openssl rand -base64 32
```

## Regras gerais

- **Datas e horas em hora local de São Paulo, sem fuso**: `2026-12-17T09:00` ou `2026-12-17` (dia todo). Se vier com `Z` ou offset, o painel converte para São Paulo.
- **Eventos de dia todo**: `end` exclusivo, como o Google manda (`start: 2026-12-14`, `end: 2026-12-17` = dias 14, 15 e 16).
- **Pessoas**: `wellington`, `dyanna`, `benjamin`, `jose`, `judah`, `familia`.
- **Tipos**: `compromisso`, `consulta`, `exame`, `casa`, `igreja`, `aniversario`, `escola`.
- **Quem leva** (`owner`): `wellington`, `dyanna` ou `null`. Compromisso de um adulto conta como dele mesmo.
- **Antes de ir** (`prep`): lista de textos curtos (até 10), por exemplo `["Jejum desde 22h", "Levar pedido médico"]`. Também aceita `{ id, text, done }`.
- Respostas: `{ ok: true, actor, result }` ou `{ ok: false, error }` com status 4xx.

## Guardar pessoa, tipo, quem leva e preparação no Google

O Google não tem esses campos. Para não se perderem, o Muse grava no evento do Google, em `extendedProperties.private`:

```json
{ "painelPerson": "judah", "painelType": "consulta", "painelOwner": "dyanna", "painelPrep": "[\"Carteirinha do plano\"]" }
```

e devolve esses campos (`person`, `eventType`, `owner`, `prep`) quando sincroniza. Se não devolver, o painel mantém o que já sabia daquele evento.

## Rotina diária do Muse (manhã)

Nesta ordem:

1. **Ler pendências:** `GET /api/bridge`
   - `pendingLocalEvents`: criados no painel ou pela conversa, ainda não estão no Google. Criar no Google e então `markSynced` com `mappings: [{ id, googleId }]`.
   - `pendingUpdates`: eventos do Google mudados no painel (pessoa, quem leva, preparação, horário). Atualizar no Google e então `markSynced` com `eventIds`.
   - `pendingDeletes`: removidos no painel. Apagar no Google e então `markSynced` com `deleted`.
2. **Sincronizar:** `POST { action: "syncCalendar", range, events }` com os calendários Família (o editável), pessoal do Wellington e "Aniversários - igreja Comum". Ficam fora: o segundo "Família" só de leitura, Brasil de Joelhos e feriados.
3. **Resumo:** `GET /api/bridge?view=brief` e mandar `brief.text` no WhatsApp do dono do Muse.

Fazer 1 antes de 2 evita que uma mudança feita no painel apareça duplicada ou desfeita.

## Leitura

### `GET /api/bridge`
Estado completo e as três listas de pendências acima.

### `GET /api/bridge?view=brief[&date=YYYY-MM-DD][&for=wellington|dyanna]`
Resumo da manhã. Sem `for`, usa o dono do segredo. Devolve:

- `today`, `tomorrowEvents`: compromissos com `time`, `personName`, `ownerName`, `needsOwner`, `prepPending`, `mine`.
- `ownerQuestions`: compromissos dos meninos nos próximos 7 dias sem ninguém para levar. Bom para o Muse perguntar no WhatsApp ("quem leva o Judah no pediatra quinta?") e gravar a resposta com `updateEvent`.
- `boys`: fila da manhã de hoje (`done`/`total`), vazia no fim de semana.
- `coveredUntil`: até quando o calendário está sincronizado.
- `text`: mensagem pronta para WhatsApp, com o que é do destinatário em negrito.

## Ações (`POST /api/bridge`, corpo JSON com `action`)

| Ação | Corpo | Faz |
|---|---|---|
| `syncCalendar` | `{ events: [...], range?: { from, to } }` | Substitui os eventos do Google. Com `range`, só os que começam dentro do período (os outros ficam). Sem `range`, todos. Guarda `range` para o painel mostrar até quando está coberto. Eventos com mudança local pendente não são sobrescritos. Campos não enviados mantêm o valor do painel. `event.defaults: { person?, eventType?, owner? }` é um palpite que só vale na primeira vez que o evento aparece. |
| `upsertEvent` | `{ event }` | Sem `id` conhecido: cria local, aguardando ir ao Google (`pendingSync`). Com `id` existente: atualiza só os campos enviados. Para criar já como evento do Google: `event.source = "google"` e `event.id = <id do Google>`. |
| `updateEvent` | `{ event: { id, ...campos } }` | Atualiza campos (ex.: `owner`, `prep`). Em evento do Google, marca para levar ao Google. |
| `deleteEvent` | `{ eventId }` | Local pendente: apaga. Do Google: some do painel e entra em `pendingDeletes`. |
| `markSynced` | `{ mappings?: [{ id, googleId }], eventIds?: [id], deleted?: [id] }` | Confirma o que já foi levado ao Google. `mappings` troca o id local pelo do Google, preservando pessoa, tipo, quem leva e preparação. |
| `setPrepDone` | `{ eventId, prepId, done }` | Marca um item de "antes de ir". |
| `upsertRoutineItem` | `{ item: { id?, person, title, icon, days, points?, timeLabel?, order? } }` | Cria ou corrige item da rotina. `days`: 0=dom … 6=sáb. |
| `reorderRoutine` | `{ person, ids: [itemId, ...] }` | Nova ordem da fila de um menino. Mande todos os itens ativos dele, na ordem desejada; faltando ou sobrando algum, volta 409. |
| `archiveRoutineItem` / `deleteRoutineItem` | `{ itemId }` | Tira da fila a partir de hoje. Pontos e sequência já ganhos ficam. |
| `setCompletion` | `{ itemId, date, done }` | Marca ou desmarca (explícito; repetir não inverte). |
| `toggleCompletion` | `{ itemId, date }` | Compatibilidade com o contrato antigo. |
| `setGoal` | `{ person, target, reward }` | Meta de pontos de um menino (ex.: 200, "Escolher o passeio de sábado"). Conta pontos a partir de agora. |
| `deliverGoal` | `{ person }` | Meta entregue: vai para o histórico. |
| `clearGoal` | `{ person }` | Tira a meta. |

Ícones da rotina: `acordar`, `cafe`, `dentes`, `cama`, `roupa`, `chores`, `brincar`, `livro`, `estudo`, `aula`, `banho`, `oracao`, `musica`, `comer`, `dormir`, `generico`.

## Exemplos

```bash
curl -s https://SEU-PAINEL.vercel.app/api/bridge?view=brief -H "x-bridge-secret: $SEGREDO"
```

```bash
curl -s -X POST https://SEU-PAINEL.vercel.app/api/bridge -H "x-bridge-secret: $SEGREDO" -H "content-type: application/json" -d '{"action":"upsertEvent","event":{"title":"Pediatra","start":"2026-12-17T09:00","person":"judah","eventType":"consulta","owner":"dyanna","prep":["Carteirinha do plano"]}}'
```
