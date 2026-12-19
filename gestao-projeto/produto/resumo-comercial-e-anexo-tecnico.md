# Proposta · resumo comercial curto e anexo técnico controlado

**Para:** Tide · **Data:** 19/12/2026 · **Cartão:** P126-PM-RESUMO-COMERCIAL-ANEXO · **Épico:** CORE-AJUSTES-TIDE · **Item do parecer:** DOC-07 · **Autor:** PM · **Situação:** proposta, aguarda aprovação do Tide

## Para que serve

O parecer independente de 19/12 (DOC-07) apontou que a Especificação do core serve a dois públicos que não deveriam ler o mesmo texto: quem avalia a compra (precisa de poucas páginas, sem promessa que o produto não sustenta) e quem avalia a engenharia (precisa do detalhe, que também mostra fragilidades). Esta proposta separa os dois em **resumo comercial** e **anexo técnico**, diz o que entra em cada um, quem lê o anexo, e traz a recomendação do PM.

Ela não cria regra de produto. Toda afirmação de disponibilidade cita a [matriz de disponibilidade](matriz-disponibilidade.md) (sigla **MAT**, com a seção). Onde a matriz diz "sem evidência", este texto também diz.

## 1. Como classificar cada afirmação

Todo item dos dois documentos leva uma etiqueta, com os mesmos quatro termos da MAT (seção "Como ler"):

| Etiqueta                      | Quer dizer                                                                                                    | Pode aparecer no resumo comercial?                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **Demonstrado**               | Dá para ver e clicar hoje, com dado inventado, no navegador ou em arquivo local. Não é dinheiro real.         | Sim, sempre com a frase "demonstração, dado fictício" |
| **Implementado e verificado** | Há código fora do navegador **e** teste automatizado. Só isso: nunca foi testado com dinheiro ou parceiro.    | Sim, com o limite escrito ao lado                     |
| **Alvo**                      | Desenhado em SDD, ainda não construído. Todos os SDDs são proposta.                                           | Sim, só como "roteiro", sem data                      |
| **Depende do parceiro**       | Só funciona de verdade com sistema, contrato, licença ou homologação de terceiro, hoje sem provedor definido. | Só como condição, nunca como capacidade               |

Estado de cada tema, copiado da MAT §1 (conferir lá antes de qualquer revisão):

| Tema            | Demonstrado                   | Implementado e verificado                  | Alvo                                  | Depende do parceiro                        | Fonte        |
| --------------- | ----------------------------- | ------------------------------------------ | ------------------------------------- | ------------------------------------------ | ------------ |
| Saldo e extrato | Sim                           | Sim, só caminho IB → BFF → core em arquivo | Postgres, paginação, saldos separados | Razão e conta oficiais: sem evidência      | MAT §1, §2.1 |
| Transferências  | Sim (TEF, TED, agendada)      | Só TEF imediata entre contas da sessão     | TED, agendamento e limites no core    | Liquidante da TED: sem evidência           | MAT §1, §2.2 |
| Pix             | Sim, tudo no navegador        | **Não**                                    | Pix no core, DICT e SPI por portas    | SPI, DICT, ISPB próprio: sem evidência     | MAT §1, §2.3 |
| Boleto e DDA    | Sim, no navegador             | **Não** (só compensação de demonstração)   | Consulta, pagamento, DDA              | Base de boletos, liquidante: sem evidência | MAT §1, §2.4 |
| Cobrança        | Sim, no navegador             | **Não**                                    | Emissão, registro, liquidação, links  | Registradora: sem evidência                | MAT §1, §2.5 |
| Aprovações      | Sim, no navegador             | **Não**                                    | Fila no core e workflow da Sinergia   | Regra é do produto; ver MAT §2.6           | MAT §1, §2.6 |
| Retaguarda      | Sim, 3 telas                  | Parcial, sem login                         | BFF próprio, login, 10 telas          | Operação real: sem evidência               | MAT §1, §2.7 |
| CMS             | Sim, guarda e devolve a marca | Parcial, sem login                         | BFF do CMS, workflow, versões         | Nenhum identificado                        | MAT §1, §2.8 |
| Comercial       | Sim, landing e editor         | Parcial; contato não é enviado             | Envio do pedido ao BFF                | Nenhum identificado                        | MAT §1, §2.9 |

