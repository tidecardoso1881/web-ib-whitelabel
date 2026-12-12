# PRD · Vitrine de internet banking white-label

> Documento único do produto. Diz **o que** é a vitrine, **para quem**, **por quê** e **como saber se deu certo**. O detalhe de cada parte está nos [épicos](epicos/README.md); o detalhe técnico, nas [specs (SDD)](sdd/README.md).

| Campo              | Valor                                                            |
| ------------------ | ---------------------------------------------------------------- |
| Dono do produto    | Tide Cardoso                                                     |
| Situação           | Em revisão (fase 4)                                              |
| Última atualização | 11/12/2026                                                       |
| Referência visual  | Figma "IB Home", página v5 + catálogo `/componentes` (protótipo) |
| Marca padrão       | Sinergia Soft (nenhuma referência à marca original do Figma)     |

## 1. Problema

Bancos, fintechs e cooperativas que querem uma conta digital PJ com marca própria têm dificuldade de **enxergar o resultado antes de contratar**. Propostas em slides e PDFs não mostram como o banco vai ficar com a marca deles, e uma demonstração sob medida custa semanas de trabalho do time comercial a cada cliente.

Sem uma vitrine, o time do Tide perde negócios para quem chega com algo "pronto para ver" e gasta tempo de especialista em demonstrações repetidas.

## 2. Solução em uma frase

Uma **vitrine on-line** onde qualquer pessoa **monta o próprio internet banking** em minutos, com a sua marca, navega por ele com dados fictícios, compartilha o resultado e, no fim, **pede para contratar** o time que o constrói de verdade.

## 3. Público

| Persona                         | Quem é                                                                     | O que quer da vitrine                                                    |
| ------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Visitante decisor**           | Diretor ou gerente de produto de um banco, fintech, cooperativa ou empresa | Ver rápido como seria o banco com a marca dele e falar com o time        |
| **Visitante técnico**           | CTO ou líder de tecnologia que avalia o fornecedor                         | Ver qualidade: telas completas, acessibilidade, tema claro e escuro      |
| **Comercial do Tide**           | Quem faz a demonstração ao vivo para o cliente                             | Montar a marca do cliente na frente dele e percorrer as telas sem falhas |
| **Usuário do banco** (simulado) | O operador da conta da empresa (financeiro, sócio, aprovador)              | É o personagem das telas: as histórias dos épicos são escritas para ele  |

## 4. Jornada do visitante

```
Landing da vitrine → Monte seu banco → Login com a marca → Portal com a marca → Compartilhar → Formulário de contato
```

1. **Chega** pela landing da vitrine e entende a proposta em uma frase.
2. **Monta o banco**: nome, logo, cores, fonte, fundo e layout do login, vendo tudo ao vivo.
3. **Entra** no banco pelo login com a marca dele (senha e token de demonstração).
4. **Navega**: Home com painel de widgets que ele organiza, extrato, PIX, pagamentos, cobrança e o resto, com dados fictícios.
5. **Compartilha** o link do banco dele com sócios e equipe.
6. **Pede o banco** pelo formulário de contato, que leva junto o link da marca criada.

O botão "Quero o meu banco" fica acessível em todos os passos.

## 5. Objetivos

| #   | Objetivo                                                      | Como medimos                                                                             |
| --- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| O1  | O visitante vê o banco com a marca dele em menos de 3 minutos | Tempo entre abrir a landing e entrar no portal com marca própria                         |
| O2  | A vitrine gera contatos qualificados para o time              | Formulários enviados por semana, com link de marca anexado                               |
| O3  | A demonstração ao vivo do comercial não depende de preparação | Demos feitas só com a vitrine, sem montagem prévia                                       |
| O4  | A vitrine prova qualidade técnica                             | Acessibilidade WCAG AA, testes automáticos verdes, tema claro e escuro em todas as telas |

## 6. Fora do escopo

| O que fica fora                                | Por quê                                                                       |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| Transações reais, integração com core bancário | É uma vitrine: tudo é simulado. A camada de dados é única para trocar depois. |
| Cadastro e login reais de visitantes           | Aumenta atrito e exige servidor; o link compartilhável cumpre o papel.        |
| App mobile nativo                              | O portal é web e responsivo; app é outro produto.                             |
| Landing institucional de cada cliente          | Cada cliente terá a sua; o Figma dela é só referência.                        |
| Chat de atendimento                            | Só existe um esboço no Figma.                                                 |

