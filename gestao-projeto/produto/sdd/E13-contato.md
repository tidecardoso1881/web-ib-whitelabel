# SDD · E13 Contato

Épico: [E13](../epicos/E13-contato.md) · Status: pronta para construir (envio depende de D2)

## Decisões técnicas do épico

- **Envio:** interface `LeadSender` em `src/features/contato/leadSender.ts` com `send(lead): Promise<void>`. Implementação inicial `demoSender` (guarda em `sessionStorage` e simula atraso). A implementação real (D2: serviço de formulários por HTTPS) entra depois **sem mudar a tela**. O endereço do serviço vem de variável de ambiente do build (`VITE_LEAD_ENDPOINT`), nunca fixo no código.
- **Validação:** `zod` (já no projeto) em `leadSchema.ts`.

```ts
interface Lead {
  nome: string
  empresa: string
  cargo?: string
  email: string
  telefone?: string
  mensagem?: string
  linkMarca?: string
  consentimento: true
}
```

## H13.1 · Botão "Quero o meu banco"

- **Arquivos:** `ContactButton.tsx` fixo no canto inferior (fora do fluxo, `z` abaixo de modais), presente no `PortalLayout` e no editor; abre `Sheet` com o formulário.
- **Testes:** `contato.test.tsx` · `H13.1-a botão no portal e no editor`, `H13.1-b abre o painel sem trocar de rota`.

## H13.2 · Formulário

- **Arquivos:** `ContactForm.tsx` com `TextField`, `Checkbox` de consentimento e resumo "O link do seu banco vai junto" (gerado por `encodeBrand`).
- **Comportamento:** obrigatórios: nome, empresa, e-mail, consentimento; erro no campo e foco no primeiro inválido; telefone com máscara.
- **Segurança:** campos com limite de tamanho; nada de HTML do usuário renderizado; campo-isca escondido (honeypot) contra robôs.
- **Testes:** `H13.2-a campos e obrigatórios`, `H13.2-b erro e foco`, `H13.2-c link da marca anexado`, `H13.2-d sem consentimento não envia`.

## H13.3 · Confirmação

- **Comportamento:** sucesso → mensagem "Recebemos seu pedido" e próximo passo; falha → `Alert` de erro, dados mantidos, "Tentar de novo"; marca `ib:lead-enviado` para mostrar o estado "já enviado".
- **Testes:** `H13.3-a sucesso`, `H13.3-b falha mantém os dados`, `H13.3-c já enviado`.

## Construído (P14)

- **Arquivos** (`src/features/contato/`): `ContatoLauncher.tsx` (botão + `Sheet`, refaz o link da marca a cada abertura com `createShareLink()` do `useBrand`, que usa `encodeBrand`), `ContactButton.tsx` (fixo, `z-30`, acima do rodapé), `ContactForm.tsx`, `ContatoConfirmacao.tsx`, `leadSchema.ts` (zod, limites, máscara de telefone), `leadSender.ts`.
- **Envio:** `demoSender` espera de 600 a 900 ms, grava o pedido em `sessionStorage` na chave `ib:lead-enviado` e não envia nada para fora. O e-mail `falha@teste.com` simula a falha (H13.3-b). O serviço real (D2, `VITE_LEAD_ENDPOINT`) ainda não existe: basta outra implementação de `LeadSender`.
- **Validação:** `leadSchema.parse` valida de novo antes de enviar, e o `Lead` enviado sai tipado do schema.
- **Honeypot:** campo `site` fora da tela, fora do teclado e escondido do leitor de tela; preenchido, o formulário finge sucesso e não envia.
- **Já enviado:** ao reabrir o botão com `ib:lead-enviado` na sessão, o painel diz "Seu pedido já foi enviado" e oferece "Enviar outra mensagem".
- **Testes:** `contato.test.tsx` e `e2e/contato/h13-*.spec.ts`, um por critério.
- **Encaixe:** montar `<ContatoLauncher />` no `PortalLayout` e no editor é do P00.

## Riscos

- LGPD: o texto de consentimento e a política de privacidade precisam de revisão do Tide antes de publicar.