## 2. Resumo comercial

**Público:** quem decide a compra (diretoria, comprador, jurídico do futuro parceiro white-label). **Tamanho:** até 4 páginas. **Tom:** o que o produto é e o que já se vê funcionando; nada que dependa de licença ou de parceiro apresentado como pronto.

### 2.1 Índice proposto

1. **O que é o produto.** Banco digital para empresas, vendido como marca branca, em três canais: internet banking, app e retaguarda de operação. Fonte do escopo: Especificação do core §1, `00-visao-objetivo.md`.
2. **O que o parceiro recebe.** Marca própria montada no editor, internet banking e app com a identidade dele, retaguarda de operação (3 telas na demonstração). Etiqueta: demonstrado (MAT §2.7 a §2.9). Quem opera depois da entrega **não** é prometido: a MAT §2.7 diz "operação real 24 h: sem evidência", a MAT §3 item 4 diz que não existe operação, e a pergunta M-06 está aberta. Qualquer frase sobre isso é **dependência**, não promessa.
3. **O que você pode ver hoje.** Uma tabela só, com a lista dos temas da seção 1 e uma coluna "estado" com as quatro etiquetas. Abre com a frase: "Todo valor mostrado é fictício." (MAT §3, item 3).
4. **Como o dinheiro é protegido (desenho).** Valor em centavos inteiros, lançamentos que não se editam, operação que soma zero. Etiqueta: **alvo**, exceto o que a MAT §2.1 marca como verificado em arquivo.
5. **O que depende de parceiros regulados.** Lista curta e honesta: Pix, TED, boleto e cobrança reais precisam de instituição, liquidante e registradora que ainda não estão definidos (MAT §2.2 a §2.5, §4 M-01 a M-05).
6. **Próximos passos e roteiro.** Em ordem de construção, sem data (Especificação do core §4).
7. **Como avaliar a fundo.** Aviso de que existe um anexo técnico, sob pedido e sob a regra da seção 4.

### 2.2 O que entra

- Frases do tipo "demonstrado em ambiente de demonstração" para Pix, boleto, cobrança, aprovações e retaguarda (MAT §1: nenhum está em "implementado e verificado", exceto retaguarda e CMS, que a matriz marca como "parcial").
- Saldo, extrato e TEF entre contas da sessão como único caminho **implementado e verificado**, com o limite como a matriz o escreve: "arquivo JSON, sem trava de banco, sem partidas dobradas, sem trilha"; a sessão é fixa, sem login real (MAT §2.1, §2.2).
- O roteiro como **alvo**, com a palavra "proposta".
- As quatro condições de parceiro externo como **dependência declarada** (MAT §2.2 a §2.5).

### 2.3 O que fica de fora

Cada linha abaixo vem do limite da MAT §3 e vale para o texto, a apresentação e a demonstração falada.

| Fica de fora                                                                                     | Por quê                                                                                                           | Fonte                |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | -------------------- |
| Qualquer frase de acesso ao Pix, ao DICT ou ao SPI ("opera Pix", "conectado ao Bacen", "ISPB")   | Não há acesso, certificado nem participação. A demonstração roda código nosso, sem rede.                          | MAT §2.3, §3 item 1  |
| Qualquer afirmação de conformidade (regulamento do Pix, PLD/FT, LGPD, prazo de guarda)           | Nenhum documento a sustenta. Prazos "verificar" ficam em configuração; guarda da trilha é a dúvida V-8.           | MAT §3 item 2        |
| "Dinheiro real", "saldo real", "operação 24 h", "conciliação", "suporte"                         | Valores são inventados; o core guarda em arquivo JSON; não existe operação.                                       | MAT §3 itens 3 e 4   |
| Nome de banco, instituição de pagamento, liquidante, registradora ou base de boletos             | Nenhum documento nomeia provedor. Qualquer nome seria "sem evidência".                                            | MAT §3 item 5        |
| Contagem de testes, nomes de arquivo, portas, tabelas, diagramas de código                       | Pertence ao anexo técnico. No resumo vira ruído e convida a leitura de "verificado" como "homologado".            | MAT, "Como ler"      |
| Limitações de segurança do core (sem autenticação, sem trilha, retaguarda sem login, CMS aberto) | Vão inteiras para o anexo, onde são lidas por quem pode avaliá-las, e não são omitidas de quem pergunta. Ver 4.3. | MAT §2.1, §2.7, §2.8 |
| Datas de entrega de qualquer módulo "alvo"                                                       | Todos os SDDs são proposta; nenhum documento fixa prazo.                                                          | MAT, "Como ler"      |

