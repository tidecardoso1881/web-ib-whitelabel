-- 0001_fundacao · SDD-00 (seções 3.1 a 3.4) · cartão P69-CORE-F2-POSTGRES
--
-- Esquema `core`: tabelas, índices, papéis e privilégios da fundação do core bancário.
-- O banco só guarda (P1): só restrições de integridade (NOT NULL, UNIQUE, FK, CHECK simples).
-- Nada é apagado (P4): `core_app` nunca recebe DELETE; tabelas de registro só SELECT e INSERT.
--
-- Quem roda: o papel dono das tabelas (`core_migracao`, P3), pelo executor de `src/migracoes.ts`.
-- Esta migração NÃO define senha nem LOGIN: os papéis nascem sem login. Quem administra o banco
-- liga o login e define a senha fora do repositório (nenhum segredo aqui).
-- A migração é versionada e só vale depois do ok do Tide para o Supabase (regra de 19/12).

-- Papéis (P3). Sem BYPASSRLS; `core_app` não é dono de nada.
DO $papeis$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'core_app') THEN
    CREATE ROLE core_app NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'core_migracao') THEN
    CREATE ROLE core_migracao NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
END
$papeis$;

-- Esquema próprio, fora da API automática do Supabase (P2).
CREATE SCHEMA IF NOT EXISTS core;
REVOKE ALL ON SCHEMA core FROM PUBLIC;
GRANT USAGE ON SCHEMA core TO core_app;

-- `anon` e `authenticated` (Supabase) não recebem nada no esquema; só existem no Supabase.
DO $supabase$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON SCHEMA core FROM anon;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON SCHEMA core FROM authenticated;
  END IF;
END
$supabase$;

-- 3.2 · parceiro (mínimo; o SDD-01 completa)
CREATE TABLE core.parceiro (
  id        text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  nome      text        NOT NULL,
  situacao  text        NOT NULL CHECK (situacao IN ('ativo', 'suspenso')),
  criado_em timestamptz NOT NULL DEFAULT now()
);

-- 3.2 · parceiro_configuracao (só inclusão; a vigente é a de maior versão)
CREATE TABLE core.parceiro_configuracao (
  parceiro_id text        NOT NULL REFERENCES core.parceiro (id),
  versao      integer     NOT NULL CHECK (versao > 0),
  dados       jsonb       NOT NULL,
  criado_em   timestamptz NOT NULL DEFAULT now(),
  criado_por  text        NOT NULL,
  motivo      text        NOT NULL,
  PRIMARY KEY (parceiro_id, versao)
);

-- 3.2 · conta (mínimo; o SDD-03 completa). `interna` = contrapartida das partidas dobradas (3.3).
CREATE TABLE core.conta (
  id             text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id    text        NOT NULL REFERENCES core.parceiro (id),
  natureza       text        NOT NULL CHECK (natureza IN ('cliente', 'interna')),
  agencia        text        NOT NULL,
  numero         text        NOT NULL,
  titular        text        NOT NULL,
  situacao       text        NOT NULL,
  saldo_centavos bigint      NOT NULL DEFAULT 0 CHECK (natureza = 'interna' OR saldo_centavos >= 0),
  versao         bigint      NOT NULL DEFAULT 0,
  criado_em      timestamptz NOT NULL DEFAULT now(),
  -- Ordem de criação: a lista de contas sai na ordem em que foram abertas.
  ordem          bigint      GENERATED ALWAYS AS IDENTITY,
  UNIQUE (parceiro_id, agencia, numero),
  UNIQUE (id, parceiro_id)
);

-- 3.2 · operacao: um fato de negócio; agrupa os lançamentos.
CREATE TABLE core.operacao (
  id            text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id   text        NOT NULL REFERENCES core.parceiro (id),
  tipo          text        NOT NULL CHECK (tipo IN
                  ('transferencia', 'ajuste', 'compensacao_boleto', 'estorno', 'abertura', 'migracao')),
  modulo        text        NOT NULL,
  estorno_de    text        REFERENCES core.operacao (id),
  pedido        jsonb       NOT NULL,
  ator_tipo     text        NOT NULL CHECK (ator_tipo IN ('vinculo', 'operador', 'sistema')),
  ator_id       text        NOT NULL,
  canal         text        CHECK (canal IN ('web', 'app')),
  requisicao_id text        NOT NULL,
  data_contabil date        NOT NULL,
  efetivada_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX operacao_parceiro_efetivada ON core.operacao (parceiro_id, efetivada_em DESC);
CREATE UNIQUE INDEX operacao_estorno_de ON core.operacao (estorno_de) WHERE estorno_de IS NOT NULL;

-- 3.2 · lancamento: positivo = crédito, negativo = débito. A soma de cada operação é zero (3.3).
-- `origem_modulo` e `origem_id` guardam o `origem` do contrato do lançamento (nulos quando não há).
CREATE TABLE core.lancamento (
  id                  text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id         text        NOT NULL,
  operacao_id         text        NOT NULL REFERENCES core.operacao (id),
  conta_id            text        NOT NULL,
  valor_centavos      bigint      NOT NULL CHECK (valor_centavos <> 0),
  saldo_apos_centavos bigint      NOT NULL,
  versao_conta        bigint      NOT NULL,
  canal               text        NOT NULL,
  tipo                text        NOT NULL,
  contraparte         text        NOT NULL,
  descricao           text        NOT NULL,
  origem_modulo       text,
  origem_id           text,
  data_contabil       date        NOT NULL,
  efetivado_em        timestamptz NOT NULL DEFAULT now(),
  -- Ordem de gravação: desempata os lançamentos de uma mesma operação (o estorno os refaz nessa ordem).
  ordem               bigint      GENERATED ALWAYS AS IDENTITY,
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id),
  -- Rede de segurança da trava (6.1): dois lançamentos sem trava na mesma versão não passam.
  UNIQUE (conta_id, versao_conta),
  CHECK ((origem_modulo IS NULL) = (origem_id IS NULL))
);
CREATE INDEX lancamento_extrato ON core.lancamento (conta_id, data_contabil DESC, versao_conta DESC);
CREATE INDEX lancamento_operacao ON core.lancamento (operacao_id);

