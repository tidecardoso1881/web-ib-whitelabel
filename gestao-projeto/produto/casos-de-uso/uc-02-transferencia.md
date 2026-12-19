# UC-02 · Transferência TEF e TED

**Para quem lê:** Tide. **Data:** 19/12/2026. **Origem:** [SDD-04](../../arquitetura/sdd/SDD-04-transferencias-aprovacoes.md) (transferências e aprovações), [E07 › H7.2 (TED) e H7.3 (TEF)](../epicos/E07-transferir-e-pagar.md) e [E09 (Aprovações)](../epicos/E09-aprovacoes.md). Este caso de uso cobre **TEF** (entre contas do mesmo banco e do mesmo parceiro) e **TED** (para outro banco), imediatas e agendadas. Pix tem caso de uso próprio.

## 1. Caso de uso

| Campo              | Conteúdo                                                                                                                                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Código**         | UC-02                                                                                                                                                                                                                                                                    |
| **Ator**           | Usuário da empresa com a caixa Transferências e Pagamentos "Incluir" (operador ou Master). Atores de apoio: outros usuários da empresa que **aprovam**, o sistema (agendados, expiração) e a Sinergia (só configura faixas e decide pedido de limite; **não** transfere) |
| **Objetivo**       | Mandar dinheiro da conta da empresa para outra conta, **uma vez só**, dentro do saldo, dos limites e da alçada, com comprovante e sem poder duplicar                                                                                                                     |
| **Pré-condições**  | Usuário logado com permissão de incluir transferência; conta de origem ativa (não bloqueada nem encerrada); destino conhecido (favorecido ou dados digitados); senha eletrônica e token disponíveis                                                                      |
| **Pós-condição**   | Transferência **efetivada** (saldo debitado, lançamento e comprovante), **agendada**, **aguardando aprovação** ou **recusada** com mensagem. Nada é apagado; tudo fica na trilha                                                                                         |
| **História / SDD** | H7.2 (TED), H7.3 (TEF), H7.6 (favorecidos), E09 (aprovações) · SDD-04 (R4-01 a R4-55)                                                                                                                                                                                    |

### 1.1 Fluxo principal (TED ou TEF imediata, dentro da alçada e dos limites)

1. O usuário abre **Transferir** e escolhe **TEF** (mesmo banco) ou **TED** (outro banco). A tela do usuário só com "Visualizar" mostra o aviso de falta de permissão.
2. Escolhe um **favorecido** ou digita o destino: banco, agência, conta com dígito, tipo de conta, titular e CPF/CNPJ. Na TEF, pode escolher outra conta do grupo ou pesquisar agência e conta; o sistema mostra o nome e o documento **mascarado** do titular.
3. Informa **valor**, **data** (hoje) e **finalidade** (obrigatória).
4. A tela mostra o **limite disponível** do período (diurno ou noturno) enquanto o usuário preenche.
5. Na **revisão**, o usuário vê origem, destino, valor, data e finalidade, **antes** de pedir a senha e o token.
6. Confirma com **senha eletrônica e token**.
7. O sistema confere, nesta ordem: permissão, valor máximo da plataforma, destino, horário (TED), situação das contas, **alçada** de quem iniciou, limite **por operação**, saldo disponível e limite do **período**.
8. Tudo certo: o sistema debita a origem (e credita o destino na TEF, com o mesmo identificador) e mostra o **comprovante** com a opção **"Guardar como favorecido"**.
9. A TED segue para o outro banco; se o outro banco devolver, o valor volta à conta e o limite também (ver A9).

### 1.2 Fluxos alternativos

