# Migrações do core

Toda mudança no banco do core é um arquivo `NNNN_nome.sql` nesta pasta, versionado no repositório, com as tabelas, os índices, o RLS e os privilégios descritos. Nada é aplicado no Supabase sem o ok do Tide.

## Regras

- Um arquivo aplicado nunca é editado: o executor recusa (compara o SHA-256 gravado em `core.migracao_aplicada`). Mudança nova é arquivo novo.
- Sem função, gatilho ou procedimento com regra de negócio (SDD-00, P1). Só restrições de integridade.
- Nenhuma senha, URL ou chave aqui. Os papéis `core_app` e `core_migracao` nascem sem login; quem administra o banco liga o login e define a senha fora do repositório.

## Como aplicar

O executor roda como o papel dono das tabelas (`core_migracao`), nunca como `core_app`:

```
CORE_MIGRACAO_DATABASE_URL=<url do papel dono> node apps/core/src/migracoes.ts
```

Rodar de novo não faz nada: o que já está em `core.migracao_aplicada` é pulado.

## Variáveis de ambiente do core

| Variável                     | Para quê                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------- |
| `CORE_ARMAZENAMENTO`         | `arquivo` (padrão, se ausente) ou `postgres`                                                       |
| `CORE_DATABASE_URL`          | conexão do papel `core_app`; só com `CORE_ARMAZENAMENTO=postgres`; segredo                         |
| `CORE_DB_POOL`               | conexões do pool (1 a 100, padrão 10)                                                              |
| `CORE_MIGRACAO_DATABASE_URL` | papel dono: aplica migrações e, só com `CORE_AMBIENTE=demo`, restaura a semente; segredo           |
| `CORE_TESTE_DATABASE_URL`    | banco descartável dos testes [PG]; nunca o Supabase. Sem ela os testes [PG] pulam (no CI reprovam) |

`core_app` não apaga nada (P4); por isso a restauração da semente usa a conexão do dono.
