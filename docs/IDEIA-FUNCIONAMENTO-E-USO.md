# Painel da Semana da Família: ideia, funcionamento e uso

Documento para outra IA avaliar o código deste pacote entendendo exatamente o produto. Leia este arquivo antes do código. As decisões abaixo foram tomadas por Wellington, o dono, em entrevista em 12 e 13 de dezembro de 2026. Não as trate como sugestões soltas.

## 1. A ideia

A semana da família vive em pedaços: cada pessoa lembra de uma parte, muito fica só na cabeça de Dyanna, a mãe, e algumas coisas vão para o calendário. O que costuma ficar só com ela inclui tarefas específicas da casa, consultas de médico e exames.

O Painel da Semana da Família torna a semana da família visível num lugar só, para tirar essa carga da cabeça de Dyanna, sem criar outro lugar para ela alimentar sozinha e sem criar um ritual novo de planejamento. Não é um gerenciador de tarefas genérico, não é um calendário novo e não é um produto para outras famílias. É o painel desta casa.

A inspiração foi um Family Command Center visto num vídeo, mas o desenho foi feito a partir da entrevista com Wellington, não copiado de template.

## 2. Quem usa

- Wellington, pai, no celular. Monta, atualiza, corrige e consulta.
- Dyanna, mãe, no celular dela. Monta, atualiza, corrige e consulta. Ela já escreve no calendário Família do Google, então o painel nasce compartilhado e não depende de Wellington lançar por ela.
- Benjamin, 10 anos em dezembro de 2026, o mais velho em casa. Lê bem. Marca os itens dele como feitos, com pontos e sequência.
- José, 6 anos em dezembro de 2026. Lê pouco. Marca igual ao Benjamin, com imagem e palavra curta, com pontos.
- Judah, idade não informada, ainda não sabe ler. Marca tocando em imagens grandes e reconhecíveis, sem depender de palavras, com pontos. O nome correto é Judah.
- Giovanni, o filho mais velho, já casou e saiu de casa. Não é usuário.
- Isaac, o caçula, nasceu em 27 de agosto de 2026. Não é usuário nesta fase.

## 3. Onde vive

- Celular dos adultos: Wellington e Dyanna consultam e editam.
- iPad deitado, em modo tela cheia, como tela da casa: os três meninos enxergam o dia deles lado a lado e marcam o que fizeram. Modelo, tamanho e lugar do iPad na casa ainda não foram definidos.
- O webapp tem URL própria, instalável na tela inicial do iPad e do celular da Dyanna como PWA, porque a versão anterior vivia dentro do Muse e não resolvia o iPad nem o celular dela.
- Sem login, por decisão de Wellington: eles não passarão o link para ninguém. Mitigações atuais: endereço difícil de adivinhar, noindex e nofollow, e nenhuma camada sensível nesta versão. Quem tiver a URL abre o painel. Esse risco foi dito a Wellington e aceito por ele.

## 4. Como se usa no dia a dia

### Consulta rápida dos adultos
Sem ritual de montar a semana. Wellington ou Dyanna abrem o painel quando surge a dúvida, e a primeira tela responde em segundos: o que tem hoje, o que tem amanhã, e se os meninos já marcaram o deles. A semana inteira vem abaixo, para quando a dúvida for maior.

### Marcação dos meninos
De segunda a sexta, cada menino segue a fila da manhã e toca em cada item ao fazer. Ao marcar, os pontos aparecem como celebração naquele ato. Não há placar zerado no topo cobrando antes da ação, não há ranking nem comparação entre irmãos. Cada um vê o próprio dia. A sequência de dias é discreta.

### Alimentação do painel, dois caminhos
1. Conversando com o Muse, o assistente de Wellington: ele diz a rotina ou o compromisso do jeito dele, e o Muse lança no painel pela ponte protegida. Este é o caminho principal de montagem, para ninguém virar cadastrador em formulário item a item.
2. Direto no painel: Wellington e Dyanna editam e corrigem nos Ajustes quando for mais rápido.

