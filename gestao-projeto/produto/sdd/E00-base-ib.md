# E00 · Base do internet banking

As rotas do menu lateral e as seis páginas da conta são filhas de `/banco`. Use o componente exportado da área ao preencher um esqueleto. Contato começa em `ContatoLauncher` no portal e no editor. O Pix expõe `PIX_FEATURES.extrato.path` e `devolverPixPath(id)`.

## APIs de demonstração

Passe o `accountId` da sessão. As listas usam armazenamento versionado por conta e notificam as telas na mesma aba e em outras abas.

| Módulo              | Assinaturas                                                                                                                                                                                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lancamentos`       | `useLancamentos(conta)`, `lerLancamentos(conta)` → `Lancamento[]`. `registrarLancamento(conta, lancamentoComIdOpcional)` → `Lancamento`. `saldoAtual(conta)`, `useSaldoAtual(conta)` → número.                                                                                |
| `aprovacoes`        | `useAprovacoes(conta)`, `lerAprovacoes(conta)` → `Pendencia[]`. `enfileirar(conta, { tipo, descricao, valor, lancamento, id?, criadaEm?, criadaPor? })` → `Pendencia`. `aprovar(conta, ids)`, `reprovar(conta, ids, motivo)` → pendências decididas nesta chamada.            |
| `favorecidos`       | `useFavorecidos(conta)`, `lerFavorecidos(conta)` → `Favorecido[]`. `salvarFavorecido(conta, favorecidoComIdOpcional)` → `Favorecido`. `removerFavorecido(conta, id)` → booleano.                                                                                              |
| `limites`           | `useLimites(conta)`, `lerLimites(conta)` → limites da Home ou `null`. `cabeNoLimite(conta, tipo, valor, pessoa = 'pj')` → booleano. `ajustarLimite(conta, tipo, novoTotal, pessoa = 'pj')` → limite atualizado ou `null`. `excedeAlcada(valor)` aplica a alçada de R$ 50.000. |
| `pix`               | `valorDisponivelDevolucao(conta, transacaoId)` → número. `registrarDevolucao(conta, transacaoId, valor, motivo)` → `PixTransacao` de tipo `devolucao` ou `null` se a devolução não for possível.                                                                              |
| `confirmarOperacao` | `useConfirmarOperacao()` → `{ confirmarOperacao, dialogo, confirmando }`. Renderize `dialogo` e aguarde `confirmarOperacao({ titulo, resumo })`, que resolve para `true` ao confirmar a senha de demonstração e para `false` ao cancelar.                                     |

Use `AreaLayout` com as propriedades de `PageHeader` e, se houver atalhos, passe `shortcuts={{ label, items, storageKey }}`. Para funções que virão em outra rodada, use `EmBreveInterno({ feature, voltar? })`.

## Saldo e movimentações

O saldo de abertura já inclui os movimentos fictícios iniciais. Lançamentos novos efetivados entram no cálculo com sinal. Os agendamentos Pix ativos entram com data ISO no formato `AAAA-MM-DD` e status `futuro`. O histórico mantém a entrada original do Pix e registra cada devolução como saída. A aprovação usa o ID da pendência para evitar duplicar o lançamento quando a decisão é repetida. Para abrir um comprovante, navegue até `/banco/comprovante/:id`.