| Cód. | Quando                                                                                                                             | O que acontece                                                                                                                                                                               | O que o cliente vê                                              |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| A1   | TED pedida **depois do corte** (17h), em fim de semana ou feriado                                                                  | A data vira o **próximo dia útil** e a tela avisa antes da confirmação. Se o corte passa durante a confirmação, volta para a revisão com a nova data (RN-7.16, RN-7.17, R4-08)               | "Sua TED sairá na quinta-feira" (data real do próximo dia útil) |
| A2   | Usuário escolhe **data futura**                                                                                                    | A transferência fica **agendada**: **não reserva saldo nem limite**; entra como lançamento futuro no extrato. TED só em dia útil; TEF em qualquer dia (R4-33, R4-34)                         | "Transferência agendada para dd/mm/aaaa"                        |
| A3   | Valor **acima da alçada** de quem iniciou                                                                                          | Vai para **Aprovações**; nada é debitado nem consome limite. Segue as faixas da conta (quantas aprovações por faixa de valor). Segregação: **quem iniciou não aprova** (R4-20, R4-26, R4-24) | "Enviado para aprovação"                                        |
| A4   | Aprovadores votam                                                                                                                  | Cada pessoa vota uma vez. Na **última** aprovação exigida, o sistema executa com as regras do momento (saldo, limite, horário). Se falhar, o voto é desfeito e a pendência continua (R4-30)  | "Saldo insuficiente para aprovar" (ou o erro da regra, no item) |
| A5   | Aprovador **reprova**                                                                                                              | Um único voto basta; motivo obrigatório (1 a 140). A transferência fica reprovada (R4-28)                                                                                                    | Quem iniciou vê "Reprovada" com o motivo                        |
| A6   | Pendência **não decidida a tempo**                                                                                                 | Expira: TED imediata no fim da janela do dia; agendada no fim da data; demais em 30 dias. Não paga atrasado (R4-31, R4-32). **Dúvida D-03**                                                  | "Expirada" na lista                                             |
| A7   | Quem iniciou (ou o Master) **cancela** a pendência; qualquer usuário com "Incluir" cancela a **agendada** antes da execução do dia | Alvo vai a cancelada (R4-32a, R4-35)                                                                                                                                                         | "Transferência cancelada"                                       |
| A8   | **Agendada** no dia                                                                                                                | O sistema executa às 6h, 12h e 16h (configurável) com as mesmas regras, sem conferir alçada de novo. Falhando nas três, fica **não efetivada** com o motivo (R4-37, R4-38)                   | "Não efetivada: saldo insuficiente"                             |
| A9   | TED **devolvida** pelo banco de destino                                                                                            | O valor volta à conta, o limite do dia é devolvido se for a mesma janela, e o comprovante mostra "Devolvida" com o motivo (R4-44)                                                            | "TED devolvida: <motivo do banco>"                              |
| A10  | Mesmo pedido enviado duas vezes (clique duplo, falha de rede)                                                                      | O sistema reconhece o identificador e mostra **uma só** transferência (RN-7.3)                                                                                                               | O mesmo comprovante                                             |
| A11  | Limite do período **acima** do que o cliente pode ajustar                                                                          | O cliente pede aumento em **Limites** (com senha e token); acima do máximo do pacote vira **pedido em análise** da Sinergia (R4-48). **Não** passa por Aprovações                            | "Pedido de aumento enviado para análise"                        |

### 1.3 Erros (a transferência não sai e **nada é gravado**)

Mensagens marcadas com ✱ já existem nas histórias; as demais são **texto sugerido** e o PO de Pagamentos fecha a redação final.

