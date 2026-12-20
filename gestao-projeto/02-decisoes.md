# Registro de decisões

Mais recentes no topo. "Tide" = decidido pelo Tide; "proposta aceita" = recomendação aprovada pelo Tide; "PM" = decisão de produto do PM dentro do que o Tide já definiu, que o Tide pode reverter; "pergunta aberta" = aguarda resposta do Tide.

## 20/12/2026

### Destino do dinheiro de um escrow vencido ou contestado (Tide, 20/12, pedido 10, D3-24)

O Tide respondeu "Aceito a recomendação" e a recomendação do orquestrador passa a valer.

- **Na v1 só existem duas saídas.**
  - **A. Devolver ao depositante:** o prazo venceu sem a condição e ninguém contestou. Evidência: pedido do depositante, prova de que a condição não foi cumprida no prazo, nota da análise manual e aprovação de duas pessoas da Sinergia.
  - **B. Liberar ao beneficiário:** só com a condição comprovada. Evidência: prova do cumprimento, aceite do depositante ou decisão formal, nota da análise e aprovação de duas pessoas da Sinergia.
- **Ficam fora da v1:** **C. dividir** (exige acordo escrito das duas partes com os valores exatos) e **D. cumprir ordem externa** (exige documento oficial com número do processo e parecer do jurídico). **Qualquer contestação permanece retida** até haver C ou D.
- **Toda saída é operação manual da Sinergia com dupla aprovação.** Não há saída automática de dinheiro. Quem propõe (papel "operação financeira") nunca é quem aprova. Motivo, responsável e evidência vão para a trilha.
- **Consequência:** o SDD-03 (seção 3.9 e D3-24) e os épicos E19 e E17 precisam ser alinhados a esta decisão. Não foram alterados neste registro.

## 18/12/2026

### Pix no app: ordem das features (PM)

