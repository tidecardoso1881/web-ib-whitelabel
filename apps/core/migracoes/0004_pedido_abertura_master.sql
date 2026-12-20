-- 0004_pedido_abertura_master · cartão P136-CORE-JORNADA-CONTA-MASTER
--
-- Fluxo B (decisão do Tide, 20/12): ao salvar nasce só o pedido de abertura, com ID durável; a conta
-- nasce no Core depois da aprovação, em abertura (`core.conta.situacao = 'em_abertura'`), e só movimenta
-- depois da liberação. Só inclusão de tabelas novas: nada da 0001, 0002 ou 0003 muda, e `core.conta` já
-- tem a coluna `situacao`. Dados de teste são fictícios; nada é apagado (P4): `core_app` não recebe DELETE.
-- A migração só vale no Supabase depois do ok do Tide (regra de 19/12).

-- Um pedido por empresa: é o que garante UMA conta PJ por empresa e a chave de repetição da jornada.
CREATE TABLE core.pedido_abertura (
  id            text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id   text        NOT NULL REFERENCES core.parceiro (id),
  empresa_id    text        NOT NULL UNIQUE REFERENCES core.empresa (id),
  situacao      text        NOT NULL DEFAULT 'solicitado' CHECK (situacao IN ('solicitado', 'aprovado', 'liberado')),
  solicitado_por text       NOT NULL,
  solicitado_em timestamptz NOT NULL,
  aprovado_por  text,
  aprovado_em   timestamptz,
  conta_id      text        UNIQUE,
  liberado_por  text,
  liberado_em   timestamptz,
  ordem         bigint      GENERATED ALWAYS AS IDENTITY,
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id),
  CHECK ((aprovado_por IS NULL) = (aprovado_em IS NULL)),
  CHECK ((liberado_por IS NULL) = (liberado_em IS NULL)),
  -- Só o pedido ainda não aprovado fica sem conta; aprovado ou liberado sempre aponta a conta.
  CHECK ((situacao = 'solicitado') = (conta_id IS NULL))
);
CREATE INDEX pedido_abertura_parceiro ON core.pedido_abertura (parceiro_id, ordem);

-- Vínculo do Master à conta. Os poderes são os do perfil Master (definidos pelo Core, nunca pelo chamador).
CREATE TABLE core.vinculo_master (
  id             text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id    text        NOT NULL REFERENCES core.parceiro (id),
  conta_id       text        NOT NULL,
  pessoa         text        NOT NULL,
  nome           text        NOT NULL,
  perfil         text        NOT NULL CHECK (perfil = 'master'),
  poderes        text[]      NOT NULL CHECK (cardinality(poderes) > 0),
  vinculado_por  text        NOT NULL,
  vinculado_em   timestamptz NOT NULL,
  ordem          bigint      GENERATED ALWAYS AS IDENTITY,
  UNIQUE (conta_id, pessoa),
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id)
);
CREATE INDEX vinculo_master_parceiro ON core.vinculo_master (parceiro_id, ordem);

GRANT SELECT, INSERT ON core.pedido_abertura TO core_app;
GRANT UPDATE (situacao, aprovado_por, aprovado_em, conta_id, liberado_por, liberado_em)
  ON core.pedido_abertura TO core_app;
GRANT SELECT, INSERT ON core.vinculo_master TO core_app;

ALTER TABLE core.pedido_abertura ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.vinculo_master  ENABLE ROW LEVEL SECURITY;
CREATE POLICY core_app_tudo ON core.pedido_abertura FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.vinculo_master  FOR ALL TO core_app USING (true) WITH CHECK (true);

-- Convenção da 0003: toda tabela nova do `core` dá leitura ao papel do QA.
GRANT SELECT ON core.pedido_abertura TO hml_qa_leitura;
GRANT SELECT ON core.vinculo_master  TO hml_qa_leitura;
CREATE POLICY qa_leitura ON core.pedido_abertura FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.vinculo_master  FOR SELECT TO hml_qa_leitura USING (true);