| Situação                                                   | Código (SDD-04)                               | Mensagem ao cliente                                                          |
| ---------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| Saldo disponível menor que o valor (saldo menos bloqueado) | `saldo_insuficiente`                          | ✱ "Saldo insuficiente"                                                       |
| CPF/CNPJ com dígito errado                                 | validação de campo                            | ✱ erro no próprio campo (RN-7.14)                                            |
| TEF para a própria conta                                   | `destino_invalido`                            | ✱ "Escolha uma conta de destino diferente da origem"                         |
| TED digitada para banco do próprio parceiro                | `destino_invalido`                            | ✱ "Para transferir dentro do banco, escolha TEF."                            |
| TEF: conta ou titular não confere (sem dizer qual campo)   | `destino_invalido`                            | Sugerido: "Não foi possível confirmar os dados da conta de destino."         |
| TEF: conta inexistente, **de outro parceiro** ou encerrada | `destino_inexistente`                         | ✱ "Conta não encontrada neste banco"                                         |
| TEF: conta de destino suspensa                             | `conta_indisponivel`                          | ✱ "A conta de destino não pode receber agora"                                |
| Conta de origem bloqueada                                  | `conta_indisponivel`                          | Sugerido: "Sua conta não pode fazer transferências agora. Fale com o banco." |
| Acima do limite por operação ou do período                 | `limite_excedido`                             | Sugerido: "Valor acima do seu limite disponível de R$ x. Ajuste em Limites." |
| Acima do teto da plataforma por operação                   | `valor_acima_do_limite`                       | Sugerido: "Valor acima do máximo permitido por operação."                    |
| TED imediata fora da janela                                | `fora_do_horario`                             | ✱ A tela oferece o próximo dia útil (A1)                                     |
| TED agendada em sábado, domingo ou feriado                 | `data_invalida`                               | ✱ Data recusada; a tela indica o próximo dia útil                            |
| Data no passado ou além de 365 dias                        | `entrada_invalida`                            | Sugerido: "Escolha uma data entre hoje e dd/mm/aaaa."                        |
| Senha ou token errado, vencido ou já usado                 | `confirmacao_invalida`                        | ✱ Erro e nova tentativa, sem duplicar (RN-7.1, RN-7.3)                       |
| Usuário sem a caixa Incluir                                | `403`                                         | ✱ Aviso de falta de permissão (RN-7.5)                                       |
| Muitas consultas de titular (mais de 30 por minuto)        | `muitas_consultas`                            | Sugerido: "Muitas consultas. Tente de novo em instantes."                    |
| Cancelar o que já saiu ou já foi cancelado                 | `nao_cancelavel`                              | Sugerido: "Esta transferência não pode mais ser cancelada."                  |
| Aprovador já votou, é quem iniciou ou está acima da alçada | `ja_votou`, `acao_sobre_si`, `fora_da_alcada` | Sugerido: "Você não pode aprovar este item."                                 |

### 1.4 Regras aplicadas

RN-7.1 (senha ou token em toda saída de dinheiro), RN-7.2 (saldo), RN-7.3 (uma só vez), RN-7.4 (comprovante), RN-7.5 (permissão), RN-7.14 a RN-7.20 (TED), RN-7.21 a RN-7.26 (TEF), RN-20, RN-34 a RN-38 (E14: alçada, cancelamento, limites, aprovação); SDD-04 R4-01 a R4-55 (destaques: R4-08 janela da TED, R4-20 alçada, R4-26 faixas, R4-33 a R4-38 agendamento, R4-40 a R4-48 limites). Valores e horários vêm da configuração do parceiro, não do código.

### 1.5 Fontes divergentes (dúvidas para o Tide)

| Cód.     | Divergência                                                                                                                                   | Recomendação                                                                                                                    |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **D-01** | **Alçada.** O épico E07 (RN-7.18, RN-7.24) fala em "R$ 50.000,00 fixos". O SDD-04 (R4-20) usa a **alçada de cada usuário**, vinda da sessão   | Seguir o SDD-04: alçada **por usuário**. R$ 50.000,00 fica só como valor de demonstração                                        |
| **D-02** | **Acima do limite.** O épico diz que vai para Aprovações; o SDD-04 (D4-03) **recusa**, porque aprovar não aumenta limite                      | Recusar e orientar para Limites. Evita aprovador liberar o que o limite de segurança proíbe                                     |
| **D-03** | **Pendência vencida.** Hoje uma pendência não expira e paga no dia em que é aprovada, mesmo depois da data escolhida. O SDD-04 (D4-11) expira | Expirar (pagar fora da data sem o cliente saber é o maior risco)                                                                |
| **D-04** | **TEF agendada.** O core aceita (D4-09); a tela atual recusa                                                                                  | Liberar na tela: o caso de dia 5 do mês entre empresas do grupo é comum                                                         |
| **D-05** | **Horário da TED.** A tela usa corte de 17h; o SDD sugere janela de 6h30 às 17h. Sem ato oficial conferido (ver seção 2)                      | Janela por parceiro, padrão 6h30 às 17h, e conferir com o banco liquidante (D4-05)                                              |
| **D-06** | **Reservar saldo** de agendada e de pendência? SDD-04 (D4-13) não reserva                                                                     | Não reservar, mas **avisar** na tela quando o saldo previsto não cobre as agendadas dos próximos 7 dias (ver oportunidade O-02) |
| **D-07** | **TEF entre parceiros diferentes** é recusada como "conta inexistente" (D4-02)                                                                | Manter na v1 (isolamento de dados). Se o Tide quiser, vira TED interna depois                                                   |

