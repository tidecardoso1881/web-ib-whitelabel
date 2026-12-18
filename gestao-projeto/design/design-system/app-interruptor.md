# Interruptor

**App · Design System · Especificado pelo Design em 18/12/2026 · Implementa: front-mobile, em cartão próprio**

**Origem:** `3 Transferencia Pix por chave.png` ("Salvar como favorecido"). **Hoje:** o app usa o `Switch` nativo sem cores do tema, então a cor do estado ligado vem do sistema, não da marca.

## Para que serve

Ligar ou desligar uma opção com efeito imediato na tela. No Pix: "Salvar como favorecido". Fica fora da primeira entrega de F6.A3 enquanto a pergunta Q5 (o que "favorecido" guarda numa chave Pix) estiver sem resposta.

## Anatomia e medidas

- Linha de largura total, altura mínima 56 dp, rótulo à esquerda e interruptor à direita. **A linha inteira é o botão** (área de toque de 56 dp, mais que os 44 dp mínimos).
- Rótulo `texto` 16 dp, até 2 linhas.
- Trilho 52 × 32 dp, raio de pílula. Polegar de 16 dp (desligado) e 24 dp (ligado), com 8 dp de folga.
- Animação de 150 ms no deslocamento do polegar; sem animação quando o sistema pede movimento reduzido.

## Estados

| Estado         | Trilho                                           | Polegar                                |
| -------------- | ------------------------------------------------ | -------------------------------------- |
| Desligado      | Sem preenchimento, borda de 2 dp em `detalhe`    | 16 dp em `detalhe`, à esquerda         |
| Ligado         | Preenchido com `brand-primary`                   | 24 dp em `bg-app`, à direita           |
| Foco           | Anel de 2 dp em `line-focus` a 2 dp do trilho    | igual ao estado                        |
| Pressionado    | Opacidade 75%                                    | igual ao estado                        |
| Desabilitado   | Opacidade 38%, sem resposta ao toque             | igual ao estado                        |
| Carregando     | Não se aplica                                    | —                                      |

O estado ligado usa `brand-primary`, não `brand-fill`: o tema garante 4,5:1 de `brand-primary` contra o fundo nos dois temas, então o trilho ligado se vê mesmo com a marca neutra no tema escuro. O polegar `bg-app` tem o mesmo contraste contra o trilho.

## Tokens

`detalhe`, `brand-primary`, `bg-app`, `line-focus`, `texto`.

## Acessibilidade

- `accessibilityRole="switch"`, `accessibilityState={{ checked, disabled }}`, `accessibilityLabel` igual ao rótulo ("Salvar como favorecido"). O leitor anuncia "ligado" ou "desligado".
- Forma e posição mostram o estado; a cor sozinha não.
- Contraste de componente: 3:1 do trilho desligado e do ligado contra o fundo.

## Exemplo de uso

```tsx
<Interruptor rotulo="Salvar como favorecido" ligado={salvar} aoMudar={setSalvar} />
```
