# Segmentado

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `4 Pix QR code e copia e cola.png` ("Pagar quando": Escolher data e No vencimento). Também serve ao "Agendados e Cancelados" de F6.A9. **Hoje:** o app monta o par com dois `BotaoPrimario` e `BotaoSecundario` trocados, sem estado de seleção para o leitor de tela.

## Para que serve

Escolher **uma** entre duas ou três opções curtas que ficam sempre visíveis. Diferente do `ChipsPeriodo`, que filtra um período, o segmentado muda o que a tela pede (aqui, escolher a data ou pagar no vencimento).

## Anatomia e medidas

- Linha de largura total, 2 ou 3 opções de mesma largura, 12 dp entre elas.
- Altura mínima **44 dp** (o protótipo tem 32 dp; aumentada para a área de toque mínima).
- Raio 8 dp. Texto `forte` 16 dp, uma linha; texto longo quebra em duas e a altura cresce.
- Um rótulo em cima ("Pagar quando") em `forte`, ligado ao grupo.

## Estados de cada opção

| Estado             | Desenho                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| Selecionada        | Fundo `brand-fill`, texto `content-on-brand`. No tema escuro, borda de 1 dp em `brand-primary`.   |
| Não selecionada    | Fundo `bg-surface` (claro) ou `bg-app-end` (escuro), texto `content-primary`.                     |
| Pressionada        | Opacidade 75%.                                                                                    |
| Foco               | Anel de 2 dp em `line-focus`.                                                                     |
| Desabilitada       | Opacidade 38%. Ex.: "Escolher data" desabilitada enquanto a data futura não for liberada (F6.A9). |
| Carregando e vazio | Não se aplicam.                                                                                   |

O grupo sempre tem uma opção selecionada. Selecionada e não selecionada se diferenciam pelo fundo **e** pelo peso do texto (600 contra 400).

## Tokens

`brand-fill`, `content-on-brand`, `brand-primary`, `bg-surface`, `bg-app-end`, `content-primary`, `line-focus`, `raio`, `alvo`.

## Acessibilidade

- Grupo: `accessibilityRole="radiogroup"` com o rótulo "Pagar quando".
- Cada opção: `accessibilityRole="radio"`, `accessibilityState={{ checked, disabled }}`.
- Mudar a seleção muda o que a tela mostra logo abaixo (o campo de data aparece ou some): o leitor anuncia "campo de data" quando ele surge.
- Contraste do texto: 4,5:1 nas duas aparências, nos dois temas.

## Exemplo de uso

```tsx
<Segmentado
  rotulo="Pagar quando"
  opcoes={[
    { valor: 'data', titulo: 'Escolher data' },
    { valor: 'vencimento', titulo: 'No vencimento' },
  ]}
  valor={quando}
  aoMudar={setQuando}
/>
```
