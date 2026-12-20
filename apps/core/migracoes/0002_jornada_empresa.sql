-- 0002_jornada_empresa · cartão P135-CORE-JORNADA-PARCEIRO-EMPRESA
--
-- Habilitação do parceiro e empresa titular com a validação registrada pela retaguarda. Só inclusão de
-- tabelas novas: nada da 0001 muda. Não cria conta, número de conta nem lançamento (a decisão do número
-- da conta é do Tide, fluxo A ou B). Dados de teste são fictícios; nada é apagado (P4): `core_app` não
-- recebe DELETE. A migração só vale no Supabase depois do ok do Tide (regra de 19/12).

-- Um parceiro habilitado tem uma linha aqui, com quem habilitou (o ator da retaguarda) e por quê.
CREATE TABLE core.parceiro_habilitacao (
  parceiro_id    text        PRIMARY KEY REFERENCES core.parceiro (id),
  habilitado_por text        NOT NULL,
  habilitado_em  timestamptz NOT NULL DEFAULT now(),
  motivo         text        NOT NULL
);

-- Empresa titular. `validacao` nasce `pendente`; quem validou e quando ficam na própria linha, e cada
-- mudança também vai para a trilha. Um CNPJ aparece uma vez por parceiro (repetir não duplica).
CREATE TABLE core.empresa (
  id                  text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id         text        NOT NULL REFERENCES core.parceiro (id),
  cnpj                text        NOT NULL CHECK (cnpj ~ '^[0-9]{14}$'),
  razao_social        text        NOT NULL,
  responsavel         text,
  endereco            text,
  validacao           text        NOT NULL DEFAULT 'pendente' CHECK (validacao IN ('pendente', 'validada', 'recusada')),
  validado_por        text,
  validado_em         timestamptz,
  validacao_motivo    text,
  abertura_aceita_por text,
  abertura_aceita_em  timestamptz,
  criado_por          text        NOT NULL,
  criado_em           timestamptz NOT NULL DEFAULT now(),
  ordem               bigint      GENERATED ALWAYS AS IDENTITY,
  UNIQUE (parceiro_id, cnpj),
  CHECK ((validacao = 'pendente') = (validado_por IS NULL)),
  CHECK ((abertura_aceita_por IS NULL) = (abertura_aceita_em IS NULL))
);
CREATE INDEX empresa_parceiro ON core.empresa (parceiro_id, ordem);

GRANT SELECT, INSERT ON core.parceiro_habilitacao TO core_app;
GRANT SELECT, INSERT ON core.empresa TO core_app;
GRANT UPDATE (responsavel, endereco, validacao, validado_por, validado_em, validacao_motivo,
  abertura_aceita_por, abertura_aceita_em) ON core.empresa TO core_app;

ALTER TABLE core.parceiro_habilitacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.empresa              ENABLE ROW LEVEL SECURITY;
CREATE POLICY core_app_tudo ON core.parceiro_habilitacao FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.empresa              FOR ALL TO core_app USING (true) WITH CHECK (true);
