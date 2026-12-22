# Core · especificação do serviço mockado que simula a Núclea

> **PLANEJADO, NÃO LIBERADO PARA IMPLEMENTAÇÃO.** Rascunho de produto (P163), só redação. Não inicia sprint nem Program Board. Só entra em cartão de desenvolvimento quando o Tide priorizar.

**Autor:** po-cobranca · **Data:** 22/12/2026 · **Cartão:** P163-PO-CORE-MOCK-NUCLEA-ESPECIFICACAO · **Pedido:** Tide, 22/12 (comunicacao/23, decisão 8) · **Épico:** CORE-F

## 0. Como ler

**Escopo.** Só o Core de cobrança: comportamento do mock e critérios que se verificam chamando o Core. Sem tela, sem código, sem contrato novo. Nomes de rota, de erro e a interface `Registradora` vêm do SDD-07 e do rascunho [`historias-cobranca-core.md`](historias-cobranca-core.md) (P156); são **proposta do arquiteto, não contrato fechado**.

**Norma e fonte.** Este documento **não cita norma nova**. Tudo o que depende de manual ou regra da Núclea (nuclea.com.br), Febraban ou Bacen continua **"verificar"**: o manual da Núclea só é acessível a participante e **não foi consultado em 22/12/2026**. Quando o mock precisar de um código, prazo ou leiaute real, o texto diz "verificar" e não inventa.

**Relação com o que existe.** Este documento **completa** as histórias CC-05, CC-13, CC-15 e CC-19 do P156 e **não as altera**. No SDD-07 4.6 já existe a `registradoraSimulada` (aceita tudo; em teste recusa ou fica indisponível sob comando). O mock aqui especificado é a versão **completa e configurável** dela, que também simula o que chega da Núclea para o Core (baixa), e que serve de degrau até a homologação real.

## 1. Objetivo

Ter um serviço que **se comporta como a Núclea do ponto de vista do Core**, para:

1. desenvolver e testar a cobrança do Core inteira (registro, baixa, recusa, indisponibilidade, conciliação) antes de existir acesso à Núclea;
2. depois **trocar pelo real na homologação sem refazer o Core**: a troca é de configuração (`CORE_REGISTRADORA`, SDD-07 4.6), não de regra de negócio (RN-CC19-03).

**Valor.** Destrava o teste de ponta a ponta de CC-05, CC-13, CC-14 e CC-15 e deixa a homologação com a Núclea (decisão 8) acontecer em paralelo, sem bloquear o desenvolvimento.

**Não é um produto nem uma tela.** É uma peça de teste e de demonstração. Nunca fala com a Núclea real e nunca é ligada em ambiente de produção (ver seção 5).

## 2. O que o mock simula

Cada linha diz a fonte no P156 e o que o mock faz. Valores de recusa e indisponibilidade são **cenários de teste definidos por nós**, não códigos reais da Núclea (esses são "verificar", A-05).

| #   | Comportamento                    | Origem               | O que o mock faz                                                                                                                                                                                                              |
| --- | -------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | **Registro do boleto** (aceite)  | CC-05, RN-CC05-01/03 | Recebe o pedido de registro do Core e responde `aceito` com um protocolo. O boleto vira `aberto` e a tarifa de emissão é lançada pelo Core (não pelo mock).                                                                   |
| M2  | **Recusa de registro**           | CC-05, RN-CC05-04/06 | Responde `recusado` com `codigo` e `motivo` seguro para o cliente. O Core guarda `recusado`, sem tarifa; o nosso número continua gasto. Os códigos do mock são de teste (ex.: `MOCK-PAGADOR-IRREGULAR`), nunca códigos reais. |
| M3  | **Indisponibilidade**            | CC-05, RN-CC05-05    | Responde `indisponivel` (ou não responde). O Core mantém `em_registro`, tenta de novo em 1, 5, 15 e 60 minutos e depois a cada hora, e passadas 24 h abre a pendência `registro_sem_resposta`.                                |
| M4  | **Recusa de alteração**          | CC-05, RN-CC05-07    | Recusa prorrogar, abater ou trocar cedente. O Core volta à versão anterior com evento `instrucao_falhou`.                                                                                                                     |
| M5  | **Baixa operacional** (cancelar) | CC-08, RN-CC08-06    | Aceita ou recusa o pedido de baixa. **Sem** janela de D+2 úteis nem decurso de prazo (dependem do manual, "verificar").                                                                                                       |
| M6  | **Baixa efetiva** (pagamento)    | CC-13, RN-CC13-01/03 | Envia ao Core uma baixa efetiva com **id externo** próprio e valor pago, como se viesse da Núclea. O mock pode reenviar o mesmo id externo (para provar idempotência).                                                        |
| M7  | **Liquidação**                   | CC-13, RN-CC13-04/06 | O mock só **informa** a baixa; o crédito, a tarifa e o `pago` são do Core (CC-13). O mock não move dinheiro.                                                                                                                  |
| M8  | **Pagamentos fora do esperado**  | CC-14                | Sob comando de teste, envia: valor diferente do esperado, segunda baixa do mesmo boleto, baixa após cancelamento, baixa de boleto desconhecido ou de boleto `em_registro`/`recusado`.                                         |
| M9  | **Consulta**                     | CC-15, RN-CC15-04    | Devolve a lista de boletos e baixas que o mock conhece, para a conciliação comparar com o lado interno (a lista da Núclea, A-17). Ver pergunta A.                                                                             |
| M10 | **Protesto e negativação**       | CC-10, RN-CC10-04    | Aceita ou recusa o pedido e devolve o aceite. Não faz aviso prévio (do bureau real, "verificar").                                                                                                                             |