## 7. Requisitos

### P0: sem isso a vitrine não vai ao ar (onda 1)

- **R1 Monte seu banco:** editor de marca com pré-visualização ao vivo e link para compartilhar. ([E1](epicos/E01-monte-seu-banco.md))
- **R2 Acesso:** login nos 3 layouts, senha com teclado virtual, token e escolha de conta. ([E2](epicos/E02-acesso.md))
- **R3 Estrutura do portal:** topo, menu, rodapé, ocultar valores e tema. ([E3](epicos/E03-estrutura-do-portal.md))
- **R4 Home e painel de widgets:** widgets que a pessoa move, redimensiona, tira e coloca, com o layout guardado por usuário e marca. ([E4](epicos/E04-home-painel-de-widgets.md))
- **R5 Contato:** formulário que chega ao time do Tide. ([E13](epicos/E13-contato.md))
- **R6 Qualidade em tudo:** nenhuma cor fixa (tudo vem da marca), WCAG AA, tema claro e escuro, dados fictícios, pipeline verde.

### P1: deixa a demo rica (ondas 2 e 3)

- Extrato, PIX, Transferir e pagar, Cobrança e Aprovações (E5 a E9).

### P2: completa o banco (onda 4)

- Cartões, Crédito e Conta e configurações (E10 a E12).
- Publicação com domínio próprio, logo do visitante guardado num serviço para o link compartilhado levar junto.

## 8. Métricas de sucesso

| Tipo       | Métrica                                          | Meta inicial         |
| ---------- | ------------------------------------------------ | -------------------- |
| Antecipada | % de visitantes que terminam o "Monte seu banco" | 40%                  |
| Antecipada | % de quem entra no portal e abre 3 ou mais telas | 50%                  |
| Antecipada | % de visitantes que compartilham o link          | 15%                  |
| Tardia     | Contatos pelo formulário por mês                 | a definir com o Tide |
| Tardia     | Contatos que viram reunião comercial             | a definir com o Tide |

As métricas dependem de uma ferramenta de análise de uso, decidida junto com a publicação (D3).

## 9. Decisões em aberto

| #   | Pergunta                                  | Quem decide | Bloqueia?                              |
| --- | ----------------------------------------- | ----------- | -------------------------------------- |
| D1  | Ordem das ondas                           | Tide        | **Decidida 11/12: onda 1 primeiro**    |
| D2  | Para onde vai o formulário de contato     | Tide        | Antes do E13                           |
| D3  | Onde a vitrine fica no ar                 | Tide        | No fim da onda 1                       |
| D4  | Logo do visitante no link compartilhado   | Tide        | Junto com a D3                         |
| D5  | Cards da Home podem alargar além do Figma | Tide        | **Decidida 11/12: sim, 1 a 3 colunas** |

## Telas suportadas (regra do Tide, 11/12/2026)

O portal funciona em **desktop** (1920, 1440 e 1366 px) e **tablet** (a partir de 768 px). Em tela menor que isso (celular, ou janela de computador estreita ou com zoom alto) o portal não aparece: aparece um aviso com a marca, pedindo uma tela maior ou ajuste do zoom. Cada checklist de validação confere desktop, tablet e o aviso.

## 10. Fases

| Onda | Épicos                                              | Resultado                                        |
| ---- | --------------------------------------------------- | ------------------------------------------------ |
| 1    | E1, E2, E3, E4, E13                                 | Demo completa do funil: já pode ir para clientes |
| 2    | E5 Extrato, E6 PIX, E7 Transferir e pagar           | O dia a dia do banco                             |
| 3    | E8 Cobrança, E9 Aprovações                          | O diferencial PJ                                 |
| 4    | E10 Cartões, E11 Crédito, E12 Conta e configurações | Banco completo                                   |

## 11. Como o trabalho é documentado

| Nível     | Documento                                                       | Quem lê                   |
| --------- | --------------------------------------------------------------- | ------------------------- |
| Produto   | Este PRD                                                        | Tide, comercial, clientes |
| Épico     | `epicos/`: features e histórias com critérios Dado/Quando/Então | Tide valida na tela       |
| História  | `sdd/`: spec técnica curta, de onde saem o código e os testes   | Claude (o agente)         |
| Protótipo | Figma + catálogo `/componentes`                                 | Todos                     |