## 2. Diagrama de atividade

**Legenda.** Retângulo = ação; losango = decisão; cilindro = registro. Raias: **Cliente**, **Sistema (core)**, **Aprovadores**. Linha tracejada = caminho de erro (nada gravado). Origem: SDD-04 seções 5 e R4-20 a R4-45; histórias H7.2, H7.3 e E09.

```mermaid
flowchart TD
  subgraph CLI["Cliente"]
    A1([Abre Transferir: TEF ou TED]) --> A2[Escolhe favorecido ou digita destino]
    A2 --> A3[Informa valor, data e finalidade]
    A3 --> A4[Revisa e confirma com senha e token]
  end

  subgraph SIS["Sistema"]
    B1{Tem permissão Incluir?}
    B2{Confirmação válida?}
    B3{Destino válido? TEF mesma conta ou outro parceiro, TED banco próprio}
    B4{Origem ativa e destino aceita crédito?}
    B5{TED imediata dentro da janela e dia útil?}
    B5a[Passa para o próximo dia útil e avisa]
    B6{Data futura?}
    B7{Valor ≤ alçada de quem iniciou?}
    B8{Valor ≤ limite por operação?}
    B9{Saldo disponível cobre o valor?}
    B10{Cabe no limite do período e no sublimite de não cadastrados?}
    B11[(Debita origem, credita TEF, consome limite, grava comprovante)]
    B12[(Agenda sem reservar saldo)]
    B13[(Cria pendência com nº de aprovações da faixa)]
    B14{Tarefa do dia 6h 12h 16h: regras ainda valem?}
    B15{Última tentativa?}
    B16[(Não efetivada com o motivo)]
    B17{TED devolvida pelo outro banco?}
    B18[(Devolve valor e limite)]
    E1[/Recusa com mensagem; nada é gravado/]
  end

  subgraph APR["Aprovadores (outros usuários)"]
    C1{Decisão}
    C2{Aprovações da faixa completas?}
    C3[(Reprovada com motivo)]
    C4[(Expirada ou cancelada)]
  end

  A4 --> B1
  B1 -- não --> E1
  B1 -- sim --> B2
  B2 -- não --> E1
  B2 -- sim --> B3
  B3 -- não --> E1
  B3 -- sim --> B4
  B4 -- não --> E1
  B4 -- sim --> B5
  B5 -- não, fora da janela --> B5a --> B6
  B5 -- sim ou TEF --> B6
  B6 -- agendada --> B7
  B6 -- imediata --> B7
  B7 -- não, acima da alçada --> B8b{Valor ≤ limite por operação?}
  B8b -- não --> E1
  B8b -- sim --> B13
  B7 -- sim --> B8
  B8 -- não --> E1
  B8 -- sim, imediata --> B9
  B8 -- sim, agendada --> B12
  B9 -- não --> E1
  B9 -- sim --> B10
  B10 -- não --> E1
  B10 -- sim --> B11
  B11 --> B17
  B17 -- sim, só TED --> B18
  B12 --> B14
  B14 -- sim --> B9
  B14 -- não --> B15
  B15 -- não --> B14
  B15 -- sim --> B16

  B13 --> C1
  C1 -- reprova, 1 voto basta --> C3
  C1 -- aprova, não é quem iniciou, dentro da alçada --> C2
  C1 -- prazo vence ou cliente cancela --> C4
  C2 -- não, falta voto --> C1
  C2 -- sim, executa com regras do momento --> B6x{Data hoje ou futura?}
  B6x -- hoje --> B9
  B6x -- futura --> B12

  E1 -.-> A1
```

Observações do diagrama: (1) a pendência **não** confere saldo nem limite do período na entrada, só na execução (R4-21, R4-30); (2) se a última aprovação falhar por regra, o voto é desfeito e o item volta para `C1` (R4-30); (3) acima do limite a decisão é **recusar**, não aprovar (dúvida D-02).

## 3. Potencial de negócio