**Como o teste comanda o mock.** O mock tem um modo de **cenário**: cada cenário diz "para este nosso número, documento ou valor, responda assim" (aceitar, recusar com motivo X, ficar indisponível por N minutos, enviar baixa de valor Y). A forma do comando (arquivo, rota de teste ou configuração) é **pergunta ao arquiteto** (pergunta B), porque define contrato novo e não pode ser inventada aqui.

## 3. O que o mock não simula

- **Circulação entre bancos**: o boleto não aparece em outro banco nem no DDA de ninguém. Sem a Núclea real o boleto não circula de verdade (P156, seção 0.1).
- **Regras e códigos reais da Núclea**: códigos de recusa, mensagens, prazos de D+2, decurso de prazo, leiaute de arquivo (MAPX) e janelas de horário. Tudo "verificar" (A-01, A-05, A-13, A-15).
- **Campo livre e nosso número reais do convênio** (A-04): continuam os de simulação (CB-03).
- **Cartório de protesto, bureau, aviso prévio e custas** (A-11, A-12).
- **Boleto híbrido com Pix** (vigência: data de risco **01/02/2027**, decisão 8; depende do SDD-05 e da norma, "verificar"): o mock **não** simula QR Pix nem baixa por Pix. Entra em especificação própria depois que o SDD-05 existir.
- **Liquidação por compensação e movimentação real de dinheiro** entre bancos.
- **Cartão no link** (adquirente, A-20) e **CNAB/planilha**: fora desta versão.
- **Volume real** (milhares de baixas por dia, SDD-07 6.1): o mock não é teste de carga, e metas de desempenho estão **sem número agora** (decisão 11).

## 4. Como o Core chama o mock

**Regra única: o Core chama o mock pela mesma interface do real.** A porta já existe no SDD-07 4.6 (`Registradora`: `registrar`, `alterar`, `baixar`, `protestar`, `negativar`, com a resposta `aceito`, `recusado` ou `indisponivel`). O mock é **mais uma implementação** dessa porta, escolhida por `CORE_REGISTRADORA`, como a `registradoraSimulada` e a futura `registradoraNuclea` (D7-01).

**Sem contrato novo inventado.** Esta especificação **não** cria rota, campo, código de erro nem mensagem. O que o P156 e o SDD-07 não definem vira pergunta (seção 7):

- **Baixa e consulta não estão na porta.** A porta `Registradora` só cobre o caminho Core → registradora. A baixa efetiva entra hoje por `receberBaixa` (CB-40, origem `registradora`) e a lista da Núclea para a conciliação (CB-49) não tem interface escrita. Como o mock entrega M6, M8 e M9 ao Core é decisão do arquiteto (pergunta A).
- **Valores dos pedidos e das respostas** (`PedidoRegistro`, `protocolo`) são os do SDD-07; o mock não acrescenta campo.
- **Documento do pagador**: o mock recebe só o que a porta já envia ao real (CB-62) e **não grava** o CPF/CNPJ em log nem em arquivo; dados de teste são os inventados (Atlas Comércio Ltda, Nova Rota Transportes, Ateliê Verde, Marina Duarte).

**Idempotência.** O mock trata o id do envio como chave de idempotência, como o real fará (CC-05, critério 5): o mesmo pedido recebido duas vezes gera um só registro.

## 5. Cenários de teste (Dado / Quando / Então)

Todos valem só com o mock ligado e **planejados**. Os critérios do P156 continuam valendo; estes provam que o mock se comporta como a porta pede.