- **O E6 passa a ter dois canais.** O web continua como está. O app ganha 11 features (F6.A1 a F6.A11), listadas no [E06](produto/epicos/E06-pix.md#pix-no-app) com a tela de referência, o canal e a situação de cada uma. A numeração segue a prioridade de hoje; se a ordem mudar, os códigos ficam.
- **Quatro etapas.** 1) painel, Transferir, envio por chave e confirmação com comprovante, o primeiro Pix de ponta a ponta; 2) copia e cola, Receber e Ler QR Code; 3) fluxo de caixa, Pix agendado e Minhas chaves; 4) agência e conta. Os critérios (valor, risco, dependência e esforço) e o porquê de cada posição estão no [roadmap](01-roadmap.md#pix-no-app-e6-canal-app).
- **O gráfico do Fluxo de caixa fica na etapa 3**, apesar de ser um bloco de destaque do protótipo: informa e não move dinheiro, tem esforço grande no celular e os períodos do protótipo não batem com o contrato. O Tide pode subi-lo (Q7).
- **A tela Transferir do app é uma só.** O PO de Transferências e Pagamentos escreve a história uma vez: o E06 descreve o caminho Pix e o E07, TEF e TED.
- **Regras que o PO reaproveita do web no app** (já decididas pelo Tide): Pix agendado não é Pix Automático; todo valor respeita "Ocultar valores"; dados fictícios; nada da marca do protótipo; o app usa tema e contratos e a marca vem do CMS (decisões de 14/12). Cada regra que mudar no app é marcada na história.
- **Pix por aproximação e MED ficam fora** do Pix no app nesta rodada (escopo do pedido).
- **PO e Design trabalham já; o dev só começa depois da Q1.** Prazos: o Design confirma até segunda 21/12, o PO escreve a etapa 1 até terça 22/12 e a etapa 2 até quarta 23/12.

### Pix no app: perguntas abertas ao Tide

Pergunta aberta, sem regra inventada. A "sugestão do PM" não está decidida: vale só se o Tide concordar.

**Q1. Quando o app começa e com que dados?** O `apps/app` ainda não existe. Na arquitetura, o app (passo 7) vem depois do core e do BFF (passos 5 e 6) e só usa tema, contratos e BFF. O Pix do app espera o BFF ou o app começa antes, com serviço simulado próprio, como o IB fez? **Trava:** o início do desenvolvimento, não o trabalho de PO e Design. **Sugestão do PM:** PO e Design seguem agora; o dev só começa quando houver a base do app e esta resposta.

**Q2. Como o app confirma um envio?** No web, o Pix pede senha eletrônica de 6 dígitos e token. No app, a confirmação é a mesma, ou entra biometria ou a senha do aparelho? Nenhum protótipo mostra a confirmação. **Trava:** F6.A4 e tudo que usa a confirmação (envio por chave, copia e cola, QR Code, agência e conta, agendar e cancelar, chaves). **Sugestão do PM:** a história parte da regra do web e a marca como provisória até a resposta.

**Q3. O app paga Pix com vencimento?** O protótipo do copia e cola traz data de vencimento, valor do título, multa, juros de mora, abatimento, valor a pagar e "Pagar quando" (Escolher data ou No vencimento), além de um campo Valor. O web só trata código com valor fixo, sem esses campos, e o valor do código não pode ser mudado. Quatro perguntas: (a) o app trata esses campos? (b) quem calcula multa, juros e abatimento? (c) "Pagar quando" cria um Pix agendado ou é outra coisa? (d) o campo Valor pode ser editado? O exemplo também não fecha: título de R$ 1.235,00, multa, juros e abatimento zerados e valor a pagar de R$ 1.000,00. É só dado de exemplo ou há um desconto? **Trava:** F6.A5 e, por consequência, F6.A7. **Sugestão do PM:** o PO escreve F6.A5 só depois da resposta, e a data futura só é liberada junto com o Pix agendado (F6.A9).

**Q4. Quais períodos o painel do app usa?** O protótipo usa últimos 7 dias, 15, 30 e 60 no Fluxo de caixa e no Resumo de transações. O web usa 1D, 1S, 1M, 3M, 6M e 1A no fluxo, e o resumo do painel não tem período. A Home do web já usa 7, 15, 30 e 60 no cartão de Pix. O app segue o protótipo? **Trava:** F6.A8 e o bloco Resumo de F6.A1; a resposta muda o contrato do painel (PO de Plataforma). **Sugestão do PM:** seguir o protótipo, que foi desenhado para o celular.

**Q5. O que "Salvar como favorecido" guarda numa transferência por chave?** O protótipo tem o interruptor. O contrato de favorecidos (E07) guarda banco, agência e conta, e uma chave Pix não tem esses dados. No web, "Favorecidos cadastrados" do Pix abre "Em breve" e os contatos recorrentes vêm do histórico de envios. Guardar uma chave como favorecido é regra nova. **Trava:** só o interruptor de F6.A3. **Sugestão do PM:** a primeira entrega de F6.A3 sai sem o interruptor, até haver resposta.

**Q6. Quais atalhos e áreas o app terá além dos quatro protótipos?** O painel mostra os atalhos Pix automático e Limites e um cartão de Aprovações. O web tem ainda Enviar por planilha, Favorecidos cadastrados, Extrato Pix e Organizar atalhos, e a devolução nasce do Extrato; o app não desenha nenhum deles. No app, cada um abre "Em breve", abre a área própria (se o app tiver) ou fica fora? **Trava:** a lista de atalhos de F6.A1. **Sugestão do PM:** Pix automático e Limites "Em breve", como o web fez no início; Aprovações abre a área quando o app tiver uma; Extrato Pix, Devolver Pix, planilha, favorecidos e Organizar atalhos ficam fora até haver protótipo.

**Q7. O gráfico do Fluxo de caixa pode esperar a etapa 3?** O PM o colocou depois de enviar, receber e agendar (ver acima). Concorda? **Se não:** F6.A8 sobe para a etapa 1 e a etapa fica maior (esforço G).
Mais recentes no topo. "Tide" = decidido pelo Tide; "proposta aceita" = recomendação aprovada pelo Tide; "proposta do PM" = recomendação que ainda espera o ok do Tide.

## 20/12/2026

### Conta PJ nasce pelo Fluxo B: pedido durável primeiro, conta depois da aprovação (Tide, 20/12)

Decisão do Tide, nas palavras dele: "Fluxo B (recomendado)", do [comparativo do momento de criação da conta PJ](produto/comparativo-momento-criacao-conta-pj.md) (P129).

- **Ao salvar, nasce só o pedido de abertura**, com ID próprio e durável. Ainda não existe conta.
- **A conta nasce no Core Financeiro depois da aprovação**, em situação de **abertura (não movimenta)**. Ela só passa a movimentar depois de três coisas: a validação da empresa, os poderes do Master (R-35) e a liberação pela Sinergia.
- **Aprovar não libera dinheiro.** A aprovação cria a conta em abertura; a liberação para movimentar é um passo à parte.
- **O convite do Master só sai com a conta confirmada** no Core Financeiro.
- **Motivo:** (1) o pedido durável evita conta duplicada, porque um novo salvamento reaproveita o mesmo ID de pedido; (2) não queima número de conta, porque o número só é gerado quando a conta nasce, depois da aprovação; (3) o convite só com conta confirmada evita convidar o Master para uma conta que não existe.
- **Consequências (ajustes pedidos, em cartões do arquiteto):** o SDD-01, o SDD-03, o SDD-B3 e o ADR core-dois-servicos-de-para precisam ser ajustados ao fluxo B. Até lá, continuam como propostas e não valem como desenho aprovado neste ponto. Este registro não altera SDD nem ADR.

## 19/12/2026

### Respostas do Tide pelo painel (19/12)

- **Alinhamento dos SDDs do core:** aprovadas as recomendações do arquiteto, com uma mudança: **o CMS não usa token, abre só com senha, porque é interno** (ajuste no SDD-B4, cartão P97).
- **Regras de sessão e acesso do IB (web e app):** aprovadas as 7 recomendações (sessão de 10 min sem uso e 8 h no total; encerrar todas as sessões em até 10 s; permissão retirada vale no próximo login; bloqueio derruba as sessões na hora; quem só vê transações vê o extrato sem saldo; itens que todo usuário vê; contato do Master com nome e e-mail).
- **Lista de ajustes finos do Monte seu banco e da retaguarda:** sai da fila; o Tide cria o backlog quando puder.
- **Telas aprovadas e na develop:** cabeçalho claro do app (PR 137), Caixa de e-mail do formulário (PR 142) e Pix do app (PR 144).

### Transferência acima do limite e aprovação vencida (Tide, 19/12, painel)

- **D4-03:** transferência acima do limite é recusada na hora, com a mensagem do limite. Hoje a demo manda para Aprovações; muda na construção do core.
- **D4-11:** pedido de aprovação que passa da data vence e não é executado. Hoje a demo executa atrasado; muda na construção do core.
- **O clique do Tide no painel vale como a resposta dele** (aprovar, recusar ou comentar), sem confirmação na thread. Confirmação escrita só para merge na main ou para algo irreversível.

### Aceite, merge e quem é gargalo (Tide, 19/12)

- **O aceite do Tide é só validação de tela.** Diff, CI, testes e merge na **develop** de cartões técnicos e de documentos ficam com o orquestrador, depois de conferir o diff e todos os checks verdes. Não esperam o Tide.
- **Merge na `main` (produção) continua precisando do ok explícito do Tide.**
- **"Precisa de você" no painel mostra só telas para validar e decisões**, sempre com a evidência pronta.
- **Revisão em paralelo:** duas vagas de revisor, cada cartão independente segue sozinho, do mais antigo para o mais novo. O Tide é o único gargalo por desenho.

### Prioridade do core e regra do banco (Tide, 19/12)

- **O core vem antes do visual.** A prioridade é a fundação do core (SDD-00, etapas F0 a F5), para o IB fazer simulações com dados reais de razão. As telas ficam para depois.
- **Driver do Postgres: `pg`** (node-postgres), como recomendou a D-01 do SDD-00. Migrações com executor próprio, sem biblioteca de migração.
- **Toda mudança no Supabase é migração versionada no repositório** (`apps/core/migracoes/`). Nada é criado à mão no painel do Supabase. Cada migração descreve papéis, privilégios e as políticas de linha (RLS) por parceiro.
- **O revisor confere a regra do banco** em toda entrega que mexe em banco: migração versionada, privilégios e RLS conforme o SDD, e nenhum código lendo a conexão de produção.
- **Nada é aplicado no Supabase sem o ok do Tide.** A chave do banco fica só no usuário do Tide no ZBook; os agentes testam contra um Postgres de teste e nunca usam a conexão do Supabase.
- **Sem agente próprio para o Supabase.** O backend cuida do banco.

## 18/12/2026

### Onboarding de parceiro, pacote e e-mail simulado: desenho técnico (proposta do arquiteto, aguarda o Tide)

Detalhes, opções e como reverter: [ADR-002](arquitetura/ADR-002-onboarding-de-parceiro-e-pacote.md).

- **O BFF gera o pacote, não o navegador.** Monta o JSON, calcula o resumo SHA-256, registra o pedido no core e envia o e-mail. → O que roda no navegador pode ser adulterado.
- **Pacote JSON 1.0.0, até 8 MB, imagens embutidas (nunca por URL), esquema em `packages/contratos`.** Assinatura Ed25519 em produção. → Arquivo completo sozinho; resumo pega erro acidental, registro no core e assinatura pegam fraude.
- **Formulário e Monte seu banco sem mudança (D5).** O pacote leva só o que já é coletado; subdomínio, canais e produtos ficam no cadastro em Parametrizações. CNPJ opcional no pacote, porque o `lead.ts` atual não tem CNPJ nem CPF (pergunta ao Tide).
- **A importação nunca confia no arquivo.** Valida tudo de novo, confere o resumo com o registro do pedido no core e junta todos os problemas numa lista. Validar e confirmar são chamadas separadas; repetir a confirmação não duplica. → Atende RN-35 a RN-44.
- **Importar só pré-preenche (D2, D5).** Confirmar cria o cadastro "Em cadastro" em Retaguarda > Parametrizações; o gerente comercial completa e envia para aprovação (diretor comercial, diretor operacional e CEO/COO, em paralelo, no core). Só com os três votos o parceiro fica ativo e só então aparece no CMS, que recebe o rascunho da marca. Reprovação reabre a mesma solicitação.
- **Donos (X11, D1, D4):** core com o cadastro único (ID, CNPJ, domínio, canais, produtos, estado, workflow, pedido); CMS, sistema à parte com login próprio e SSO, só com marca e conteúdo por ID, e "Novo parceiro" e "Base de parceiros" lidos do core, sem registro próprio de parceiro; Retaguarda pelo BFF dela; Comercial só coleta e envia. → Duplicidade garantida no banco, não na tela.
- **E-mail no teste: caixa simulada própria em Node** (recomendada) em vez de Mailpit. → Sem binário externo nem dependência nova, atende a faixa da RN-55 e usa a mesma mensagem que o provedor de produção vai receber.
- **Perguntas abertas ao Tide:** caixa própria; pedido guardado no core; subdomínio no core; antecipar o BFF da retaguarda e fechar `/core/admin/*` com credencial; o formulário passa a pedir CNPJ e CPF?

### Parceiro, pacote de configuração e e-mail de teste (Tide, 18/12)

- **O parceiro nasce na Retaguarda.** Como todo cliente vai para o core, o onboarding do parceiro (entrada, manutenção e exclusão) fica na Retaguarda, que gera o ID e cria o parceiro no core. O CMS só referencia esse ID.
- **Pacote de configuração por e-mail.** No Comercial, o "Monte seu banco" mais o formulário, ao **Enviar**, geram um arquivo (JSON com a marca e as escolhas) e o mandam por e-mail. O operador baixa o arquivo e **importa** na Retaguarda e no CMS, que carregam o que o cliente definiu.
- **Caixa de e-mail simulada no teste.** Hoje não há e-mail real nem página institucional. No ambiente de teste, o envio cai numa caixa local simulada, sem internet e sem custo, onde o Tide abre o e-mail, baixa o pacote e importa.
- Features, histórias e regras (validação do pacote, parceiro que já existe, LGPD): [E15](produto/epicos/E15-cms-administracao.md).

### E15 Administração do CMS: discovery e proposta do PM

Decididas pelo PM com o padrão de mercado (fontes e datas no E15). Valem como proposta até o Tide dizer o contrário. **As D1 a D5 foram respondidas pelo Tide em 18/12 (seção seguinte) e, onde divergem destas propostas (aprovação só de itens sensíveis; o parceiro aprova ou edita no console), vale a resposta do Tide.**

- **Hierarquia Sinergia → parceiro → empresa → conta.** O CMS configura o nível do parceiro; empresa e conta herdam marca e produtos. → Evita configuração duplicada e espelha o contrato comercial.
- **Um rascunho por parceiro, publicado em bloco, com versões imutáveis.** Desfazer move a versão ativa para outra e nunca apaga. → Marca, textos e produtos nunca ficam fora de sintonia; padrão de Sanity, Contentful e Storyblok.
- **Itens sensíveis exigem uma segunda pessoa** e a regra vale no servidor, não só na tela. Quem pediu nunca aprova a própria mudança. → Segregação de funções, padrão em banco; o guia da própria Strapi recomenda reforçar por código.
- **O parceiro nunca aprova item sensível; quem aprova é a Sinergia.** → A Sinergia responde pelo produto vendido; no mercado de BaaS o banco parceiro aprova mudanças de recursos e limites.
- **Produtos em dois níveis.** A Sinergia define Liberado, Cadeado ou Oculto por recurso e canal; o parceiro só pode ocultar. O CMS decide o que aparece; limites, tarifas e regras de dinheiro seguem no core e na Retaguarda. → Mantém o dinheiro fora do CMS.
- **Mudar o padrão da Sinergia não altera parceiros existentes.** O padrão é copiado na criação. → Padrão da Stripe Connect para marca herdada por contas novas.
- **Importar o pacote nunca publica.** Cria o parceiro Em implantação e um rascunho no CMS. → O pacote vem de fora e pode estar errado ou alterado.
- **Parceiro que já existe nunca é duplicado nem sobrescrito em silêncio.** Vira rascunho com as diferenças; os dados cadastrais mudam campo a campo. → Evita perder trabalho já aprovado.
- **Pacote versionado (X.Y.Z), com resumo (hash), identificador único, no máximo 8 MB e imagens como o CMS aceita hoje.** → Importar duas vezes não duplica; arquivo alterado é recusado.
- **LGPD no pedido.** Só o necessário; dois consentimentos separados (contato comercial e compartilhamento do pedido com o time); acesso ao pacote registrado; pedido sem contratação eliminado ou anonimizado em 12 meses (proposta, a rever com o jurídico); em produção o pacote vai por link com validade de 7 dias, não como anexo. → Minimização e prova do consentimento; e-mail não é canal seguro para dado pessoal.
- **Console com segundo fator, sessão de 15 minutos e identidade sempre da Sinergia Soft** (a marca do parceiro só aparece nas prévias). → Console de banco é alvo de golpe; a regra da ferramenta de 11/12 vale aqui.
- **Auditoria que só acrescenta, com guarda mínima de 5 anos (verificar).** → O padrão de 90 dias dos CMS de mercado não serve a um banco.
- **Prévia no mesmo código de desenho do portal, com dados fictícios, web e app (moldura de celular enquanto o app não existir), em Claro e Escuro.** → Prévia "parecida" é a queixa mais comum em CMS.
- **Marca da vitrine e console usam o mesmo editor.** O editor e as prévias saem do Comercial para os pacotes compartilhados. → Uma regra de cor ou de imagem vale para os dois.
- **Exclusão de parceiro só quando nunca foi publicado e não tem empresa nem conta.** Os demais são encerrados, e o subdomínio fica reservado por 90 dias. → Banco não apaga histórico; evita sequestro de subdomínio.
- **A verificar antes da produção:** enquadramento regulatório do parceiro e obrigações de PLD/FT (Circular BCB 3.978/2020); aplicação da Resolução CMN 4.893/2021 e do Voto 88/2025; guarda da auditoria; textos de consentimento; prazo de resposta ao titular; transferência internacional de dados.

### Dúvidas do E15 respondidas pelo Tide (18/12/2026, ligação das 18h37 às 19h15 e respostas das 19h40)

Fonte: `handoff-retaguarda-E14-E15.md` (seções 1.3, 2 e 5); onde divergem, vale a resposta das 19h40. Texto completo e origem de cada item no [E15](produto/epicos/E15-cms-administracao.md), seção "Decisões do Tide". Origem: **Tide**, **aceito** ou **proposta**.

- **D1 · respondida (18/12).** Parceiro primeiro. **Novo parceiro** (passos travados) e **Base de parceiros** (abas editáveis com prévia pequena do fundo). → Tide; abas, prévia e nomes aceitos.
- **D2 · respondida (18/12).** Workflow de aprovação configurável, no core: parceiro novo = diretor comercial + diretor operacional + CEO/COO **em paralelo**; dia a dia = diretor comercial; gerente comercial faz; **reprovação reabre a mesma solicitação**; papéis configuráveis. → Tide (resposta f, 19h40, fecha paralelo, mesma solicitação e papéis).
- **D3 · respondida (18/12).** Domínio igual à Q14.9: campo domínio no cadastro; `*.localhost` em dev; coringa da Sinergia na demo; domínio próprio depois. → Tide; aceito.
- **D4 · respondida (18/12).** CMS é sistema à parte da Sinergia, com SSO a partir da retaguarda; o parceiro nunca acessa. → Tide.
- **D5 · respondida (18/12).** Monte seu banco sem mudança; subdomínio, canais e produtos entram no cadastro do parceiro na retaguarda > Parametrizações. → Tide; pré-preenchimento é proposta.
- **X11 · cadastro único (19h20).** Um só registro de parceiro, na retaguarda > Parametrizações; o CMS edita só marca e conteúdo. → Tide.
- **Efeito sobre o que o PM tinha proposto:** a divisão "sensível exige segunda pessoa, comum publica direto" cai; os perfis de parceiro no CMS ficam suspensos (o parceiro não entra). Os POs reescrevem as histórias.

### Abertos do CMS (E15)

- **A1.** Onde se configura o workflow (quem aprova cada tipo de mudança). Proposta do PM: em Parametrizações. É o que sobrou do item 6 da seção 5 do handoff depois da resposta f.
- **A2.** O aviso urgente continua publicando sem revisão ou passa pelo diretor comercial? (levantado pelo PM)
- **A3.** Com o parceiro fora do CMS, quem edita Institucional, Ajuda e textos legais do parceiro: só o gerente comercial? (levantado pelo PM)
- **A4.** Toda troca do dia a dia vai ao diretor comercial, ou há mudanças de rotina isentas? (levantado pelo PM)

## 18/12/2026

### E14: proposta do arquiteto (ADR-001, aguarda o Tide)

Proposta técnica completa em [ADR-001 · Multi-tenant e autorização](arquitetura/ADR-001-multitenant-e-autorizacao.md), revisada em 19/12 para seguir as decisões do Tide de 18/12. Em resumo:

- **Dados.** O core guarda parceiro → empresa → conta. A pessoa (CPF) fica separada do **vínculo** pessoa-conta; o vínculo carrega o tipo de perfil, as permissões e a alçada. A senha e o token são **um só por pessoa**, em todos os parceiros (Q14.5). Toda tabela tem a coluna do parceiro e toda consulta passa por um repositório que exige o parceiro; a migração versionada em `apps/core/migracoes/` descreve papéis, privilégios e políticas de linha por parceiro (regra de 19/12).
- **Parceiro.** No web, o BFF descobre o parceiro pelo endereço e prende a sessão a ele. No app, o ID do parceiro vem no build (um app por parceiro, Q14.12), e a sessão só abre se a pessoa tiver vínculo naquele parceiro.
- **Autorização.** O BFF decide em toda rota e recusa o que não estiver mapeado; o core confere de novo as escritas. O front recebe as permissões por `GET /api/sessao` e só esconde: **o servidor sempre recusa.** As permissões são copiadas para a sessão no login e valem até o próximo login (Q14.10); "Encerrar todas as sessões" derruba a pessoa no pedido seguinte.
- **Catálogo** com as seis áreas do protótipo, por área do menu (Q14.3 B), Emissão só com Incluir e Tarifas só com Visualizar (resposta b), mínimo de todos e conta sempre com Master (Q14.8). Vira o contrato `packages/contratos/src/permissoes.ts`, usado por web, app, BFF e core.
- **Migração** em 8 etapas (M0 a M7), cada uma um cartão, com os 4 perfis de hoje convertidos para Master e Operador.
- **Achados de segurança no código atual** (entram na migração): quem executa a ação vem do corpo do pedido em Gestão de acessos (`executadoPor`, `usuario`); o CMS grava marcas sem crachá; a retaguarda chama a administração do core direto, sem crachá.

### E14: divergências entre o Figma e o E14 (o arquiteto seguiu o Figma)

A captura do Figma de 18/12 (Gestão de acessos) chegou depois do E14. Onde os dois diferiam, a ADR seguiu o Figma, como pediu o cartão, e o Tide confirmou o Figma nas decisões de 18/12.

- **Perfis.** O E14 falava em perfis nomeados e editáveis (Administrador, Aprovador, Operador, Consulta). O Figma tem dois **tipos**, **Master** (tudo, sem matriz) e **Operador** (só o marcado na matriz), com permissão **por usuário**. **Fechado pelo Tide** (resposta a das 19h40): perfil por usuário, sem perfis da empresa e sem "Reaplicar modelo". A ADR tirou a ideia de "modelos de permissão" opcionais.
  - Divergência entre fontes: o `handoff-retaguarda-E14-E15.md` (Q14.2 e seção 4.2) ainda fala em perfis padrão do parceiro copiados para a conta, com "Reaplicar modelo", e a revisão de 19/12 pediu à ADR que seguisse isso. A ADR seguiu a resposta a, que o E14 e a matriz registram como posterior e substituta. Se o Tide quiser os perfis padrão de volta, eles entram como uma tabela de modelos copiados para o vínculo, sem mudar o resto.
- **Níveis.** O Figma tem **Visualizar** (é o somente leitura), **Incluir, alterar e excluir**, **Alterar** (só Limites) e **Aprovar**. Não há "administrar": Gestão de acessos é só do Master. **Fechado pelo Tide** (Q14.3 B): por área do menu.
- **Emissão de cobrança** tem só "Incluir" e Tarifas só "Visualizar". **Fechado pelo Tide** (resposta b): nenhuma caixa marca outra sozinha, salvo Incluir ou Aprovar marcarem Visualizar nas áreas que o têm. A antiga QA.7 (Emissão ganhar Visualizar) foi retirada.
- **O Figma mostra o que o E14 não tem:** mais situações de usuário (Em análise, Aguardando biometria, Excluído, Cancelado, Reprovado), novo usuário em 2 passos com documento e horário de acesso geral e por usuário. O modelo da ADR já reserva lugar para o horário; as situações ficam com o po-conta.

### E14: perguntas do arquiteto ao Tide

Revisadas em 19/12 com as decisões do Tide de 18/12 e a regra de banco de 19/12. **Seguem em aberto só a QA.4 e a QA.5.** Para aceitar as duas, responda "ok, recomendações do arquiteto". Para mudar uma, responda com o número e a letra (por exemplo, "QA.5 B"). A M0 (contrato) não depende delas; depende só da Q14.15 do PM (ou da recomendação dele).

Resumo:

- **QA.1 · Isolamento entre parceiros no banco.** **Fechada pela regra do Tide de 19/12:** B, filtro no core e políticas de linha por parceiro descritas na migração versionada desde a primeira.
- **QA.2 · Granularidade das permissões.** **Fechada pelo Tide (Q14.3 B):** por área do menu. Se Transacional vira oito itens fica para a Q14.13 do PM.
- **QA.3 · Seguir o Figma (Master e Operador, permissão por usuário)?** **Fechada pelo Tide (resposta a):** sim, perfil por usuário, sem perfis da empresa.
- **QA.4 · Como a permissão chega ao front.** Em aberto. Recomendação: B, sessão no servidor e `GET /api/sessao`.
- **QA.5 · Botão de ação sem permissão: some ou fica desabilitado?** Em aberto. Recomendação: A, some.
- **QA.6 · Funcionalidades que o Figma não lista.** **Substituída** pela Q14.15 do PM e pelo mínimo da Q14.8.
- **QA.7 · Emissão de cobrança com "Incluir" sem "Visualizar".** **Retirada:** o Tide decidiu Emissão só com Incluir (resposta b).
- **QA.8 · Core em Node ou C#.** **Fechada pelo Tide em 18/12:** Node com TypeScript.

#### QA.1 Isolamento entre parceiros no banco (fechada pela regra de 19/12)

- **A. Só no código do core.** Toda tabela tem a coluna do parceiro e o core só consulta por um repositório que exige o parceiro.
- **B. A e políticas de linha por parceiro no Postgres** como segunda trava, com a proibição de editar ou apagar a trilha nos privilégios do papel do core.
- **C. Um banco ou esquema por parceiro.**

**Fica B.** A regra do Tide de 19/12 pede que toda mudança de banco esteja numa migração versionada em `apps/core/migracoes/`, descrevendo papéis, privilégios e RLS por parceiro, e que aplicar no Supabase seja só com o ok dele. Então as políticas nascem na primeira migração do Postgres, não "depois". Enquanto o core guarda em arquivo, só A protege. C multiplica migração e custo e não combina com o mesmo CPF em vários parceiros.

#### QA.2 Granularidade das permissões (fechada: Q14.3 B)

Por área do menu, como a tela principal do Figma: Transacional (PIX, TED, TEF e pagamentos), Extrato, Limites, Cobrança › Emissão, Cobrança › Gestão e Tarifas. A recomendação anterior (guardar por item) foi retirada. Se a Q14.13 levar Transacional a oito itens, cada item vira uma linha do catálogo, sem mudar o formato do contrato.

#### QA.3 Perfis: seguir o Figma? (fechada: resposta a)

Cada usuário é Master ou Operador; o Operador tem a sua matriz. Não há perfis da empresa, perfis padrão copiados nem modelos de permissão. A conta tem sempre pelo menos um Master, e a troca de Master é só pela Sinergia (Q14.8).

#### QA.4 Como a permissão chega ao front

- **A. Dentro de um token assinado** que o front lê.
- **B. Sessão guardada no servidor** (cookie protegido no web, token opaco no app) e `GET /api/sessao` com as permissões.

**Recomendação: B.** A permissão nova vale no próximo login (Q14.10), o que um token também faria; o que decide é o botão "Encerrar todas as sessões", que com a sessão no servidor derruba a pessoa no pedido seguinte e com um token só derrubaria quando ele vencesse. O segredo também nunca fica legível pelo navegador. Custo: uma leitura da sessão por pedido e uma chamada a mais ao entrar e ao trocar de conta.

#### QA.5 Botão de ação sem permissão

- **A. Some**, como o item do menu.
- **B. Fica desabilitado**, com explicação ao passar o mouse.

**Recomendação: A.** Mesma regra do menu, menos texto para escrever e testar. O design pode pedir B em telas onde o botão sumido confunda.

#### QA.6 Funcionalidades que o Figma não lista (substituída)

A proposta anterior liberava Multicontas e Tours a todos e punha Cartões e Crédito na matriz. Fica substituída pelas decisões de 18/12 e pela pergunta do PM:

- **Mínimo de todos (Q14.8, Tide):** sem nenhuma permissão, só Meu perfil, Dados cadastrais, Sair e o contato do Master. Início, Ajuda, Segurança e Notificações para todos seguem como proposta [aberta] na matriz de permissões.
- **Cartões, Crédito, Multicontas e Documentos:** só Master, pela recomendação do PM na Q14.15, até o Tide responder.
- **Aprovações** continua não sendo área: aparece para quem tem Aprovar em Transacional ou em Cobrança › Gestão, e para o Master.
- **Tours** seguem a área de cada tour.

#### QA.7 Emissão de cobrança (retirada)

O Tide decidiu (resposta b): Emissão tem só **Incluir**, que vale sozinho, e nenhuma caixa marca outra, salvo Incluir ou Aprovar marcarem Visualizar nas áreas que têm Visualizar. A ADR segue isso.

#### QA.8 Core em Node ou C# (fechada)

**Decidido pelo Tide em 18/12:** core em Node com TypeScript, e um BFF só para o IB web e o app. O core usa o catálogo e a função de permissão do contrato direto; o catálogo segue como dado puro, com casos de teste em tabela.

### E14 Acessos e multi-tenant: o que o Tide decidiu (Tide)

Épico estrutural aprovado. Definição em [E14](produto/epicos/E14-acessos-e-multitenant.md); prioridade e etapas no [roadmap](01-roadmap.md).

- **Hierarquia.** A Sinergia vende a solução e é dona da retaguarda. Dentro dela ficam os **parceiros** (empresas que querem virar banco). Dentro de cada parceiro, as **empresas** com suas **contas**. Em cada conta, **usuários** com **perfis**.
- **Um mesmo CPF** pode acessar várias contas, inclusive em parceiros diferentes, e escolhe a conta ao entrar.
- **Cada parceiro é identificado pelo subdomínio** (parceiro.sinergia.com.br) e o CMS carrega a marca dele.
- **Permissão por funcionalidade.** Cada perfil tem, por funcionalidade, níveis como visualizar, editar e somente leitura. Se o perfil não pode visualizar, por exemplo, Pix, **o item some do menu e a rota é bloqueada**. Vale no IB web e no app.

### E14: suposições do PM (valem até o Tide corrigir)

São regras que o pedido do Tide não cobre e que o PM assumiu para poder escrever as histórias. Cada uma é fácil de reverter.

- **S1. Mesmo CNPJ em dois parceiros são dois cadastros independentes.** Por quê: as empresas ficam "dentro de cada parceiro" e um parceiro não pode ver o outro (RN-02, RN-05).
- **S2. A permissão vem antes do cadeado da vitrine.** Sem permissão, o item some, sem cadeado. Com permissão e recurso bloqueado na demonstração, continua o cadeado. Por quê: o cadeado é recurso de demonstração comercial, a permissão é regra do banco (RN-22).
- **S3. "Some do menu" vale em todos os pontos de entrada** da funcionalidade: menu lateral, menu do avatar, atalhos, cartões da Home, busca, links, avisos com destino e tours. Por quê: esconder só o menu deixaria o Pix aparecendo na Home (RN-23).
- **S4. Perfil e alçada valem por conta.** A mesma pessoa pode ser Administrador numa conta e Consulta em outra. Por quê: o usuário e o perfil ficam "em cada conta" (RN-10).
- **S5. O servidor também recusa.** Esconder o item e bloquear a rota na tela não bastam: o BFF recusa toda consulta e operação sem permissão, no web e no app. Por quê: um perfil só de tela é enfeite, e a regra pede que a rota seja bloqueada de verdade (RN-21). O arquiteto confirma o desenho.

### E14: matriz de permissões, decisões do PM a partir do protótipo (valem até o Tide corrigir)

Base: protótipo do Figma web "Gestão de acessos" (capturado em 18/12/2026) e as regras do Tide. Matriz completa, tela a tela, em [matriz-de-permissoes.md](produto/conta/matriz-de-permissoes.md); regras RN-29 a RN-42 no [E14](produto/epicos/E14-acessos-e-multitenant.md). O PM decidiu pelo padrão de mercado e **só levou ao Tide as quatro dúvidas reais abaixo (Q14.13 a Q14.16)**.

- **Dois tipos de acesso e matriz por usuário.** Master (tudo, sem matriz) e Operador (só o que estiver marcado). Os 4 perfis fixos do código saem; a migração é Administrador → Master, os demais → Operador com a matriz equivalente. Por quê: é o que o protótipo mostra e o que o Tide descreveu (RN-29, RN-30, RN-17).
- **Seis linhas e quatro permissões, como no protótipo.** Transacional, Extrato, Limites, Cobrança › Emissão, Cobrança › Gestão e Tarifas; Visualizar, Incluir/alterar/excluir, Alterar (só Limites) e Aprovar (RN-31).
- **Botões de ação ficam ocultos, não desabilitados.** O Tide aceitou as duas formas. Por quê: coerente com "o item some" e evita botão cinza sem explicação. Rota só de ação (por exemplo, pagar com Pix) é bloqueada com Visualizar; tela mista (lista mais ação) abre em leitura (RN-33).
- **Exportar, baixar, copiar e compartilhar o que já se vê são leitura.** Por quê: o Tide diz que quem só visualiza "vê extrato e consultas".
- **Cobrança › Emissão só tem Incluir, sem Visualizar** (protótipo). Quem só emite não vê painel, boletos, pagadores nem links; é segregação de funções de propósito (RN-37). É a única exceção à regra "não se age sobre o que não se vê".
- **DDA é de Transacional**, mesmo com a rota sob Cobrança no código (a variante detalhada do protótipo o põe em Transferências e pagamentos).
- **"Aprovações" não é uma linha da matriz.** O item aparece para quem tem Aprovar em Transacional ou em Cobrança › Gestão (e o Master), e cada aba mostra só o que a pessoa aprova (RN-35).
- **Gestão de acessos é só do Master**, porque o Operador não tem essa linha. Antes havia "administrar" na matriz; ele some (RN-29, RN-40).
- **Telas fora do protótipo ficam só com o Master** enquanto o Tide não responde a Q14.15. Por quê: "Operador só o que estiver marcado". Itens do mínimo de todos (Início, Meu perfil, Segurança, Notificações, Ajuda, Trocar de conta, Encerrar sessão) ficam fora da matriz, como a recomendação da Q14.8.
- **Tentativa recusada pelo servidor é registrada** (quem, quando, qual operação) no histórico de segurança da conta. Por quê: padrão de mercado para detectar uso indevido (RN-39).
- **Acesso mínimo e LGPD.** Dar a cada pessoa só o que a função exige segue o princípio da necessidade e as medidas de segurança da LGPD (Lei 13.709/2018, art. 6º, III e VII, e art. 46). Consulta em 18/12/2026; **verificar** a redação do art. 46 no texto compilado do Planalto antes de citar em documento externo.

### E14: as 12 perguntas respondidas pelo Tide em 18/12/2026 (Tide)

Fonte: ligação das 18h37 às 19h15 (arquivo `handoff-retaguarda-E14-E15.md`) e respostas às 19h40, que valem sobre o arquivo. Texto completo, com a origem de cada decisão (Tide, aceito ou proposta), no [E14](produto/epicos/E14-acessos-e-multitenant.md), seção "Decisões do Tide de 18/12/2026".

| Pergunta                               | Decisão (18/12/2026)                                                                                                                                             | Estado                                                |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Q14.1 Quem cria e edita acessos        | A Sinergia cria o parceiro e abre as contas; o Master de cada conta cria usuários e dá permissões no IB.                                                         | Fechada                                               |
| Q14.2 Perfis padrão                    | Sem perfis da empresa: perfil **por usuário**; sem cópia por empresa e sem "Reaplicar modelo" (substitui a escolha da ligação, 19h40).                           | Fechada                                               |
| Q14.3 Níveis de permissão              | Caixas por área do menu: Visualizar, Incluir/alterar/excluir, Aprovar e, só em Limites, Alterar; Visualizar é a base.                                            | Fechada                                               |
| Q14.4 Alçada                           | A conta define quantos aprovadores cada faixa exige; o valor de alçada é por usuário.                                                                            | Fechada                                               |
| Q14.5 CPF em vários parceiros          | Identidade única (CPF, senha, token) com vínculos a parceiros; o domínio define o parceiro; só as contas dele.                                                   | Fechada                                               |
| Q14.6 Sinergia e dados dos clientes    | Acesso total com log e motivo obrigatório; edita permissões no lugar do Master (com log).                                                                        | Fechada; visibilidade do log ao parceiro **[aberto]** |
| Q14.7 Quem opera a retaguarda          | Só a Sinergia, retaguarda completa; a do parceiro será um recorte depois.                                                                                        | Fechada                                               |
| Q14.8 Mínimo e conta sem administrador | Sempre pelo menos um Master; troca só pela Sinergia; sem permissão vê Meu perfil, Dados cadastrais, Sair e contato do Master.                                    | Fechada; resto do mínimo **[aberto]**                 |
| Q14.9 Endereço do parceiro             | Campo domínio no cadastro; `*.localhost` em dev, subdomínio coringa na demo, domínio próprio depois.                                                             | Fechada                                               |
| Q14.10 Mudança de permissão            | Vale no próximo login; botão "Encerrar todas as sessões" na retaguarda e no IB.                                                                                  | Fechada                                               |
| Q14.11 Suspensão                       | Ninguém entra, dado só na retaguarda; parceiro suspenso mostra página de indisponibilidade sem login e **sem marca**; empresa suspensa bloqueia depois do login. | Fechada                                               |
| Q14.12 App                             | Um app por parceiro nas lojas, código único, build por parceiro, pipeline, **Expo** com EAS Update.                                                              | Fechada                                               |

Respostas de 19h40: (a) perfil por usuário; (b) nenhuma caixa marca outra sozinha, Emissão só Incluir, Tarifas só Visualizar; (c) Sinergia edita permissões no lugar do Master, com log; (d) motivo obrigatório; (e) página sem marca; (f) aprovadores em paralelo, reprovação reabre a mesma solicitação, papéis configuráveis; (g) painel de apps no Dashboard e aba "App nas lojas"; (h) Expo com EAS Update. Decisões extras X1 a X13 no E14. As perguntas D1 a D5 (CMS) são do E15, registradas no cartão P43.

**Atualização do PM (18/12/2026):** o texto de proposta que aparece nas "Suposições do PM" acima fica valendo onde não conflita. Conflitos resolvidos pelo Tide: S4 (perfil e alçada por conta) continua valendo por vínculo; o "mínimo de todos" da matriz fica reduzido ao que o Tide listou (itens extras **[aberto]**); onde o texto acima diz "perfis" ou "subdomínio", leia "permissão por usuário" e "domínio".

### E14: o que ainda está aberto

- **Q14.13 a Q14.16** (abaixo): sem resposta do Tide; vale a recomendação do PM até ele responder.
- **Mínimo de todos:** se Início, Segurança, Notificações, Ajuda e Trocar de conta entram além do que o Tide listou; e se "Dados cadastrais" é o cadastro da pessoa ou os dados da empresa.
- **Permissões:** lista completa de áreas da matriz (o print está cortado); se o Alterar de Limites marca Visualizar sozinho (proposta: sim).
- **Workflow de aprovação (resposta f):** onde se configura (tela e quem configura) os aprovadores em paralelo e os papéis (gerente comercial, diretores, CEO/COO).
- **Log da Sinergia:** se o parceiro vê o log de acesso aos dados dos clientes.
- **Onboarding:** KYC e documentos exigidos, se a abertura passa por aprovação, quem são os usuários iniciais, o que a conta herda do parceiro.
- **Gestão de contas:** tema Boletos registrados, lista de temas, significado de "Aprovadores" e de "Excluir", quais lotes pedem aprovação.
- **Telas em prévia** da retaguarda (Onboarding, Ficha cadastral, Download, Logs, Parametrizações, Solicitações Gerais, Ajuda), a definir com o design; e o Figma da retaguarda, que o assistente não conseguiu abrir.
- **App:** o checklist das contas de desenvolvedor de cada parceiro (Apple e Google) e o alerta de rejeição por e-mail (proposta) seguem para o arquiteto e o PO da retaguarda.

### E14: perguntas ao Tide (histórico das opções; Q14.1 a Q14.12 respondidas, Q14.13 a Q14.16 em aberto)

Cada pergunta tem opções e a recomendação do PM. **Atenção:** os textos de Q14.1 a Q14.12 abaixo são o histórico das opções; a decisão final é a da tabela acima. Para aceitar as quatro abertas, responda "ok, recomendações"; para mudar uma, responda com o número e a letra (por exemplo, "Q14.13 B").

**Atualização de 18/12/2026 (matriz de permissões).** O protótipo **respondeu a Q14.3** e **tirou o objeto das Q14.1 e Q14.2** (não há perfis nomeados; a permissão é por usuário e quem edita é o Master da conta). Entram as **Q14.13 a Q14.16**, as únicas dúvidas reais da matriz.

Resumo das opções (Q14.1 a Q14.12: **respondidas em 18/12/2026**, a "Recomendação" de cada linha é só o histórico):

- **Q14.1 · Quem cria e edita perfis: Sinergia, parceiro ou empresa?** **Perde o objeto por ora** (sem perfis nomeados, o Master da conta edita a matriz de cada usuário). Volta se o Tide quiser perfis-modelo. A recomendação original (C, em camadas) vale para esse dia.
- **Q14.2 · Perfis padrão: por parceiro ou por empresa?** **Perde o objeto por ora**, pelo mesmo motivo. A recomendação original (B, cópia por empresa) vale se perfis-modelo entrarem.
- **Q14.3 · Quais são os níveis de permissão e em que granularidade?** **Respondida pelo protótipo:** opção C, que na prática é a B com granularidade por área: Visualizar; Incluir, alterar e excluir; Alterar (só em Limites); Aprovar. Detalhe na matriz.
- **Q14.4 · A alçada de valor é do perfil ou do usuário?** Recomendação: A, do usuário, por conta, como hoje. Destrava: H14.9.
- **Q14.5 · CPF em vários parceiros: o que vê ao entrar? Senha e token?** Recomendação: A, só as contas do parceiro do endereço, com credenciais por parceiro. Destrava: modelo do arquiteto e H14.6.
- **Q14.6 · A Sinergia acessa dados dos parceiros? Com que trilha?** Recomendação: B, leitura com motivo e trilha visível ao parceiro. Destrava: modelo do arquiteto e H14.14.
- **Q14.7 · Quem opera a retaguarda e quem cadastra empresas e contas?** Recomendação: A na primeira entrega, desenhado para B. Destrava: modelo do arquiteto e F14.1.
- **Q14.8 · Há acessos mínimos de todos? A conta pode ficar sem administrador?** Recomendação: B nas duas, mínimo fixo e nunca sem administrador. Destrava: H14.8 e H14.10.
- **Q14.9 · Endereço do parceiro: só subdomínio ou domínio próprio?** Recomendação: A agora, B depois. Destrava: DNS, certificado e F14.2.
- **Q14.10 · Mudança de permissão com a pessoa dentro: quando vale?** Recomendação: A, na próxima ação. Destrava: H14.11.
- **Q14.11 · Parceiro ou empresa suspensos: o que acontece?** Recomendação: A, ninguém entra e os dados ficam. Destrava: H14.1 e H14.5.
- **Q14.12 · Como o app identifica o parceiro?** Recomendação: decidir quando o app entrar em fila; tende a A. Não bloqueia o web. Destrava: H14.12.
- **Q14.13 · Transacional é uma linha ou oito itens (PIX, TED, TEF, Pagamentos, DDA, CNAB, Planilhas e Favorecidos)?** Recomendação: C, uma linha agora com as telas já etiquetadas para dividir depois. Destrava: F14.4 e a matriz.
- **Q14.14 · O saldo é parte do Extrato?** Recomendação: B, vê o saldo quem tem Visualizar em Extrato ou em Transacional. Destrava: H14.15.
- **Q14.15 · Cartões, Crédito, Multicontas, Dados cadastrais e Documentos: só Master ou entram na matriz?** Recomendação: A, só Master por enquanto. Destrava: F14.5 e os POs de Cartões e Crédito (em espera).
- **Q14.16 · O Master aprova a própria operação e altera a própria matriz e alçada?** Recomendação: A, não: o Master segue as mesmas travas. Destrava: H14.8, H14.16 e RN-38.

#### Q14.1 Quem cria e edita perfis?

> **Atualização de 18/12/2026:** o protótipo não tem perfis nomeados; a permissão é por usuário e quem a edita é o Master da conta. A pergunta perde o objeto por ora e volta se o Tide quiser perfis-modelo.

Hoje há 4 perfis fixos. O Tide quer permissão de verdade, o que pede perfis editáveis. A pergunta é quem muda.

- **A. Só a Sinergia.** Catálogo único de perfis, igual para todos os parceiros. Ninguém mais edita.
- **B. Sinergia e parceiro.** A Sinergia define as funcionalidades e os perfis-modelo; o parceiro ajusta os perfis que oferece às suas empresas; a empresa só escolhe entre eles.
- **C. Em camadas até a empresa.** A Sinergia define as funcionalidades e os modelos; o parceiro limita o que suas empresas podem receber; o administrador de cada empresa cria e edita os perfis da própria empresa dentro desse limite.

**Recomendação: C, em duas etapas.** Primeiro a empresa edita os seus perfis (é o que o dia a dia pede); o limite do parceiro entra depois. Quem conhece as funções do time é a empresa; o parceiro só precisa dizer o que vende; a Sinergia fica com o catálogo. Cada nível só concede o que recebeu do de cima.

#### Q14.2 Perfis padrão: por parceiro ou por empresa?

> **Atualização de 18/12/2026:** sem perfis nomeados no protótipo, a empresa nova nasce com o primeiro usuário Master e sem perfis de partida. A pergunta perde o objeto por ora.

Toda empresa nova precisa nascer com perfis (hoje, Administrador, Aprovador, Operador e Consulta).

- **A. Por parceiro, compartilhados.** O parceiro mantém um conjunto; todas as suas empresas usam o mesmo, e mudar um perfil muda para todas.
- **B. Por empresa, por cópia.** Há perfis-modelo (da Sinergia e, se a Q14.1 permitir, do parceiro). Ao criar a empresa, o banco copia os modelos para ela; depois cada empresa edita só os seus. Mudar o modelo não altera empresas já criadas.
- **C. Sem perfis de partida.** A empresa começa vazia e monta os seus.

**Recomendação: B.** Cada empresa muda sem afetar as outras, e uma mudança no modelo não mexe nas permissões de empresas em produção sem aviso. Custo: corrigir um modelo não corrige quem já copiou.

#### Q14.3 Níveis de permissão e granularidade

> **Respondida em 18/12/2026 pelo protótipo (opção C, que na prática é a B com granularidade por área):** Visualizar (somente leitura); Incluir, alterar e excluir; Alterar (só em Limites); Aprovar. Seis linhas: Transacional, Extrato, Limites, Cobrança › Emissão, Cobrança › Gestão e Tarifas. Veja a [matriz](produto/conta/matriz-de-permissoes.md). O que ficou de fora do protótipo é a Q14.13 e a Q14.15.

O Tide citou "visualizar, editar e somente leitura" como exemplos. Hoje a matriz tem consultar, incluir, aprovar e administrar, em 8 áreas. "Visualizar" e "somente leitura" parecem se sobrepor. **A captura da tela "Gestão de acessos" do Figma deve confirmar os tipos; esta pergunta só fecha depois dela.**

Níveis:

- **A. Escala única por funcionalidade:** Sem acesso, Somente leitura, Editar. Aprovar e administrar viram funcionalidades próprias.
- **B. Ações independentes:** Visualizar é a chave-mestra (sem ela, o item some e a rota bloqueia); sobre ela vêm Editar ou incluir, Aprovar e Administrar. "Somente leitura" é ter só Visualizar.
- **C. Exatamente o que o Figma mostrar,** mesmo que difira de A e B.

Granularidade:

- **G1. Por área do menu** (Pix, Cobrança, Extrato...). As 8 de hoje, mais as que faltam na matriz (Crédito, Tarifas e Multicontas, por exemplo).
- **G2. Por tela dentro da área** (Pix › Pagar, Pix › Chaves).

**Recomendação: B com G1,** com as telas filhas herdando a área (RN-15). Preserva a matriz de hoje (consultar vira visualizar) e deixa G2 para onde fizer sentido. Reavaliar com a captura.

#### Q14.4 A alçada é do perfil ou do usuário?

Hoje a alçada é do usuário, em R$ (H12.2.b), e Aprovações e as filas já a usam.

- **A. No usuário.** Cada pessoa tem o seu valor, por conta. O perfil só diz se ela pode aprovar.
- **B. No perfil.** O perfil traz o teto ("Aprovador até R$ 10 mil"); todos do perfil têm o mesmo.
- **C. Nos dois.** O perfil traz um teto máximo e o usuário recebe um valor até esse teto.

**Recomendação: A.** É como o banco funciona hoje, evita criar um perfil para cada faixa de valor, e o teto por perfil (C) pode ser somado depois se algum parceiro pedir. Em qualquer opção, a alçada só vale para quem tem permissão de aprovar (RN-20).

#### Q14.5 CPF em vários parceiros: o que vê ao entrar?

O Tide disse que o mesmo CPF acessa contas de parceiros diferentes e escolhe a conta ao entrar. Falta dizer **por onde** entra e o que a lista mostra.

- **A. Por parceiro.** A pessoa entra pelo subdomínio de um parceiro e vê só as contas dele. Para as de outro parceiro, entra pelo subdomínio do outro.
- **B. Lista única.** Entra por qualquer subdomínio e vê as contas de todos os parceiros; ao escolher uma de outro parceiro, é levada ao subdomínio dele, com a marca dele.

E a segunda parte: **senha e token** são da pessoa (um CPF, um conjunto, vale em todos os parceiros) ou de cada parceiro?

**Recomendação: A, com senha e token por parceiro.** Um banco não deve mostrar, na sua marca, que a pessoa tem conta em outro banco (são concorrentes em potencial e é dado pessoal), e uma senha vazada ou trocada num parceiro não afeta o outro. A parte de credenciais é a recomendação de menor certeza: o po-seguranca deve opinar quando for ativado. Se o Tide quiser uma "central" com um único login para tudo, a resposta é B.

#### Q14.6 A Sinergia acessa dados dos parceiros? Com que trilha?

Hoje a retaguarda ajusta saldo e simula a compensação de boleto, mas só em dados simulados.

- **A. Não.** A Sinergia só cadastra o parceiro e vê números agregados; empresas, contas e usuários não ficam visíveis.
- **B. Só leitura, com motivo.** O operador abre a empresa ou conta de um parceiro em leitura, informando o motivo (por exemplo, um chamado). O registro (quem, quando, qual conta, motivo) fica visível ao parceiro.
- **C. Leitura e operação, com trilha.** Como B, e o operador também pode operar (ajustar saldo, simular eventos), tudo registrado.

**Recomendação: B para a plataforma real; C só no ambiente de demonstração,** que é onde a retaguarda de hoje opera. Por quê: sigilo bancário e LGPD (a validar com o jurídico), e o parceiro precisa poder mostrar ao seu cliente quem viu os dados.

#### Q14.7 Quem opera a retaguarda e quem cadastra empresas e contas?

O Tide disse que a Sinergia é dona da retaguarda. Falta saber se os parceiros também têm operadores.

- **A. Só a Sinergia opera,** para todos os parceiros e empresas.
- **B. Uma retaguarda, duas visões.** Operadores da Sinergia veem todos os parceiros; operadores do parceiro veem só o seu e cadastram as empresas, contas e usuários dele.
- **C. Uma retaguarda por parceiro.**

**Recomendação: A na primeira entrega, com o desenho já pronto para B** (cada operador pertence a um nível da hierarquia). C duplica sistema e manutenção. As permissões dos operadores ficam numa lista fixa e curta no começo; o editor de perfis serve a eles depois.

#### Q14.8 Acessos mínimos e conta sem administrador

Duas partes.

- **(a) Há funcionalidades que toda pessoa sempre tem, qualquer perfil?** A: nenhuma, tudo é configurável. B: um mínimo fixo (Início, Meu perfil, Segurança, Notificações, Ajuda, Trocar de conta e Encerrar sessão), o resto é configurável.
- **(b) A conta pode ficar sem ninguém que administre acessos?** (Com o protótipo, quem administra acessos é o Master.) A: pode (a retaguarda resolve). B: não; o banco recusa bloquear, trocar o perfil ou tirar a permissão do último administrador.

**Recomendação: B nas duas.** Sem o mínimo, a pessoa pode ficar presa, sem como sair ou trocar de conta. E (b) amplia a regra que já existe de que ninguém bloqueia a si mesmo (H12.2.f).

#### Q14.9 Endereço do parceiro

- **A. Só subdomínio da Sinergia** (parceiro.sinergia.com.br), com nomes reservados e fixo depois de publicado.
- **B. Subdomínio e, depois, domínio próprio opcional** (por exemplo, banco.parceiro.com.br).
- **C. Domínio próprio do parceiro desde o início.**

**Recomendação: A agora, B como evolução.** O arquiteto desenha a ligação parceiro e endereço já pensando em B. C exige certificado e DNS de cada parceiro antes do primeiro cliente.

#### Q14.10 Mudança de permissão com a pessoa dentro do banco

- **A. Na próxima ação.** Quem já está dentro passa a ter a permissão nova na próxima navegação ou operação, sem sair.
- **B. No próximo login.**
- **C. Imediato ao tirar, no próximo login ao dar.**

**Recomendação: A.** Tirar um acesso e a pessoa seguir usando até sair é um furo. O mesmo vale para bloquear um usuário.

#### Q14.11 Parceiro ou empresa suspensos

- **A. Ninguém entra.** Login recusado e sessões abertas encerradas; dados e contas mantidos; reativar devolve tudo.
- **B. Só leitura.** Entra e consulta, mas não opera.
- **C. Só impede novos logins,** sem encerrar sessões abertas.

**Recomendação: A,** para parceiro e para empresa. É o mais simples de explicar e testar. Encerrar ou arquivar um parceiro fica fora do E14.

#### Q14.12 Como o app identifica o parceiro?

O web identifica o parceiro pelo subdomínio; o app não tem endereço. **Não bloqueia o web.**

- **A. Um app por parceiro.** Cada banco publica o seu, com a marca e o parceiro embutidos.
- **B. Um app único da Sinergia.** A pessoa informa o banco (código ou nome) no primeiro acesso e o app carrega a marca do CMS.
- **C. Um app único que descobre o parceiro pelo CPF.** Só combina com a resposta B da Q14.5.

**Recomendação: decidir quando o app entrar em fila.** Para marca branca de verdade, A é o que o parceiro espera (app na loja com o nome dele), mas custa uma publicação por parceiro; B é mais barato de manter.

#### Q14.13 Transacional: uma linha ou oito itens?

O protótipo tem duas versões. A **matriz principal** tem uma linha só, "PIX, TED, TEF e pagamentos", com Visualizar, Incluir/alterar/excluir e Aprovar (o texto de ajuda de Visualizar cita o painel Pix, o painel de Transferências e pagamentos, QR Codes, chaves e favorecidos). A **variante detalhada** (o modal "Novo usuário" em Dados cadastrais, provavelmente anterior) tem uma permissão para cada item: PIX, TED, TEF, Pagamentos, DDA, CNAB, Planilhas e Favorecidos, e CNAB e Planilhas só com Visualizar.

- **A. Uma linha** (matriz principal). Quem executa Pix também executa TED, TEF e pagamentos.
- **B. Oito itens** (variante detalhada). Dá para liberar só Pix, ou só pagamentos. A matriz fica longa, e CNAB e Planilhas só com Visualizar impediriam enviar lote, o que parece incoerente.
- **C. Uma linha agora, com cada tela já etiquetada com a subárea** (PIX, TED, TEF, pagamentos, DDA, favorecidos, planilhas). Se o Tide quiser dividir depois, não se refaz nada.

**Recomendação: C.** A matriz principal é a mais recente e a mais coerente; dividir depois custa pouco se as telas já levarem a etiqueta. O risco de A e C é a mesma pessoa mexer em todas as modalidades; ele é reduzido pelos Limites por tipo (Pix, TED, TEF, Pagamentos) e pela alçada. Se o Tide quiser separar já, a resposta é B, e a matriz vira oito linhas com Visualizar e Incluir.

#### Q14.14 O saldo é parte do Extrato?

Hoje o saldo aparece no topo de toda tela e no Extrato. O Tide disse que com só Visualizar a pessoa "vê saldo, extrato e consultas", mas não disse de qual linha o saldo depende.

- **A. Saldo é do Extrato.** Vê o saldo só quem tem Visualizar em Extrato. Quem só paga Pix (Transacional) não vê o saldo.
- **B. Extrato ou Transacional.** Vê o saldo quem tem Visualizar em Extrato **ou** em Transacional. Quem só tem Cobrança, Limites ou Tarifas não vê.
- **C. Todos veem o saldo** (entra no mínimo de todos).

**Recomendação: B.** Quem executa um pagamento precisa saber se há saldo; negar o saldo a ele geraria erro de "saldo insuficiente" sem explicação. Quem só emite boleto ou consulta tarifas não precisa dele, e mostrá-lo a todos vai contra a mínima necessidade de acesso (LGPD, Lei 13.709/2018, art. 6º, III; consulta em 18/12/2026, **verificar** a redação). Sem a permissão, o campo some do topo, sem "Saldo indisponível" (o texto e o desenho são do design). Vale também para o saldo de cada conta em Multicontas.

#### Q14.15 Áreas do IB que o protótipo não tem na matriz

O IB tem telas sem linha na matriz do protótipo: **Cartões, Crédito, Multicontas, Dados cadastrais e Documentos** (e Gestão de acessos, que o protótipo põe só no Master). Crédito aparece na variante detalhada do protótipo como um grupo de permissões, mas não na matriz principal. As pendências de Crédito (contratação acima de R$ 50.000,00) entram hoje na fila de Aprovações.

- **A. Só Master por enquanto.** O Operador não vê nenhuma delas, como manda "Operador só o que estiver marcado". Cada PO (Cartões e Crédito estão em espera) propõe a linha quando for ativado.
- **B. Linhas novas na matriz agora:** por exemplo, Cartões (Visualizar e Incluir), Crédito (Visualizar, Incluir e Aprovar), Multicontas (Visualizar) e Dados cadastrais (Visualizar).
- **C. Leitura aberta a todos** em Multicontas e Dados cadastrais; o resto só Master.

**Recomendação: A.** Segue a regra do Tide ao pé da letra, não inventa permissão que o protótipo não tem e não bloqueia nada: o Master vê tudo. Pesa a favor: Dados cadastrais traz dados pessoais dos representantes legais, e crédito e cartão movimentam dinheiro e limite. Efeito para o Operador: não vê Cartões, Crédito, Multicontas, o cartão da empresa e o cartão Multicontas da Home; "Trocar de conta" continua no menu do avatar. Se o Tide preferir B, o PM escreve as linhas com o PO de cada área.

#### Q14.16 O Master aprova a própria operação e altera a própria matriz e alçada?

O Tide disse que o Master "pode tudo, inclusive criar e editar usuários e aprovar". O E9 já manda que quem opera não seja quem aprova, e a H12.2.f já impede o usuário de se bloquear.

- **A. Master com as mesmas travas.** Não aprova o que ele mesmo iniciou; aprova só dentro da alçada cadastrada; não altera a própria matriz, tipo de acesso nem alçada (outro Master faz); a conta nunca fica sem Master.
- **B. Master sem travas.** Aprova o que iniciou, sem alçada, e edita a si mesmo.
- **C. Meio-termo.** Não aprova o que iniciou, mas pode editar a própria alçada, com registro.

**Recomendação: A.** É o padrão de mercado em banco PJ (controle por quatro olhos e segregação de funções) e é o que o E9 já diz; "pode tudo" vale para o que cabe nas travas. Referência normativa: a segregação de funções é prática de controles internos das instituições (Resolução CMN nº 4.968/2021; consulta em 18/12/2026). **Verificar** o artigo e a vigência: a pesquisa apontou que o item de segregação foi tratado depois pela Resolução Conjunta MF/CMN nº 18/2025 (efeitos a partir de 01/01/2026), o que não foi confirmado na fonte oficial (bcb.gov.br). Efeito de A: empresa com um só Master não aprova as próprias operações acima da alçada; ela precisa de um segundo Master ou de um Operador com Aprovar. Caso de empresa de uma pessoa só: o PM propõe tratar na abertura da empresa, com o po-seguranca (em espera) opinando quando for ativado.

### E14: decisão do PM sobre a ordem de entrada (proposta)

- **Primeiro o parceiro, depois a pessoa, depois o que ela pode** (hierarquia e marca, escolha de conta, permissão no servidor, menu e rotas). Motivo, critérios e etapas no [roadmap](01-roadmap.md).
- **A regra no servidor entra antes de esconder o menu.** Esconder sem recusar no servidor seria só enfeite.

## 14/12/2026

### CI mais econômico: automações 1 a 4 (Tide)

- **PR só de documentação ou de testes unitários não roda testes de navegador.**
- **PR roda os testes de navegador só da área alterada** (e de quem usa o código dela, mais a varredura e a regressão). Mudança em arquivo comum roda tudo.
- **O envio para `develop` e `main` e os PRs para `main` rodam sempre a bateria completa.**
- **Guarda do repositório limpo no CI:** PR com arquivo de processo fica vermelho.
- **Resumo dos testes comentado no PR**, para o agente não ler o log inteiro.
- Detalhes e as outras 7 automações propostas: [licoes-aprendidas.md](licoes-aprendidas.md).

### Arquitetura atualizada: oito projetos (Tide)

- **Retaguarda com BFF próprio.** Novo projeto `apps/bff-retaguarda`: confere o crachá de operador e chama a API de administração do core. A retaguarda não fala direto com o core (substitui o item da decisão abaixo).
- **Core e BFFs em Node com TypeScript**, com contrato do core em OpenAPI e as regras de dinheiro (centavos inteiros, validação de entrada, transações, idempotência, lançamentos imutáveis).
- **Ferramentas confirmadas:** npm workspaces e app em React Native com Expo.
- Desenho e estado de cada passo: [arquitetura.md](arquitetura.md).

### Monorepo com sete projetos e pacotes compartilhados (Tide)

Desenho completo: artefato "Arquitetura do monorepo" (14/12). Começa só depois dos cartões em andamento (P18/P18b, P23/P23b e P23c).

- **Projetos em `apps/`.**
  - **comercial**: landing e Monte seu banco, com prévia própria.
  - **ib**: o Internet Banking.
  - **cms**: cadastro de cada cliente (logo, nome, cores, imagens, layout do login).
  - **bff**: porta única do IB e do app. Guarda só sessão e cache, nunca dados de negócio.
  - **core**: core bancário simulado, único dono do banco de dados. Contas, saldos e lançamentos; transferência debita uma conta e credita outra.
  - **retaguarda**: sistema dos operadores (clientes, contas, ajuste de saldo, simulação de eventos como compensação de boleto). Fala direto com o core por uma API de administração com permissão de operador, sem passar pelo BFF dos clientes.
  - **app**: aplicativo de celular.
- **Pacotes em `packages/`.** `ui` (design system, componentes e catálogo), `tema` (paleta, contraste, claro e escuro) e `contratos` (o que o BFF promete entregar). Pacotes só usam uns aos outros, nunca um projeto de `apps/`.
- **Fronteiras (checagem automática no CI a partir do passo 3).**
  - Comercial e IB não se usam em nenhum sentido.
  - A marca do cliente sempre vem do CMS.
  - Até o CMS, Comercial e IB rodam na mesma origem por encaminhamento do servidor do Comercial.
  - Só o BFF e a retaguarda falam com o core.
  - O app usa tema, contratos e BFF, não os componentes web.
- **A prévia do Comercial não carrega o IB (Tide).** O Comercial terá telas de prévia próprias, montadas com os componentes compartilhados e dados fictícios. Ele nunca embute nem carrega o IB. A prévia atual por iframe do portal (P18/P18b) é provisória e sai no passo 3.
- **Banco de dados (Tide).** Supabase (PostgreSQL), pertence ao core. Sem regras dentro do banco (nem funções nem gatilhos): as regras ficam no código do core. O acesso automático do navegador ao banco fica desligado e a chave fica só no core.
- **Ordem da migração.**
  1. Mover o projeto atual para `apps/ib` sem mudar nada; todos os testes verdes.
  2. Extrair `ui`, `tema` e `contratos` para `packages/`.
  3. Separar o Comercial do IB, com prévia própria, e ligar a checagem de fronteiras.
  4. Criar o CMS; a marca sai do navegador.
  5. Core simulado e BFF juntos (o core primeiro).
  6. Retaguarda.
  7. App.
- **Ferramentas (propostas).** npm workspaces (Turborepo só se os testes ficarem lentos); Node com TypeScript no BFF e no core; React Native com Expo no app.
- **Por quê.** Cada produto evolui e é publicado separado, e o IB pode um dia ser vendido sozinho (SaaS ou código) sem desmontar nada. Em aberto: SaaS ou entrega de código.

## 12/12/2026

### Identidade das páginas do design system (Tide)

- Componentes e Tokens e marca usam o logo, a paleta, a tipografia e a escala da Sinergia Soft. A personalização do banco fica em Monte seu banco.

### Novo modelo de trabalho até a demonstração de 14/12 (Tide: "Sim, pode começar")

- **Papéis.** O Claude (Opus) é PO, arquiteto, QA e orquestrador: escreve critérios e cartões de tarefa, revisa (code review e security review), testa e faz o merge na `develop`. Não coda funcionalidade. O desenvolvimento é do Codex (dev sênior, raciocínio médio; alto na base e na Cobrança) e do Claude Code (dev júnior, Sonnet), cada um num terminal no computador do Tide, como líder que abre subagentes paralelos (1 a 6 por cartão, cada um numa subpasta).
- **Pipeline local.** A comunicação é uma pasta de trabalho local, fora do Git, com Kanban, cartões e logs; cada dev roda um loop visível de 5 em 5 minutos e o Claude acompanha de 10 em 10. O Tide não acompanha a execução: vê o produto pronto e só é chamado para bloqueios.
- **Merge só neste fim de semana.** O código entra na `develop` pelo porteiro técnico do Claude (pipeline verde, revisões, testes de navegador), sem esperar a tela. No domingo o Tide valida na tela; a `main` só recebe o que ele aprovar.
- **Escopo.** Todo o código no sábado; domingo de refino; segunda a demonstração roda no computador do Tide. Plano: `entregas/plano-entrega-ib-completo.html`. Contrato da base: `produto/contrato-ib.md`.
- **Publicação e BFF ficam para depois.** Nada é publicado agora (Vercel ou Cloudflare, e um BFF com APIs simuladas, numa fase seguinte).
- **GitHub limpo e profissional** (Tide: "o GitHub tem que ter um trabalho muito bem estruturado"). O repositório pode ser baixado por quem for ver o produto, então nada do processo local entra nele: pasta de orquestração, cartões, logs, pastas de trabalho dos agentes, rascunhos, prints e resultados de teste. As regras de ignorar cobrem isso e o Claude confere em cada PR que só há código e documentação do produto.

### E6 Pix: finalizado (Tide: tela inicial, Receber, Enviar, Minhas chaves e Pix agendado "Aprovado"; Ler QR Code e área branca: "ok para as 2 perguntas")

- PRs 24, 27, 31, 30, 29, 28 e 36 juntados no develop. H6.7 Extrato Pix e H6.8 Devolver Pix ficam para a próxima rodada.
- O Ler QR Code passou a aceitar PNG, JPG, WEBP e GIF: a sigla de um formato de imagem coincidia com um termo proibido do projeto e foi retirada.

### E6 Pix em 6 agentes paralelos (Tide: "Pode seguir assim")

- Agente 1 entrega a base (tela inicial, rotas, dados, componentes comuns) e o contrato; depois os agentes 2 a 6 constroem Pagar, Ler QR Code, Cobrar, Minhas chaves e Pix agendado ao mesmo tempo, cada um na sua pasta e branch. Um agente de QA testa no navegador contra os critérios.
- Histórias reorganizadas pelas 6 features. Códigos antigos mantidos (H6.3 e H6.4 entraram em H6.2; Ler QR Code é H6.10). Extrato Pix (H6.7) e Devolver Pix (H6.8) ficam para a próxima rodada.
- Para não haver conflito, os agentes não editam roadmap, changelog e decisões: cada um escreve no próprio relatório e o coordenador consolida.
- **Pix agendado ≠ Pix Automático.** O atalho "Pix automático" (produto do Bacen, débito autorizado ao recebedor) mostra "Em breve"; o Pix agendado abre pelo link do Resumo das transações. Agendados ativos devem aparecer como lançamentos futuros no Extrato Pix e no Extrato da conta. (Tide, 12/12, revendo a decisão anterior)
- Dependências novas na base, para os agentes não mexerem no `package.json`: `qrcode` (desenhar o QR Code) e `jsqr` (ler QR Code de imagem). Tudo roda no navegador.

### E4 Home e padrões do benchmark: finalizados (Tide: "o restante aprovado", "Aprovado comprovante")

- Todos os itens validados na tela. O comprovante passou a abrir pelo nome de qualquer lançamento do Extrato.
- Próximo: "Baixar comprovante" gera um PDF de verdade a partir de um modelo com o logo e as cores da marca (Tide: "seria melhor montar um template que gere um pdf e não um print da Tela"), reaproveitado nos comprovantes do Pix.

### Padrões do benchmark aplicados no IB (Tide: "Aceito aplicar sua recomendação já")

- As 6 melhorias prioritárias do estudo de um IB PJ de mercado entram no banco: tipografia mais leve (títulos 24px, texto 16px, menu 16px regular com o ativo só pelo fundo), cabeçalho padrão com trilha em todas as telas (Tide: "importante implementar a trilha"), ocultar valores em tudo com teste, faixa de atalhos por área, molde de lista PJ e comprovante em página.
- Sem copiar marca, textos ou imagens do banco estudado. A ferramenta (Monte seu banco, catálogo) mantém os tamanhos de texto do Figma.
- Risco aceito: a tipografia do banco se afasta um pouco do Figma.
- Os outros padrões da seção "Componentes e padrões que valem aprender" (Tide gostou dela para a componentização) ficam no backlog, cada um ligado ao épico que vai usá-lo. Relatório: `entregas/padroes-benchmark.html`.

### E4: cards fiéis aos prints de 3 alturas (Tide)

- Cada card tem as 3 alturas do Figma, com o conteúdo crescendo por altura. Cartão da empresa e Aprovações têm um tamanho só. Todos começam pequenos (Tide: "como padrão todos iniciam com visão de 1x3"); o Resetar volta a isso.
- Controles do modo organizar na coluna à direita do card, como no Figma: tamanho, mover, lápis (largura em 1, 2 ou 3 colunas) e X. Card pequeno com 240px de altura.
- No notebook (card estreito), Extrato e Pix pequenos usam um arranjo compacto para caber.

### E4: grade da Home e dados fictícios (proposta)

- 3 colunas a partir de 1280px de largura (notebook com o menu aberto), 2 a partir de 768px e 1 abaixo. A largura salva não muda em telas menores.
- Dados de cada conta numa fonte só (`src/demo/conta.ts`), proporcionais ao saldo; a conta Ateliê Verde fica sem boletos nem aprovações para mostrar os cards vazios.
- Arrastar com a biblioteca dnd-kit (mouse, toque e teclado, avisos em português).

### E3 Estrutura do portal: finalizado (Tide: "seguir para o próximo épico")

- Aprovado depois dos ajustes: fundo da marca no banco, rodapé fino, balão de dúvidas compacto, avaliação com comentário opcional e Enviar, Editar marca voltando direto ao banco e menu por nível de zoom. Próximo: E4 Home e painel de widgets.

### Responsividade do portal por zoom (Tide: "pode seguir")

- O navegador não informa o zoom, só a largura útil; a regra usa larguras equivalentes a um notebook de 1440 px.
- Até ~125% (1150 px ou mais): menu lateral completo. De 125% a ~175% (820 a 1150 px): menu só com ícones, abrindo por cima. De 175% a 200% (720 a 820 px): menu escondido atrás do botão ☰ do topo, abrindo como gaveta. Acima de 200% (menos de 720 px): aviso de tela pequena, que cabe inteiro na tela, sem rolagem.
- Sem barra de menu embaixo: é padrão de celular, que a demonstração não atende, e não comporta 12 áreas.
- **Ressalva aceita para a demonstração:** a norma de acessibilidade WCAG 1.4.10 (reflow) pede que o site funcione até 400% de zoom. Um banco de verdade precisaria funcionar além de 200%.

### E2 Acesso: finalizado (Tide: "Testado e aprovado")

- Login nos 3 layouts, token, escolha da conta, esqueci a senha e sair aprovados na tela. Próximo: E3 Estrutura do portal.

### E1 Monte seu banco: parcialmente aprovado (Tide: "quero deixar essa parte parcialmente aprovada [...] Somente deixe registrado que não está 100% finalizado")

- **Situação:** E1 aprovado em parte para seguir com a onda 1 e ganhar mais insumo. **Não está 100% finalizado.**
- **Pendência:** os componentes da prévia do Portal (cartões, atalhos, gráfico, listas) ainda incomodam o Tide; voltam a ser revisados depois, com o que as próximas telas ensinarem.
- **Ajustes de 12/12 já feitos:** sem nome do banco em texto (só o logo ou o lugar dele); logo normal, negativo e símbolo em 3 quadrados; imagem do login em retângulo; tudo em Roboto (escolha de fonte vai para H1.8); tipos de degradê em miniaturas, sem Repetido; degradês suaves (curva suave em Oklab, alças a 20% no mínimo) e "Tamanho do centro" em radial, cônico e diamante; botão inverter cores; "Sugerir cores" pelo logo; sugestões de fundo e de degradê da paleta da marca; alerta de fundo parecido com a marca; cor do texto em tons claros no tema escuro; botão Compartilhar para o fim da jornada (H1.9).
- **Próximo:** E2 Acesso.

### Onda 1 (Tide: "Sim para as 2", "Importante que a página seja responsiva", depois "desktop e tablet, celular não")

- **D1:** a construção começa pela onda 1 (Monte seu banco, Acesso, Estrutura, Home, Contato).
- **D5:** os cards da Home mudam de altura **e de largura** (1, 2 ou 3 colunas), além do que o Figma mostra.
- **Telas suportadas:** desktop (1920/1440/1366) e tablet (768 px ou mais). Abaixo disso, inclusive celular, aparece um aviso com a marca pedindo tela maior ou menos zoom; não há layout de celular. (Tide corrigiu: "funcionar em desktop e tablet, celular não".)

### Ajustes da tela "Monte seu banco" (Tide, 11/12/2026)

- Página inicial: ilustração neutra (preto, cinza e branco) com "Logo do seu banco"; sem o bloco da marca no topo.
- **Tema claro e login (regra do Tide, 12/12/2026):** no tema claro o fundo do IB é sempre branco e a cor secundária vai para os textos; a cor principal continua como destaque. O fundo escolhido (sólido ou degradê) vale só no tema escuro. A tela de login é sempre branca (classe `.ib-brand-light`): muda só a imagem e, no layout com cartão, a transparência do cartão.
- **Ferramenta x internet banking (regra do Tide):** a ferramenta que customiza o banco (página inicial, editor e aviso de tela pequena) usa sempre as cores da Sinergia Soft, fixas (classe `.ib-tool`). O internet banking (prévias do Portal e do Login e o próprio banco) nasce em preto, cinza e branco e só muda com o que o visitante escolhe (classe `.ib-brand`, marca `neutralBrand`). Tema só Escuro e Claro.
- Editor: sem lista de marcas prontas, sem nome e slogan (ficam para depois, H1.7) e começando em preto, cinza e branco.

### Git Flow e fase 3

- **Fase 3 liberada:** biblioteca de componentes mostrada num catálogo visual, com troca de marca e tema ao vivo. (Tide)
- **Git Flow por feature:** `main` (demonstração), `develop` (integração), `feature/<epico>-<feature>` com PR para `develop` e `hotfix/<nome>`; release `develop → main` depois da validação. Pensado para 3 ou 4 agentes em paralelo, cada um com branch, pasta (worktree) e porta próprias. (Tide)

- **Plano da fase 3 aprovado** (Git Flow, catálogo, grupos e ordem, decisões A a E). **Sem agentes simultâneos por enquanto:** os grupos são feitos em sequência; o fluxo continua pronto para paralelo no futuro. (Tide)

### Gestão do projeto

- **Pasta `gestao-projeto/`** com visão, roadmap, decisões, changelog, regras de trabalho, produto e cópia dos relatórios .html de cada entrega. Atualizada a cada entrega. (Tide)

### Fase 2: tokens e white-label

- **Escopo da fase 2:** só fundação (tokens, temas claro e escuro, regra contra cor fixa, troca de marca, fundo e logo). Nenhuma tela. (Tide)
- **Marca editável ao vivo pelo visitante**, não só por arquivo, por causa do objetivo da vitrine. (Tide)
- **Logo do cartão da Home** acompanha o logo enviado pela pessoa, e as cores do cartão acompanham a marca. (Tide)
- **Login configurável por marca com 3 layouts:** imagem à esquerda, imagem à direita, ou imagem de fundo com cartão centralizado. (Tide)
- **Landing:** cada cliente tem a própria. A landing do Figma é só referência e aponta para o login. (Tide)
- Segunda marca de exemplo: **Banco Aurora** (fictícia). (Tide, item 9 da validação da fase 2)
- Imagem padrão do login: **ilustração abstrata em código** nas cores da marca. (Proposta aceita na validação da fase 2)
- Tema padrão **escuro**, e cada marca pode definir o seu. (Proposta aceita na validação da fase 2)
- **Link compartilhável sem servidor**: leva cores, textos e layout. Imagens enviadas ficam só no navegador do visitante. (Proposta aceita na validação da fase 2)
- Cor da marca em dois tokens: `brand-primary` (texto legível) e `brand-fill` (cor exata, para preenchimentos). (Técnica, fase 2)

### Normalização de componentes (11 itens aprovados: "tudo ok")

1. Cabeçalho de tabela na cor de destaque, 18px.
2. Ação por linha: seta para uma ação, três pontos para várias.
3. Paginação com o total ("1 - 25 de 120").
4. Filtros ativos: número no botão e chips removíveis.
5. Popups em 4 larguras (440, 520, 640, 960) e 3 estilos de título.
6. Lista do select branca sobre o tema escuro.
7. Campos em 2 alturas: 40 e 32 px.
8. Botão preenchido na ação principal, contorno nas secundárias.
9. Abas do DDA unificadas com as abas sublinhadas.
10. Toast com cor e ícone por tipo.
11. Estados de vazio, carregando e erro criados no código.

### Fase 1: identidade (7 itens aprovados: "tudo ok")

1. Logo da Sinergia Soft recriado em SVG.
2. Cor de destaque verde-água `#3CC8C1` sobre azul-marinho.
3. De-para das cores do Figma para os tokens.
4. Fontes: Roboto; Montserrat no logo e em títulos de marca.
5. Telas adaptadas para notebooks de 1366 a 1440 px (Figma em 1920).
6. Ícones: lucide-react (continuação do Feather do Figma).
7. 6 grupos e 36 componentes.

### Git e identidade

- **Claude cuida de todo o Git** (branches, commits, PRs, merges). Aprovar a lista de validação de um PR = autorização para o merge. Nunca reescrever o histórico da `main` nem apagar nada sem perguntar. (Tide)
- **Autor dos commits:** usuário `tidecardoso1881`, com o e-mail pessoal da conta do GitHub. O nome antigo deixou de ser usado; commits antigos ficam como estão. (Tide)

- **O Tide valida só a tela**; "tela ok" aprova a entrega e o Claude cuida de PRs e merges sem pedir validação de Git. (Tide, 11/12/2026)
- **Pipeline sem GitHub Pro:** o GitHub Actions confere todo PR, mas o bloqueio de merge é regra do Claude (só junta com tudo verde), porque o plano gratuito não tem proteção de branch em repositório privado. (Tide, 11/12/2026)

- **Documentação de produto em 4 níveis:** um PRD para o produto, histórias com critérios Dado/Quando/Então por feature (o Tide valida na tela), uma spec técnica (SDD) por história (o agente constrói e testa a partir dela) e o Figma com o catálogo como protótipo. (Tide, 11/12/2026)

### Marca e conteúdo

- **Nenhuma referência à marca original do Figma** em nome, logo, textos, fotos, cores ou nomes de token. Marca padrão: **Sinergia Soft**. (Tide)

### Abordagem

- **Camada de serviços com contrato de API e respostas simuladas (Tide, 12/12).** O web consome serviços assíncronos definidos por contratos Zod. O BFF vai implementar essas rotas quando as APIs reais estiverem disponíveis.
- **Computador e tablet no web (Tide, 12/12).** Em telas menores, o portal mantém a mensagem para usar uma tela maior. O app de celular será o segundo projeto, em React Native, e reaproveitará os contratos de serviço.

- **Fonte da verdade: Figma.** Primeiro a biblioteca de componentes, depois épico a épico. (Tide)
- **React + Tailwind com tokens em variáveis CSS**, para trocar fundo, cores e logo por cliente. (Tide)
- **Oxlint em vez de ESLint**, porque o typescript-eslint ainda não suporta TypeScript 7. (Técnica, fase 0)
- **Leitura do Figma pela API REST com cache local**, por causa do limite de chamadas do plano. (Técnica, fase 1)
- **Recursos bloqueáveis para a demonstração comercial (Tide, 12/12).** O IB completo segue sendo construído; na demonstração só os recursos mais atraentes ficam abertos e os demais aparecem com cadeado e a tela "Disponível na versão completa". O padrão é tudo liberado até o Tide fechar a lista. Controle de vitrine por registro (`src/config/recursos.ts`) e página de administração só no modo administrador; a proteção de verdade virá do BFF.