Consulta às fontes em **19/12/2026**. Onde não consegui o ato oficial, está **verificar**: nenhuma norma abaixo foi inventada, mas nem todas tiveram o artigo conferido.

### 3.1 Regras de negócio e normas oficiais

| #   | Regra ou norma                                                                                                                                                                                   | Fonte e data                                                                                                                                                                                | Como o fluxo trata                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| N-1 | **TED** liquida no SPB, em **dias úteis**, com janela comum de **6h30 às 17h** nos bancos; fora disso vai ao próximo dia útil. Bancos variam (há quem vá até 17h30)                              | Sites de bancos e portais (consulta 19/12/2026). O ato do Bacen que fixa a janela (regulamento do SPB / Circular 3.115, versão vigente) **não foi conferido: verificar**                    | Janela configurável por parceiro (padrão 6h30 às 17h) e aviso do próximo dia útil (A1)                                       |
| N-2 | **TEF** é operação interna do banco: sem janela, todo dia, na hora. Não é regulada como TED                                                                                                      | Prática de mercado; SDD-04 R4-08. **Verificar** com o jurídico se o contrato da conta precisa dizer isso                                                                                    | Sem corte; efetiva na hora                                                                                                   |
| N-3 | **Limite noturno de R$ 1.000,00** (20h às 6h) vale para **Pix de pessoa física e MEI**, ajustável pelo cliente, com **24 horas** de espera para aumentar. **Não** se aplica à TED nem a empresas | Resolução BCB nº 142, de 23/09/2021, e Resolução BCB nº 147/2021 (consulta 19/12/2026, por resumos de imprensa e jurídicos; **verificar artigo e se há alteração posterior** em bcb.gov.br) | O limite noturno de TED/TEF do produto é **regra do banco**, não norma. Não copiar o prazo de 24 h sem decisão (dúvida D-08) |
| N-4 | **Prevenção à lavagem de dinheiro**: identificar cliente, monitorar operações atípicas e comunicar ao Coaf                                                                                       | Lei 9.613/1998 e Circular BCB 3.978/2020 (**verificar artigos**; consulta 19/12/2026)                                                                                                       | Trilha completa, finalidade obrigatória, destino com nome e documento guardados (mascarados na tela)                         |
| N-5 | **LGPD**: dado pessoal do favorecido e do titular só pelo mínimo necessário, com registro de acesso                                                                                              | Lei 13.709/2018 (consulta 19/12/2026; **verificar artigos aplicáveis** com o DPO)                                                                                                           | Documento mascarado nas respostas e fora do log técnico; consulta de titular limitada e registrada (R4-06)                   |
| N-6 | **Tarifas de serviços** (TED e TEF) seguem a tabela informada ao cliente antes da contratação                                                                                                    | Resolução CMN 3.919/2010 e normas de transparência de tarifas (**verificar versão vigente**; consulta 19/12/2026)                                                                           | Hoje o fluxo **não cobra tarifa** nem mostra tarifa. Ver D-09                                                                |
| N-7 | **Segurança cibernética** e autenticação forte em instituições reguladas                                                                                                                         | Resolução CMN 4.893/2021 e Resolução BCB 85/2021 (**verificar artigos**; consulta 19/12/2026)                                                                                               | Senha e token em toda saída, sessão fotografada, trilha imutável                                                             |
| N-8 | **Finalidade da TED**: lista fechada no portal; **verificar** se o arranjo do SPB exige código de finalidade na mensagem                                                                         | RN-7.19 (proposta do PO); a verificação no regulamento do SPB não foi concluída                                                                                                             | Finalidade obrigatória, lista de 4 opções                                                                                    |

### 3.2 Riscos e como o fluxo os trata