Compromisso criado direto no webapp fica local, marcado como aguardando sincronizar, até o Muse levá-lo ao Google Calendar. Não prometa escrita imediata no Google a partir do webapp.

### Ritmo
Consulta quando precisar. Atualização dos calendários diária pela manhã, feita pelo Muse, e sob pedido. Fim de semana livre da fila da manhã, o que também protege a sequência de pontos de quebrar no sábado e no domingo.

## 5. A semana

- Semana de domingo a sábado, não de segunda a domingo nem janela móvel de sete dias.
- O celular dos adultos abre em Hoje e amanhã, com a semana abaixo.
- Dias passados recolhidos e esmaecidos, sem competir com o que vem. Dias vazios sem cartões grandes repetidos dizendo que não há nada.
- Fonte: os calendários Google que a família já usa, sem criar calendário novo. Entram o calendário Família editável, o calendário pessoal de Wellington e o de aniversários. O calendário de aniversários existente se chama Aniversários - igreja Comum. Um segundo calendário chamado Família, só de leitura e aparentemente importado, fica fora. Brasil de Joelhos e feriados ficam fora.
- Compromissos fora de casa não são bloco separado: vão no calendário normal da semana.
- Compromissos antigos sem pessoa definida entram como família toda, até Wellington ou Dyanna dizerem de quem é cada um. Compromissos novos já nascem com pessoa e tipo.
- Pendência conhecida: se aniversários da família moram no calendário Família ou em calendário próprio. Não trava esta versão.

## 6. Cor e tipo

- Cor significa pessoa, um significado só, consistente em todas as telas: Wellington, Dyanna, Benjamin, José e Judah têm uma cor cada, família toda em neutro quente.
- Tipo de compromisso, como consulta, exame, casa, igreja, aniversário e escola, é marcado com ícone e texto.
- Cor nunca é o único código: sempre acompanhada de nome, ícone ou texto, para funcionar para quem não distingue cores e para as crianças.
- Paleta distinguível também para daltonismo, sem depender do par vermelho e verde. Contraste de texto de pelo menos 4.5 para 1, no claro e no escuro. Fundo neutro e sóbrio, cor em ponto, borda ou faixa fina, não em bloco grande tingido. Vermelho reservado para urgência de verdade em camadas futuras.
- A origem do calendário é detalhe pequeno, não a cor principal, porque a pergunta da família olhando a semana é de quem é isso, não de qual calendário veio.
- Sem fontes serifadas em lugar nenhum, pedido direto de Wellington. Tipografia sans-serif Lexend, pela leitura fácil para Benjamin e para as palavras curtas do José, sem cara infantilizada para os adultos. Judah é guiado pela imagem, com a palavra pequena embaixo para os adultos e para ele ir associando.
- Identidade visual sóbria, preto, branco e tons quentes, respiro, hierarquia por tamanho, peso e espaço. Nada de cartões iguais com sombra suave e gradiente decorativo em tudo.
- Movimento: adultos calmo e curto, meninos com celebração breve ao marcar, respeitando redução de movimento do aparelho.

## 7. Navegação e telas

Três destinos no celular dos adultos:

- Hoje: hoje e amanhã em destaque, semana de domingo a sábado abaixo, novo compromisso num botão discreto com confirmação visível na própria tela.
- Meninos: Benjamin, José e Judah, cada um na sua cor e camada de leitura, tarefas primeiro, pontos celebrando ao marcar.
- Ajustes: rotina para correção e remoção, formulário de novo item e de novo compromisso local, ativar a tela da casa e o botão de atualizar escondido aqui, onde manutenção pertence. Rotina e Atualizar não ficam na navegação principal.

Tela da casa no iPad deitado: modo tela cheia sem navegação, três meninos lado a lado nas suas cores, faixa de domingo a sábado embaixo dizendo o que tem em cada dia, não só contagem de itens, alvos de toque grandes, principalmente para Judah, saída discreta para adulto. Sem contas e sem remédios na tela compartilhada.

