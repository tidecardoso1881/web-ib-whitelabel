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

## P00b · Recursos liberados e bloqueados

Controle de **vitrine**, não segurança: a proteção de verdade vem do BFF. Padrão: tudo liberado.

- **Registro:** `src/config/recursos.ts` (`RecursoId`, `RECURSOS`, `PERFIS`, `recursoDaRota`, `modoAdmin`).
- **Decisão:** `src/config/recursosStore.ts`, com `useSyncExternalStore`. Ordem: configuração salva (`localStorage['ib:recursos-config']`, `{ versao: 1, bloqueados }`, validada com zod; ids desconhecidos ignorados) → perfil (`localStorage['ib:recursos-perfil']`, depois `VITE_PERFIL_RECURSOS`) → `completo`.
- **Leitura nas telas:** `useRecurso(id)` → `{ liberado, recurso }`; `useRotaLiberada(endereço)`; função pura `recursoLiberado(id, bloqueados?)`. Se o pai está bloqueado, os filhos também.
- **Guarda:** `RecursoGuard` (por id) e `RecursoPorRota` (layout do router: acha o recurso pelo endereço, vale para filhos e URL direta). Bloqueado: `RecursoBloqueado` com a página real desfocada (`inert`, `aria-hidden`), trilha e título nítidos e o cartão "Disponível na versão completa". Os botões "Quero o meu banco" (`abrirContato()` dispara o evento `ib:abrir-contato`) e "Voltar ao início".
- **Cadeado:** menu lateral (`SideNavItem`, nome "<Nome> (bloqueado na demonstração)"), faixa de atalhos e "Organizar atalhos" (`ShortcutStrip`, `ShortcutTileDaRota`).
- **Administração:** `VITE_MODO_ADMIN=true` (`.env.local`, nunca commitado; modelo em `.env.example`) mostra "Recursos da demonstração" no menu do avatar e abre `/banco/admin/recursos`; sem o modo, a rota volta para a Início. A página e o id `admin` não são recursos bloqueáveis.

### Como trocar o perfil sem rebuild

No navegador: `localStorage.setItem('ib:recursos-perfil', 'comercial')` e recarregar (`'completo'` ou apagar a chave volta ao padrão). A configuração salva pela página de administração tem prioridade sobre o perfil; "Restaurar padrão" apaga as duas. No build: `VITE_PERFIL_RECURSOS=comercial`.

O perfil `comercial` é uma lista provisória (aprovações, cartões, crédito, limites, tarifas, multicontas, pagamento em lote e Pix agendado): decisão do Tide.