| Risco                                                       | Tipo           | Tratamento no fluxo                                                                                                                                                                       |
| ----------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Funcionário desvia dinheiro enviando para conta própria     | Fraude interna | Alçada por usuário, **quem inicia não aprova**, faixas com mais de um aprovador, trilha com nome. Fraco ponto: favorecido novo sem espera (ver oportunidade O-03)                         |
| Credenciais roubadas e conta esvaziada                      | Fraude externa | Senha e token por transferência, limite por operação e por período, sublimite para **destino não cadastrado** (R4-43), limite noturno menor                                               |
| Golpe do boleto/conta falsa e engano de digitação           | Fraude/erro    | Mostrar nome do titular na TEF; revisão antes do token; **TED não tem confirmação de titular** (ver O-01)                                                                                 |
| Pagar duas vezes (duplo clique, retentativa)                | Operacional    | Identificador único do pedido e da execução do agendado (RN-7.3, R4-39)                                                                                                                   |
| Pagar depois da data que o cliente queria                   | Operacional    | Pendência expira em vez de pagar atrasado (R4-32)                                                                                                                                         |
| Agendada falha por falta de saldo no dia                    | Operacional    | Três tentativas no dia e aviso "Não efetivada" (R4-38). **Falta aviso antecipado** (O-02)                                                                                                 |
| TED devolvida e dinheiro "perdido" na conta de trânsito     | Operacional    | Conta interna de trânsito, devolução com limite devolvido, conferência diária (I4-02, I4-06)                                                                                              |
| Integração real com o SPB ainda não existe                  | Regulatório    | v1 usa liquidante simulado (D4-01). **Não pode ir a produção real sem o liquidante**. Dúvida D-10                                                                                         |
| Varredura de contas pela consulta de titular da TEF         | Privacidade    | Máximo de 30 consultas por minuto, resposta mascarada, não revela qual campo errou (R4-04, R4-06)                                                                                         |
| Mudança de alçada ou permissão só vale no **próximo login** | Controle       | Aceito pela fundação (SDD-02 R-05). **Verificar** se o Tide aceita que um usuário demitido siga operando até a sessão acabar; recomendação: encerrar sessões ao bloquear o vínculo (D-11) |

### 3.3 Exceções e casos de borda do dia a dia da empresa

- Folha e fornecedores no **dia 5 ou 30**: a empresa agenda muitas TEDs de uma vez; se cair em feriado, a TED agendada **adia** para o próximo dia útil (R4-38) e o cliente precisa saber.
- **Sexta às 17h05**: o cliente acha que sai hoje; sai na segunda. A tela deve dizer a data **antes** do token.
- **Saldo entra e sai no mesmo dia** (recebimento de boleto à tarde): agendada das 6h falha, a das 12h ou 16h passa. Por isso as três tentativas.
- **Dois sócios aprovando**: um aprova e o outro está de férias; a pendência expira. Conta com **só um** aprovador apto e faixa exigindo dois **trava** a empresa (o SDD aceita e avisa a retaguarda; ver D-12).
- **Mesma titularidade entre contas do grupo** (Multicontas): TEF sem tarifa e sem finalidade complicada; o cliente espera que seja instantânea e visível nas duas contas.
- **Fornecedor muda de conta**: favorecido editado ou removido não altera transferências passadas (versão nova, R4-13).
- **Valor alto no noturno ou fim de semana**: TED não sai; o limite noturno aplicável só vale para o que já cabe na janela (R4-40).
- **Conta com agendamento futuro não encerra** (R4-36).
- **Aprovação em lote**: um item falhando não impede os outros (R4-30a).

### 3.4 Oportunidades (o que os bons bancos PJ oferecem e pode diferenciar)

Fontes consultadas em 19/12/2026 em páginas públicas de ajuda dos bancos e de provedores. Nenhuma foi confirmada em contrato; **verificar** antes de prometer ao parceiro.