## 8. A rotina dos meninos

Rotina da manhã ditada por Wellington, mesma sequência para Benjamin, José e Judah, só de segunda a sexta, nesta ordem:

1. Acordar
2. Café da manhã
3. Escovar os dentes
4. Ajeitar a cama
5. Trocar de roupa
6. Chores
7. Brincar um pouco

Cada item vale 10 pontos e tem uma imagem. Chores é um item único marcável: Wellington e Dyanna dizem verbalmente a cada menino quais são os chores dele. O brincar aparece na sequência como recompensa visível depois dos chores. O resto do dia será adicionado depois, conversando. Não invente estudo, aulas ou horários nesta versão, embora Benjamin tenha estudo e aulas online na vida real e esses espaços existam no desenho futuro.

## 9. O que não entra nesta versão

- Contas e vencimentos recorrentes: previstos no desenho, fora desta versão, e nunca na tela da casa.
- Remédios com previsão de quando acabam: previstos no desenho, fora desta versão, e nunca na tela da casa. Se entrarem um dia, só na visão dos adultos e com proteção, porque o webapp não tem login.
- Recados da casa e lista de compras: previstos no desenho, fora desta versão.
- Refeições da semana: Wellington ainda não decidiu. Espaço opcional, não obrigatório.
- Login: decidido não ter, ver seção 3.
- Domínio próprio pago: opcional, decidir depois de ver funcionando. Endereço em vercel.app basta agora.

## 10. Funcionamento técnico atual

- PWA instalável, código neste pacote, ainda não publicado na data deste documento. A publicação na Vercel parou num cartão de aprovação de Wellington que expirou; nenhum projeto foi criado e nada foi cobrado.
- Persistência desenhada para Vercel Blob privado, sem conta nova nem compra, com estado em JSON. Localmente usa arquivo para teste.
- Ponte do Muse em /api/bridge, protegida por segredo em variável de ambiente, nunca exposto no cliente e fora deste pacote. A ponte lê estado e pendências, sincroniza o retrato dos calendários preservando pessoa e tipo já definidos, lança e corrige rotina e compromissos, marca sincronizados e alterna marcações.
- O Muse sincroniza os calendários Google Família, pessoal e aniversários pela conexão que já tem, diariamente pela manhã e sob pedido, empurrando o retrato para o webapp pela ponte. O webapp não fala direto com o Google nesta versão.
- Testes locais já passaram: lógica, API retornando os 21 itens da rotina, marcar item do Judah e desmarcar voltando a zero marcações, ponte recusando sem segredo e aceitando com segredo, sincronização de evento entrando como família toda, manifesto PWA e noindex presentes. Conferência visual com screenshots em celular, desktop e iPad deitado ainda não foi feita, porque a instalação do navegador de teste também parou numa aprovação expirada.

## 11. O que avaliar

Avalie com rigor e aponte problemas reais, não elogios genéricos. Entregue achados por severidade, com arquivo e trecho quando possível, e uma recomendação clara do que corrigir antes de publicar.

1. Segurança: o que um estranho com a URL consegue ver e fazer, incluindo escrever, apagar e poluir dados, e o que falta mitigar sem adicionar login.
2. Persistência: Vercel Blob privado com estado em JSON aguenta uso familiar real, uso simultâneo no iPad e nos celulares, perda de dados, recuperação e crescimento do estado.
3. Arquitetura: separação entre cliente, API de estado e ponte, riscos de estado inconsistente, de sincronização duplicada e de compromisso local nunca chegar ao Google.
4. UX e UI: hierarquia, acessibilidade, contraste, tamanho de toque, leitura de Benjamin e José, imagens de Judah, tela da casa no iPad deitado, e se a primeira tela responde à dúvida do momento.
5. PWA: instalação no iPad e no celular, service worker, cache, comportamento offline, atualização de versão e risco de tela velha na cozinha.
6. Código: legibilidade, duplicação, testes que faltam, tratamento de erro e o que quebraria primeiro em produção.
