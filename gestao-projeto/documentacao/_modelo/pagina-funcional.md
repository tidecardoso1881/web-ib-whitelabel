# {Área} · {Produto} (funcional)

- **Produto:** {Comercial | Internet Banking | Retaguarda | Core banking | Plataforma | Visão geral}
- **Área:** {nome da área}
- **Tipo:** funcional
- **Fontes:** {links para os épicos, histórias, decisões e contratos usados}
- **Estado:** {rascunho | em revisão | publicada}
- **Atualizada em:** {dd/mm/aaaa}

## 1. Visão geral

{Em poucas frases: para que a área serve, para quem e o que o usuário consegue fazer. Diga também o que ainda não existe.}

## 2. Perfis de usuário

{Quem usa a área e o que cada perfil faz. Cite a fonte dos perfis.}

- **{Perfil}:** {o que faz aqui}. _Origem: {fonte}._

## 3. Jornadas

{Uma subseção por jornada: objetivo, passos numerados e o resultado. Use um diagrama Mermaid (`flowchart`) quando ajudar.}

### 3.1 {Nome da jornada}

1. {Passo.}
2. {Passo.}

**Resultado:** {o que o usuário vê ao final.}

## 4. Regras de negócio

{Uma lista numerada continuamente: RN-01, RN-02, ... Agrupe por tema. Cada regra termina com a origem.}

- **RN-01** {Regra, em uma ou duas frases.} _Origem: {história ou decisão}._

## 5. Telas

{Uma linha por tela, com o endereço e a origem.}

- **{Tela}**, `{rota}`. _Origem: {fonte}._

## 6. Permissões

{Quem pode fazer o quê. Se a regra ainda não foi definida, escreva "Pendente" com o épico que vai defini-la.}

| Ação   | Permissão   |
| ------ | ----------- |
| {ação} | {permissão} |

## 7. Modelo de dados (visão de negócio)

{Os conceitos do negócio, o que cada um guarda e como se relacionam, sem nomes de tabela.}

- **{Conceito}:** {o que é}. Guarda {dados}. Relaciona-se com {outro conceito}.

## 8. Diferenças entre canais

{Web × app. O que muda em cada canal. O que não está definido vai para "Pendências".}

- **{Tema}.** Web: {web}. App: {app}.

## 9. Pendências

{Regra que falta, fontes que se contradizem, fonte desatualizada. Uma linha cada, dizendo quem decide.}

- {Pendência.} _Quem decide: {PO | arquiteto | Tide}._

## 10. Glossário

- **{Termo}:** {definição}.

## 11. Referências

- {Link para a fonte.}