| #    | Oportunidade                                                                                                                                                                         | Fonte (consulta 19/12/2026)                                                                                                                                                                                                                                                                                                                              | Valor para o parceiro                                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| O-01 | **Confirmar o titular antes de pagar** (mostrar nome e documento do destino já na revisão, e alertar quando o nome digitado difere do titular). A TEF já mostra o titular; a TED não | Prática de mercado; no Pix o nome vem da chave (regulamento do Pix, **verificar**). Alertas de divergência: **sem fonte conferida**                                                                                                                                                                                                                      | Reduz golpe e erro, principal dor do financeiro                                                                                                    |
| O-02 | **Agenda com previsão de saldo**: avisar quando o saldo previsto não cobre as agendadas e as pendências dos próximos dias                                                            | Itaú oferece serviço de agendamento na conta empresarial com protocolo e comprovante só na efetivação ([Itaú](https://www.itau.com.br/atendimento-itau/para-empresas/pagamentos/quais-pagamentos-possuem-servico-de-agendamento-da-conta-empresarial)); previsão de saldo: **ideia do PO**                                                               | Evita agendada que falha; vira argumento de fluxo de caixa                                                                                         |
| O-03 | **Aprovação com alçada e vários aprovadores**, tela única de pendências no web e no app, aprovação pelo celular                                                                      | A Cora tem seção "Aprovações pendentes" no web e na home do app ([Cora](https://www.cora.com.br/ajuda/transferencias/como-aprovar-as-solicitacoes-de-transferencia-e-pagamentos-na-cora-web/)); o Bradesco exige perfil Master ou aprovador para cancelar agendados ([Bradesco MultiPag](https://banco.bradesco/assets/pessoajuridica/pdf/multipag.pdf)) | Já temos faixas por conta e segregação. Diferencial: **faixas editáveis pelo parceiro** e **período de espera para favorecido novo** (ideia do PO) |
| O-04 | **TED e TEF em lote** (CNAB 240 e planilha), com aprovação do lote inteiro por token                                                                                                 | Bradesco MultiPag usa layout CNAB 240 ([Bradesco](https://banco.bradesco/assets/pessoajuridica/pdf/multipag.pdf)); a QI Tech descreve lote de TED com aprovação por token de quem tem poder ([QI Tech](https://docs.qitech.com.br/documentation/baas/ted/schedule_batch_2fa/aprovacao_de_agendamento_em_lote_2fa))                                       | Folha e fornecedores; já está em H7.7 e no SDD de pagamentos                                                                                       |
| O-05 | **Cancelar agendada com um clique e comprovante imediato do agendamento**                                                                                                            | Cora permite cancelar TED agendada ainda não enviada ([Cora](https://www.cora.com.br/ajuda/movimentacoes-da-conta-pj/e-possivel-cancelar-uma-transferencia-ted/)); o PagBank mostra "Ver comprovante" logo após agendar ([PagBank](https://blog.pagbank.com.br/realize-o-agendamento-de-teds-no-super-app-pagbank-veja-como-e-facil-e-rapido))           | Já temos o cancelamento; falta o comprovante de **agendamento** (hoje só após efetivar, como o Itaú)                                               |
| O-06 | **Sugerir Pix no lugar da TED** quando o favorecido tem chave: liquidação na hora, 24 h por dia                                                                                      | Regulamento do Pix, Bacen (**verificar** resolução vigente); prática de mercado                                                                                                                                                                                                                                                                          | Cliente recebe mais rápido; o parceiro reduz a dependência da janela da TED                                                                        |

### 3.5 Dúvidas para o Tide (com recomendação)

| Cód.        | Dúvida                                                                              | Recomendação                                                                                                                         |
| ----------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| D-01 a D-07 | Ver seção 1.5                                                                       | Como indicado lá                                                                                                                     |
| **D-08**    | O limite noturno de TED/TEF existe no produto? Com que valor e prazo para aumentar? | Manter o limite noturno **opcional por parceiro**; para PJ, sem norma que obrigue. Prazo de aumento: imediato até o máximo do pacote |
| **D-09**    | O banco cobra tarifa de TED/TEF? Onde aparece?                                      | Configurar por parceiro, mostrar **antes do token** e na revisão. Hoje não está desenhado                                            |
| **D-10**    | Quem é o banco liquidante real e quando entra em produção?                          | Decisão do Tide e do jurídico; sem ele só vale demonstração (D4-01)                                                                  |
| **D-11**    | Usuário bloqueado perde acesso na hora ou no próximo login?                         | Na hora, para transferir e aprovar, mesmo que o resto espere o próximo login                                                         |
| **D-12**    | Faixa exige mais aprovadores do que existem                                         | Aceitar, mas alertar o parceiro na retaguarda e o cliente na tela de limites                                                         |

## 4. Origem

SDD-04 (todo); SDD-02 (alçada e `podeAprovar`); SDD-03 (saldo disponível e situação da conta); E07 H7.2, H7.3, H7.6; E09; Backlog [indice.md](../backlog/indice.md).
