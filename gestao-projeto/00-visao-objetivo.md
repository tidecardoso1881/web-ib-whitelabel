# Visão e objetivo

## O que é

Um **portal de internet banking white-label** (pessoa jurídica) construído em React, usado como **vitrine comercial**.

## Objetivo final

Qualquer pessoa entra na vitrine e **cria o próprio internet banking**:

1. **Personaliza a marca** no navegador, na hora: logo, cores, fundo, imagem e layout do login, fonte e textos.
2. **Experimenta o portal** com a marca dela: login, home, extrato, PIX, pagamentos, cobrança e outras telas, com dados fictícios.
3. **Compartilha** o resultado por link.
4. No final, preenche um **formulário de contato** para contratar o time especialista do Tide, que desenvolve o produto de verdade.

## Público

- Bancos, fintechs, cooperativas e empresas que querem oferecer conta digital PJ com marca própria.
- Time comercial do Tide, em demonstrações para clientes.

## Princípios

- **Fonte da verdade visual:** o Figma "BG - IB Home", página v5.
- **Sem marca real de terceiros:** nenhuma referência à marca original do Figma. A marca padrão de demonstração é a **Sinergia Soft**.
- **White-label de verdade:** nenhuma cor fixa no código. Tudo vem dos tokens da marca.
- **Sem servidor, por enquanto:** dados fictícios e tudo rodando no navegador. O formulário de contato e o compartilhamento de imagens vão precisar de um serviço simples mais adiante.

## Funil da vitrine (proposta)

```
Landing da vitrine → Monte seu banco (editor de marca) → Login com a marca → Portal com a marca → Compartilhar → Formulário de contato
```

A landing institucional do Figma é só referência: cada cliente terá a sua própria landing, que aponta para o login do internet banking.