1. _Registro aceito._ **D** boleto recém-emitido (Atlas Comércio, R$ 1.250,00) e o mock em cenário "aceitar"; **Q** o envio é processado; **E** o boleto passa a `aberto`, há evento `registrado` e a tarifa de emissão é lançada uma vez (CC-05 c.1).
2. _Registro recusado._ **D** o mock em cenário "recusar o documento de Nova Rota com o motivo X"; **Q** o envio é processado; **E** `recusado` com o motivo, sem tarifa, nosso número continua gasto, e o boleto fica fora da lista padrão (CC-05 c.2).
3. _Indisponível e volta._ **D** o mock indisponível; **Q** a emissão é feita e depois o mock volta; **E** o boleto fica `em_registro`, é registrado na tentativa seguinte e a tarifa é lançada **uma vez só** (CC-05, TC-24 do SDD-07).
4. _Indisponível por 24 h._ **D** o mock indisponível por mais de 24 h; **Q** o prazo passa; **E** abre-se `registro_sem_resposta` e o Core continua tentando (CC-05 c.4).
5. _Idempotência do envio._ **D** o mesmo envio chega duas vezes ao mock; **Q** o Core reprocessa após queda; **E** não há registro duplicado (CC-05 c.5).
6. _Alteração recusada._ **D** boleto vencido e o mock em "recusar alteração"; **Q** o Core pede prorrogar; **E** o boleto volta à versão anterior e o histórico traz o motivo (CC-05 c.6, CC-09 c.8).
7. _Baixa efetiva._ **D** boleto `aberto` esperado em 102333 centavos e o mock enviando baixa de 102333 com id externo único; **Q** a baixa é recebida; **E** o Core credita, lança a tarifa em linha separada e marca `pago` (CC-13 c.1).
8. _Baixa repetida._ **D** a mesma baixa (mesmo id externo) enviada duas vezes; **Q** a segunda chega; **E** nenhum crédito novo e nenhum erro (CC-13 c.2).
9. _Baixa de versão antiga._ **D** boleto prorrogado e o mock enviando baixa pela linha anterior; **Q** a baixa chega; **E** vale como pagamento contra o valor da versão vigente (CC-13 c.3).
10. _Fora do esperado._ **D** o mock enviando, em casos separados: valor 100000 para esperado 102333; segunda baixa de boleto `pago`; baixa de boleto `cancelado`; baixa de nosso número inexistente; **Q** cada baixa chega; **E** o Core abre `valor_divergente`, `pagamento_duplicado`, `pago_apos_baixa` e `baixa_sem_boleto`, respectivamente, e só credita onde CC-14 manda (CC-14 c.1 a 4).
11. _Baixa operacional._ **D** boleto `aberto`; **Q** o Core pede cancelar e o mock aceita; **E** `cancelado`, com evento (CC-08 c.1). Com o mock recusando: o boleto continua `aberto` e o histórico traz o motivo.
12. _Conciliação com divergência._ **D** o mock enviou baixa de um boleto que o Core mantém `aberto`; **Q** a tarefa diária roda; **E** abre pendência `conciliacao` e **não altera** saldo nem boleto (CC-15 c.3).
13. _Conciliação consistente._ **D** lista do mock igual ao lado interno; **Q** roda; **E** nenhuma pendência nova (CC-15 c.1).
14. _Mock fora de ambiente de teste._ **D** ambiente que não é de teste ou demonstração; **Q** alguém tenta ligar o mock; **E** o Core recusa subir com ele (regra RN-M-01 abaixo) e fica na `simulada`.
15. _Sem dado real._ **D** uma emissão com pagador; **Q** examino o log e os arquivos do mock; **E** o documento do pagador não aparece em claro (CB-62).

## 6. Regras do mock

- **RN-M-01.** O mock só liga em ambiente de teste ou demonstração; nunca em produção. A regra exata de ambiente (valor de `CORE_AMBIENTE` ou equivalente) é **pergunta ao arquiteto** (C), com o mesmo cuidado de CB-48.
- **RN-M-02.** O mock **nunca** chama a Núclea real nem outro serviço externo.
- **RN-M-03.** O mock não move dinheiro e não decide regra de negócio: crédito, tarifa, situação do boleto e pendências são sempre do Core.
- **RN-M-04.** Todo comportamento fora do "aceitar" é **comandado pelo teste** (cenário); sem comando, o mock aceita, como a `registradoraSimulada`.
- **RN-M-05.** Os códigos e mensagens de recusa do mock são de teste e marcados como tal; **nunca** copiam códigos reais da Núclea sem manual (A-05, "verificar").
- **RN-M-06.** Nada do que o mock devolve é regra de negócio nova: se um cenário exigir regra que as histórias não têm, vira pergunta, não decisão do mock.

## 7. O que muda quando entrar a Núclea real

