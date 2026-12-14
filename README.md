# web-ib-whitelabel

Internet banking white-label de demonstração. Um visitante monta o banco com a própria marca (logo, cores, imagens e layout do login), navega pelo IB e, no fim, fala com o time pelo formulário de contato.

O repositório é um **monorepo**: um único repositório com vários projetos (`apps/`) e peças compartilhadas entre eles (`packages/`). A migração para essa estrutura está em andamento, em passos pequenos, sem mudar nada na tela.

Desenho completo da arquitetura: [gestao-projeto/arquitetura.md](gestao-projeto/arquitetura.md).

## Estrutura

```
web-ib-whitelabel/
├── apps/                  os projetos (cada um publicado e testado separado)
│   ├── ib/                Internet Banking: login, portal, catálogo e bancada de tema
│   ├── comercial/         Landing e Monte seu banco, com a prévia do portal em iframe
│   ├── cms/               (passo 4) cadastro de cada cliente: logo, nome, cores, imagens
│   ├── core/              (passo 5) core bancário simulado, dono do banco de dados
│   ├── bff/               (passo 5) porta de entrada do IB e do app
│   ├── retaguarda/        (passo 6) sistema dos operadores do banco
│   ├── bff-retaguarda/    (passo 6) porta de entrada dos operadores
│   └── app/               (passo 7) aplicativo de celular
├── packages/              peças compartilhadas pelos projetos
│   ├── contratos/         @ib/contratos: formato dos dados que as telas pedem (Zod)
│   ├── ui/                @ib/ui: marcas, tokens, componentes e catálogo /componentes
│   └── tema/              Paleta, contraste, temas Escuro e Claro
├── e2e/                   testes de navegador (Playwright)
├── scripts/               checagens do repositório (tokens, marca, hooks)
└── gestao-projeto/        visão, roadmap, decisões, changelog, PRD e arquitetura
```

Pastas marcadas com "(passo N)" ainda não existem: são criadas na etapa da migração indicada. O código que vai para elas hoje vive em `apps/ib`.

### O que cada projeto faz

| Projeto               | Para quem          | O que faz                                                                                    | Estado                           |
| --------------------- | ------------------ | -------------------------------------------------------------------------------------------- | -------------------------------- |
| `apps/ib`             | Cliente do banco   | O Internet Banking, o produto que pode ser vendido                                           | No ar (passo 1 concluído)        |
| `apps/comercial`      | Visitante          | Landing e Monte seu banco. Publicado só como página; o cliente nunca recebe o código         | Passo 3a concluído               |
| `apps/cms`            | Time do banco      | Cadastro da marca de cada cliente. A marca deixa de morar no navegador                       | Passo 4                          |
| `apps/core`           | (interno)          | Contas, saldos e lançamentos. Transferência debita uma conta e credita a outra               | Passo 5                          |
| `apps/bff`            | IB e app           | Confere a sessão, busca a marca no CMS e pede operações ao core. Não guarda dados de negócio | Passo 5                          |
| `apps/retaguarda`     | Operador do banco  | Cadastra clientes e contas, ajusta saldos, simula eventos como a compensação de boleto       | Passo 6                          |
| `apps/bff-retaguarda` | Retaguarda         | Confere o crachá de operador e chama a API de administração do core                          | Passo 6                          |
| `apps/app`            | Cliente no celular | Aplicativo React Native com Expo, falando com o mesmo BFF                                    | Passo 7                          |
| `packages/contratos`  | Todos              | O "cardápio" de dados: o que o BFF promete entregar                                          | Pronto (passo 2, primeira parte) |
| `packages/ui`         | Projetos web       | Componentes e catálogo visual                                                                | Passo 2                          |
| `packages/tema`       | Todos              | Regras de marca, paleta e contraste                                                          | Passo 2                          |

### Regras de fronteira

Essas regras mantêm cada projeto separável. A partir do passo 3, uma checagem automática no CI deixa o PR vermelho se alguma for quebrada.

- **Comercial e IB nunca dependem um do outro, em nenhum sentido.** O Comercial encaminha as rotas do IB na mesma origem. A prévia usa um iframe do IB até o passo 3b, quando ganha telas próprias.
- **A marca do cliente sempre vem do CMS** (a partir do passo 4).
- **Só os dois BFFs falam com o core**, e só o core fala com o banco de dados. O BFF dos clientes e o BFF da retaguarda não guardam dados de negócio, só sessão e cache.
- **Pacotes só usam outros pacotes**, nunca um projeto de `apps/`.
- **O app usa tema, contratos e BFF**, não os componentes web.
- **Banco de dados (Supabase) só guarda dados**: nenhuma regra de negócio em funções ou gatilhos; a chave fica só no core.

## Stack

- Front-end: Vite 8, React 19, TypeScript, Tailwind CSS 4 (marca por variáveis CSS, sem cores fixas), React Router.
- Qualidade: Oxlint, Prettier, Vitest, Playwright.
- Monorepo: npm workspaces (Turborepo só se os testes ficarem lentos).
- Planejado: core e BFFs em Node com TypeScript, banco Supabase (PostgreSQL), app em React Native com Expo.

## Como rodar

Tudo roda a partir da raiz do repositório:

```bash
npm ci            # instala todos os workspaces
npm run dev       # Comercial e IB em http://localhost:5173
npm run build     # build do Comercial e do IB
npm run check     # formatação, lint, marca, tipos e testes unitários
npm run test:e2e  # testes de navegador
```

O Comercial é a porta de entrada para os dois apps. Para trocar a porta externa, use
`npm run dev -- --port 5174`. O IB usa a porta externa mais sete por padrão. A variável
`IB_PORT` permite trocar a porta interna. Após o build, `npm run preview` usa o mesmo
encaminhamento e abre em http://localhost:4173 por padrão.

Para rodar um comando num projeto específico: `npm run <script> -w apps/ib`.

## Figma

A fonte do desenho é o arquivo "BG - IB Home" (página Internet Banking v5). A cópia local baixada pela API fica em `.figma-cache/`, que não vai para o Git. Nenhum arquivo versionado cita a marca original do Figma.

## Branches

- `main`: versão de demonstração, sempre pronta.
- `develop`: integração. Todo trabalho entra aqui por PR, com CI verde e revisão de código e segurança.
- `feature/<epico>-<feature>` e `fix/<assunto>`: uma branch por tarefa, saindo da `develop`.

Instruções para quem desenvolve: [AGENTS.md](AGENTS.md).