Regra de redação: "verificado" nunca aparece sem a definição "teste automatizado existe" ao lado. Se a frase não couber com a etiqueta e a fonte, ela não entra.

## 3. Anexo técnico

**Público:** arquitetos, segurança, auditoria e diligência técnica do futuro parceiro. **Tamanho:** sem limite. **Tom:** o estado real, inclusive o que não funciona.

### 3.1 Índice proposto

| #   | Seção                                    | Conteúdo                                                                                     | Origem                                 |
| --- | ---------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------- |
| A1  | Como ler e glossário                     | Quatro etiquetas, "parceiro" (tenant) × "parceiro externo", siglas                           | MAT "Como ler"                         |
| A2  | Matriz de disponibilidade e dependências | A matriz inteira, tema a tema, com "quem fornece" e integração, homologação e operação       | MAT §1, §2                             |
| A3  | Inventário do que existe hoje            | Apps, pacotes, portas, o que é simulado, divergências DI-nn                                  | `arquitetura/inventario.md`            |
| A4  | Especificação do core                    | Módulos, regras gerais, etapas, decisões em aberto, dúvidas V-nn                             | `arquitetura/especificacao-core.md`    |
| A5  | SDDs e UMLs                              | Detalhe por módulo (fundação, contas, transferências, Pix, boleto, cobrança, workflow)       | `arquitetura/sdd/`, `arquitetura/uml/` |
| A6  | Limites conhecidos e riscos              | Sem autenticação no core, sem trilha, retaguarda sem login, CMS sem login, guarda em arquivo | MAT §2.1, §2.7, §2.8; INV §2.7, DI-01  |
| A7  | O que a demonstração não prova           | As cinco frases da MAT §3, na íntegra                                                        | MAT §3                                 |
| A8  | Dúvidas abertas com o dono do produto    | Tabela M-01 a M-09 e o estado de cada resposta                                               | MAT §4                                 |
| A9  | Registro de acesso e de versão           | Quem recebeu, quando, qual versão (ver seção 4.4)                                            | Esta proposta                          |

O anexo é **montado a partir dos documentos existentes**, não reescrito: A2 a A5 são links para a fonte, para não criar uma terceira cópia que diverge. Só A1, A6, A7 e A9 são texto novo.

## 4. Quem pode ver o anexo técnico

Hoje nenhum documento do repositório define classificação de acesso: esta é uma **proposta**, não regra vigente.

### 4.1 Níveis

| Nível                     | Quem                                                                       | Vê o resumo | Vê o anexo                                   |
| ------------------------- | -------------------------------------------------------------------------- | ----------- | -------------------------------------------- |
| Público de venda          | Prospecto e comprador, antes de qualquer acordo                            | Sim         | **Não**                                      |
| Parceiro sob NDA          | Parceiro white-label ou candidato com acordo de confidencialidade assinado | Sim         | Sim, **A1, A2, A6, A7, A8** (sem A3 a A5)    |
| Avaliador técnico sob NDA | Arquiteto ou auditoria indicada por escrito pelo parceiro, em diligência   | Sim         | Sim, **todas as seções**, na versão numerada |
| Interno                   | Tide, PM, arquiteto, desenvolvedores                                       | Sim         | Sim, tudo, na versão de trabalho             |

### 4.2 Regras

