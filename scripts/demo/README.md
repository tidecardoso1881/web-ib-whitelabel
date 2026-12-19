# Demonstração local

Na raiz do repositório, com Node 24 e as dependências do projeto instaladas, execute

```sh
npm run demo
```

Abra [o índice](http://localhost:5400) quando aparecer a mensagem de disponibilidade.
Use Ctrl+C para encerrar. Se alguma porta estiver ocupada, libere a porta indicada e repita o comando.
Atalho: `npm run demo`.

| Porta | Serviço                                                    |
| ----- | ---------------------------------------------------------- |
| 5400  | Índice com verificação HTTP a cada 5 segundos              |
| 5401  | Comercial estático com dados simulados                     |
| 5402  | Marcas salvas no CMS, somente leitura                      |
| 5403  | Internet Banking em `/entrar` e catálogo em `/componentes` |
| 5404  | Retaguarda                                                 |
| 5405  | BFF usado pelo IB                                          |
| 5406  | Core compartilhado pela Retaguarda e pelo BFF              |
| 5407  | Caixa de entrada simulada                                  |

Todos os servidores escutam em `127.0.0.1`. Os três builds de preview ficam em uma pasta temporária da execução.
O sexto link abre o catálogo do IB. Os indicadores verificam as páginas, sem executar operações bancárias.

## Conferência

- Entre no IB, escolha uma empresa e anote o saldo do cabeçalho. Confirme um ajuste na mesma conta pela Retaguarda e recarregue o IB. O adaptador de serviços da demo consulta contas e saldo no BFF. As demais funções do IB, incluindo lançamentos locais, continuam simuladas.
- O CMS usa os IDs de `apps/cms/.dados/marcas.json` e consulta cada marca pela API existente. Sem arquivo, a lista começa vazia. O Comercial desta demo usa dados fixos.
- Na caixa, clique em **Enviar e-mail de teste**, abra a mensagem e baixe `teste.txt`. O conteúdo é `Teste de entrega`. **Limpar caixa** exclui todas as mensagens após confirmação. Os dados ficam em memória e em `%TEMP%/ib-demo-mensagens.json`. Use apenas dados fictícios. Não há SMTP nem envio pelo Comercial.

Para isolar testes, a variável opcional `DEMO_DADOS` pode apontar para uma pasta existente dedicada a `core.json`, `marcas.json` e `mensagens.json`.

## API da caixa

Envie `POST /api/mensagens` com `Content-Type: application/json`. O limite é de 10 MB para o corpo completo, incluindo base64. O servidor responde com o ID e status 201.

```json
{
  "para": "marina@example.com",
  "assunto": "Teste",
  "texto": "Confira o anexo.",
  "anexos": [{ "nome": "teste.txt", "tipo": "text/plain", "conteudoBase64": "VGVzdGU=" }]
}
```

`GET /api/mensagens` lista os resumos, `GET /api/mensagens/{id}/anexos/{indice}` baixa um anexo a partir do índice zero e `DELETE /api/mensagens` limpa a caixa.

A configuração Vitest da raiz cobre apenas os apps. Rode a suíte da caixa separadamente na raiz.

```sh
npx vitest run --config scripts/demo/vitest.config.mjs
```

## Atalhos para Windows

A pasta `scripts/demo/atalhos` tem um arquivo `.cmd` por sistema (Índice, Comercial, CMS, Internet Banking, IB da Sinergia, Retaguarda e Caixa de e-mail). Com dois cliques, ele atualiza o código com `git pull`, instala as dependências quando o `package-lock.json` mudou, sobe o `npm run demo` numa janela separada (se ainda não estiver no ar) e abre a página no navegador. Feche a janela "Demonstracao IB" para encerrar.

Para ter os atalhos na Área de Trabalho, dê dois cliques em `criar-atalhos-na-area-de-trabalho.cmd` uma vez.

O "IB da Sinergia" abre o login com a marca Sinergia Soft do design system, gravada no CMS local da demo com o ID `sinergia-soft`. É um parceiro de demonstração: o endereço próprio de cada parceiro chega com o multi-tenant.
