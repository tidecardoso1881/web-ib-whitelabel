# E00 · Base do internet banking

As rotas do menu lateral e as seis páginas da conta são filhas de `/banco`. Use o componente exportado da área ao preencher um esqueleto. Contato começa em `ContatoLauncher` no portal e no editor. O Pix expõe `PIX_FEATURES.extrato.path` e `devolverPixPath(id)`.

## Componentes da base

Use `AreaLayout` com as propriedades de `PageHeader` e, se houver atalhos, passe `shortcuts={{ label, items, storageKey }}`. Para funções que virão em outra rodada, use `EmBreveInterno({ feature, voltar? })`.

## Saldo e movimentações

O saldo de abertura já inclui os movimentos fictícios iniciais. Lançamentos novos efetivados entram no cálculo com sinal. Os agendamentos Pix ativos entram com data ISO no formato `AAAA-MM-DD` e status `futuro`. O histórico mantém a entrada original do Pix e registra cada devolução como saída. A aprovação usa o ID da pendência para evitar duplicar o lançamento quando a decisão é repetida. Para abrir um comprovante, navegue até `/banco/comprovante/:id`.

## P00c · Camada de serviços

```text
Tela → useConsulta / useMutacao → servicos.<dominio>
                                     ├─ simulado → dados da demo → Armazenamento
                                     └─ api → BFF (implementação futura)
Alteração no simulado → assinatura do domínio → nova consulta
```

Os contratos Zod validam requisição e resposta. A listagem do razão devolve os totais de todo o período filtrado, incluindo páginas fora da lista exibida. A consulta é assíncrona e pode ser repetida após uma falha. A Home e o comprovante fazem a leitura dinâmica pelos serviços.

O limite Pix disponível parte da configuração da conta e desconta débitos Pix efetivados do razão e envios gravados no Pix legado. Registros antigos de Pix preservam os movimentos existentes e passam a exibir o valor calculado pelo domínio de limites.

Dívida técnica: migrar Pix para serviços. As telas existentes continuam com os fluxos atuais, incluindo a leitura do limite compartilhado. Os widgets de demonstração da Home sem domínio próprio mantêm seus dados de exemplo.

### Rotas previstas para o BFF

### lancamentos

- `GET /contas/{conta}/lancamentos?de=&ate=&canal=&tipo=&status=&pagina=&tamanho=`
- `GET /contas/{conta}/lancamentos/{id}`
- `POST /contas/{conta}/lancamentos`
- `GET /contas/{conta}/saldo`

### aprovacoes

- `GET /contas/{conta}/aprovacoes?tipo=&status=&pagina=&tamanho=`
- `POST /contas/{conta}/aprovacoes`
- `POST /contas/{conta}/aprovacoes/aprovar`
- `POST /contas/{conta}/aprovacoes/reprovar`

### limites

- `GET /contas/{conta}/limites`
- `PATCH /contas/{conta}/limites/{tipo}?pessoa=`
- `GET /contas/{conta}/limites/{tipo}/verificacao?pessoa=&valor=`

### favorecidos

- `GET /contas/{conta}/favorecidos?pagina=&tamanho=`
- `POST /contas/{conta}/favorecidos` ou `PUT /contas/{conta}/favorecidos/{id}`
- `DELETE /contas/{conta}/favorecidos/{id}`

### pix

- `GET /contas/{conta}/pix/chaves`
- `POST /contas/{conta}/pix/chaves`
- `DELETE /contas/{conta}/pix/chaves/{chaveId}`
- `GET /contas/{conta}/pix/cobrancas?status=&pagina=&tamanho=`
- `POST /contas/{conta}/pix/cobrancas`
- `POST /contas/{conta}/pix/pagamentos`
- `GET /contas/{conta}/pix/agendamentos?status=&pagina=&tamanho=`
- `POST /contas/{conta}/pix/agendamentos`
- `PATCH /contas/{conta}/pix/agendamentos/{agendamentoId}`
- `DELETE /contas/{conta}/pix/agendamentos/{agendamentoId}`
- `GET /contas/{conta}/pix/transacoes/{transacaoId}/devolucoes/disponivel`
- `POST /contas/{conta}/pix/transacoes/{transacaoId}/devolucoes`

### contas

- `GET /contas`
- `GET /contas/{conta}`
- `PUT /sessao/conta`
- `GET /contas/{conta}/saldo`

### usuario

- `GET /usuarios/{usuario}/perfil`
- `GET /usuarios/{usuario}/dados-cadastrais?conta=`
- `GET /usuarios/{usuario}/seguranca`
- `GET /usuarios/{usuario}/dispositivos`

### notificacoes

- `GET /usuarios/{usuario}/notificacoes?pagina=&tamanho=&tipo=&naoLidas=`
- `PATCH /usuarios/{usuario}/notificacoes`
- `DELETE /usuarios/{usuario}/notificacoes`