| Aspecto                | Com o mock                                    | Com a Núclea real                                                                                                   |
| ---------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Escolha da peça        | `CORE_REGISTRADORA` aponta para o mock        | aponta para `registradoraNuclea` (D7-01); **só configuração**, sem mudar CC-03 a CC-17 (RN-CC19-03)                 |
| Códigos de recusa      | códigos de teste                              | códigos reais, traduzidos para motivo seguro (A-05, "verificar")                                                    |
| Baixa efetiva          | enviada pelo mock, um evento por vez          | arquivo ou mensagem da Núclea, possivelmente em lote por conta (SDD-07 6.1)                                         |
| Baixa operacional      | sem D+2 nem decurso                           | regras do manual (RC-28, "verificar")                                                                               |
| Conciliação            | compara com a lista do mock                   | compara com a lista real da Núclea (A-17)                                                                           |
| Campo livre e fator    | de simulação                                  | do convênio e da regra vigente (A-04, RC-11, "verificar")                                                           |
| Boleto híbrido com Pix | fora                                          | depende do SDD-05 e da norma; data de risco **01/02/2027** (decisão 8)                                              |
| Homologação            | não existe                                    | aberta com a Núclea, em paralelo ao desenvolvimento (decisão 8)                                                     |
| Cenários de teste      | os da seção 5                                 | repetidos contra a homologação; o que o real recusar de forma diferente vira ajuste no mapa de códigos, não no Core |
| Mock                   | segue como ferramenta de teste e demonstração | segue em teste/demonstração; sai da produção por RN-M-01                                                            |

**Critério de troca.** A troca só vale quando os cenários 1 a 13 passarem contra a homologação sem alterar as regras do Core. O que divergir é registrado como ajuste de mapa de códigos ou pergunta, nunca remendado dentro do Core.

## 8. Decisões do Tide, 22/12

Fonte: `comunicacao/23-decisoes-tide-historias-core-22-12.md`. Já aplicadas no texto acima.

1. **Homologação com a Núclea (decisão 8):** abrir a homologação em paralelo ao desenvolvimento. Aplicada em 0, 1 e 7.
2. **Boleto híbrido com Pix, data de risco 01/02/2027 (decisão 8):** o mock não simula Pix; fica para especificação própria depois do SDD-05. Aplicada em 3 e 7.
3. **Serviço mockado que simula a Núclea (decisão 8):** proposta do Tide. Este documento é a **especificação**; **o cartão de implementação ainda está por decidir** e **não há implementação** até o Tide priorizar. Aplicada em todo o documento.
4. **Protesto e negativação só pessoa física no início (decisão 9):** vale para M10; o mock não distingue PF de PJ, a regra é do Core (CC-10). Aplicada em 2.
5. **Tarifa de cobrança: o parceiro define, o banco só o piso (decisão 10):** a tarifa é lançada pelo Core, nunca pelo mock (M1, M7). Aplicada em 2.
6. **Metas de desempenho: sem número agora (decisão 11):** o mock não é teste de carga. Aplicada em 3.

As decisões 1 a 7 do mesmo arquivo (conta bloqueada, TEF, limites, agendamento) são das histórias de conta e transferências e não afetam este documento.

## 9. Perguntas abertas

Ao arquiteto (sem custo ao Tide), porque definem contrato:

- **A. Baixa e consulta:** como o mock entrega ao Core a baixa efetiva (M6, M8) e a lista para a conciliação (M9), já que a porta `Registradora` do SDD-07 4.6 não os cobre? _Recomendo_ registrar no SDD-07 uma interface de entrada (`receberBaixa` já existe, CB-40) e outra de consulta, iguais para o mock e o real.
- **B. Comando de cenário:** qual a forma do comando que diz ao mock como responder (rota de teste, arquivo, injeção na configuração)? _Recomendo_ a que o SDD-07 já usa (`recusarSe(pedido)` e função de indisponibilidade na simulada), estendida, sem rota pública nova.
- **C. Trava de ambiente (RN-M-01):** qual valor de ambiente liga o mock e como o Core se recusa a subir com ele fora desses ambientes? _Recomendo_ a mesma trava de CB-48 (`CORE_AMBIENTE=demo`) mais o ambiente de teste.
- **D. Idempotência do envio:** a chave é o id do envio (CC-05 c.5); confirmar que o mock a usa como o real usará.

Ao Tide (decidir):

- **E. Cartão de implementação:** quando criar o cartão do mock e em qual prioridade? _Recomendo_ depois de CC-05 e CC-13 estarem liberadas, porque são o que o mock exercita.

---

_Fim. Rascunho de produto, **planejado, não liberado para implementação**. Nenhum código, tela, contrato novo ou dado real foi criado ou alterado._