-- 3.2 · idempotencia (6.2): só inclusão.
CREATE TABLE core.idempotencia (
  parceiro_id   text        NOT NULL,
  escopo        text        NOT NULL,
  chave         text        NOT NULL CHECK (char_length(chave) BETWEEN 1 AND 150),
  resumo_pedido text        NOT NULL,
  status_http   smallint    NOT NULL,
  resposta      jsonb       NOT NULL,
  operacao_id   text        REFERENCES core.operacao (id),
  ator_id       text        NOT NULL,
  criado_em     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (parceiro_id, escopo, chave)
);

-- 3.2 · trilha (9): só inclusão. `parceiro_id` sem FK: a recusa de um parceiro inexistente também é registrada.
-- As colunas dos outros SDDs (acesso_id, categoria_motivo, dispositivo, solicitacao_id) entram nas migrações deles.
CREATE TABLE core.trilha (
  seq           bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id            text        NOT NULL UNIQUE,
  parceiro_id   text,
  conta_id      text,
  ator_tipo     text        NOT NULL CHECK (ator_tipo IN ('vinculo', 'pessoa', 'operador', 'publico', 'sistema')),
  ator_id       text        NOT NULL,
  acao          text        NOT NULL,
  alvo_tipo     text        NOT NULL,
  alvo_id       text        NOT NULL,
  antes         jsonb,
  depois        jsonb,
  motivo        text,
  canal         text,
  ip            text,
  requisicao_id text        NOT NULL,
  quando        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX trilha_parceiro_quando ON core.trilha (parceiro_id, quando DESC);
CREATE INDEX trilha_conta_quando ON core.trilha (conta_id, quando DESC);
CREATE INDEX trilha_ator_quando ON core.trilha (ator_id, quando DESC);

-- 3.2 · trilha_selo: já com `anterior_ate_seq` e `linhas` do SDD-10 (3.3); a selagem começa na etapa L1.
CREATE TABLE core.trilha_selo (
  ate_seq          bigint      PRIMARY KEY,
  anterior_ate_seq bigint      NOT NULL UNIQUE,
  linhas           integer     NOT NULL CHECK (linhas > 0),
  hash             text        NOT NULL,
  selado_em        timestamptz NOT NULL DEFAULT now(),
  CHECK (ate_seq > anterior_ate_seq)
);

-- 3.2 · migracao_aplicada: o executor (src/migracoes.ts) grava uma linha por migração.
CREATE TABLE core.migracao_aplicada (
  nome        text        PRIMARY KEY,
  resumo      text        NOT NULL,
  aplicada_em timestamptz NOT NULL DEFAULT now()
);

-- Boleto emitido pelo cliente, como o core simulado o conhece hoje (listar e compensar). Provisório:
-- o SDD-07 (migração 0007, etapa CB3) cria `core.boleto` e importa estes registros.
CREATE TABLE core.boleto_simulado (
  id             text   PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id    text   NOT NULL,
  conta_id       text   NOT NULL,
  nosso_numero   text   NOT NULL,
  pagador        text   NOT NULL,
  valor_centavos bigint NOT NULL CHECK (valor_centavos > 0),
  vencimento     date   NOT NULL,
  status         text   NOT NULL CHECK (status IN ('aberto', 'compensado', 'cancelado')),
  ordem          bigint GENERATED ALWAYS AS IDENTITY,
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id)
);
CREATE INDEX boleto_simulado_parceiro ON core.boleto_simulado (parceiro_id, status);

-- 3.4 · privilégios de `core_app`. Tudo o que não está aqui é negado. Ninguém recebe DELETE.
GRANT SELECT, INSERT ON
  core.operacao, core.lancamento, core.idempotencia, core.trilha, core.trilha_selo,
  core.parceiro_configuracao, core.boleto_simulado
  TO core_app;
GRANT SELECT, INSERT ON core.conta TO core_app;
GRANT UPDATE (saldo_centavos, versao, situacao) ON core.conta TO core_app;
GRANT SELECT, INSERT ON core.parceiro TO core_app;
GRANT UPDATE (situacao, nome) ON core.parceiro TO core_app;
GRANT SELECT ON core.migracao_aplicada TO core_app;
GRANT UPDATE (status) ON core.boleto_simulado TO core_app;

-- RLS (P3a): ligado em toda tabela. A política `core_app_tudo` só libera o papel do core; o
-- isolamento por parceiro fica no repositório escopado (P5) até o SDD-01 trocá-la (D-02).
-- O dono das tabelas não sofre a política (sem FORCE), como o executor de migrações precisa.
ALTER TABLE core.parceiro               ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.parceiro_configuracao  ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.conta                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.operacao               ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.lancamento             ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.idempotencia           ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.trilha                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.trilha_selo            ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.migracao_aplicada      ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.boleto_simulado        ENABLE ROW LEVEL SECURITY;

CREATE POLICY core_app_tudo ON core.parceiro               FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.parceiro_configuracao  FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.conta                  FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.operacao               FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.lancamento             FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.idempotencia           FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.trilha                 FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.trilha_selo            FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.migracao_aplicada      FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.boleto_simulado        FOR ALL TO core_app USING (true) WITH CHECK (true);