1. **O Tide autoriza cada liberação** do anexo, por escrito, nomeando quem recebe e qual nível. Sem autorização, só o resumo sai.
2. **NDA antes do anexo.** O modelo e o texto do NDA são do jurídico; este documento não os define.
3. **Nunca em repositório público nem em anexo de e-mail aberto.** Entrega por link com expiração e nome de quem recebeu, ou em sala de dados.
4. **Versão numerada e datada** por entrega (A9), para saber o que cada pessoa viu quando algo mudar.
5. **Sem dado de cliente real.** Nada de cliente real existe hoje nos documentos (MAT §3 item 3); qualquer inclusão futura reabre esta regra.

### 4.3 Por que as limitações vão no anexo e não somem

O anexo mostra fragilidades (sem autenticação no core, retaguarda sem login, marca do CMS legível por quem souber o id). Isso é a razão de restringir o acesso, **não** de omitir a informação de quem avalia a compra. Se o comprador ou o parceiro perguntar, a resposta é a da MAT, sem suavizar. O resumo comercial já traz, no item 5 do índice, que o produto depende de parceiros regulados e não está operando com dinheiro real.

### 4.4 Verificações antes de liberar (lista curta)

- Todas as frases de disponibilidade têm etiqueta e fonte MAT.
- Nada na lista de "fica de fora" (2.3) aparece no resumo.
- A matriz está na data do inventário vigente (MAT §5, "Como manter").
- Nenhum nome de empresa real ou de marca de protótipo nos textos.

## 5. Recomendação do PM

**Recomendo aprovar a separação em dois níveis, com estas escolhas:**

1. **Resumo comercial de até 4 páginas**, com o índice da seção 2.1, que entrega só o que é demonstrado, o único caminho implementado e verificado (saldo, extrato, TEF) com seu limite, o roteiro como alvo e as dependências de parceiro como condição. _Motivo:_ o risco comercial e jurídico está em o comprador ler "verificado" como "homologado" ou "demonstrado" como "operando"; o resumo precisa impedir essa leitura (MAT §3).
2. **Anexo técnico montado por links** (seção 3), não reescrito. _Motivo:_ uma terceira cópia dos mesmos fatos divergiria da matriz e do inventário em semanas.
3. **Acesso por nível, com NDA e autorização do Tide** (seção 4). Parceiro sob NDA vê o anexo reduzido (A1, A2, A6, A7, A8); só o avaliador técnico indicado vê tudo. _Motivo:_ o anexo expõe lacunas de segurança que o resumo não precisa expor, mas que não podem ser negadas a quem diligencia.
4. **Antes de qualquer envio, responder M-09** (aceitar as frases da MAT §3 como limite do texto de venda). Sem isso, o resumo não sai. As demais dúvidas M-01 a M-08 não travam o resumo: ele as trata como "depende do parceiro, sem provedor definido". Travam, sim, qualquer frase que prometa Pix, TED, boleto ou cobrança reais.
5. **Regra de congelamento:** o resumo só é refeito quando a MAT mudar de coluna em algum tema (MAT §5).

**Alternativa descartada:** manter um documento único com "nota de rodapé". Rejeitada porque o mesmo texto serviria mal aos dois públicos e a restrição de acesso ficaria impossível.

## 6. Perguntas ao Tide

| #    | Pergunta                                                                                                        | Se não houver resposta                          |
| ---- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| R-01 | Aprova a separação em resumo comercial (até 4 páginas) e anexo técnico por links, como na seção 5?              | Nada é produzido; segue o documento único atual |
| R-02 | Aprova os quatro níveis de acesso e que só o Tide autoriza liberação do anexo (seção 4)?                        | O anexo não sai para ninguém de fora            |
| R-03 | Já existe NDA padrão com modelo aprovado pelo jurídico? Quem o assina pela Sinergia?                            | O nível "parceiro sob NDA" fica sem uso         |
| R-04 | Confirma M-09 (frases da MAT §3 como limite do texto de venda)?                                                 | O resumo não é escrito                          |
| R-05 | A existência do anexo pode ser citada no resumo (item 7 do índice), ou o Tide prefere oferecê-lo só em reunião? | O item 7 fica de fora                           |

## 7. Próximo passo, se aprovado

Um cartão para o PO de Whitelabel/Comercial/Institucional escrever o resumo (seção 2.1) e um cartão do PM para montar o anexo (seção 3.1), ambos conferidos contra a MAT. Nenhum dos dois altera código.
