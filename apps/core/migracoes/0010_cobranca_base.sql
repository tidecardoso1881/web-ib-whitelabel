-- 0010_cobranca_base · cartão P210-BACKEND-COB-BASE · SDD-07 (3.1 a 3.9, 3.14 e 3.16)
--
-- Base da cobrança no Core: cedente, nosso número, pagador (com versões), grupo de pagadores, série,
-- boleto, versões de registro, histórico, fila de saída para a registradora e feriados nacionais.
-- Só inclusão de tabelas novas: nada da 0001 a 0004 muda, e `core.boleto_simulado` continua como está
-- (as rotas antigas de boleto seguem nela até o COB-F5). A migração só vale no Supabase depois do ok
-- do Tide (regra de 19/12). Dados de teste são fictícios; nada é apagado (P4): `core_app` não recebe DELETE.
--
-- As colunas `boleto.link_id`, `boleto.baixa_efetiva_id` e `boleto_registro.instrucao_id` já existem, mas
-- sem chave estrangeira: as tabelas que elas apontam (`link_pagamento`, `baixa_boleto`, `instrucao_boleto`)
-- nascem nas migrações das frentes H, F e G, que acrescentam a chave estrangeira no próprio arquivo.
--
-- Percentuais (juros, multa, desconto) são `integer` em pontos-base (1 pb = 0,01%).

-- 3.1 · cedente: o beneficiário que aparece no boleto. Uma conta pode ter vários.
CREATE TABLE core.cedente (
  id                  text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id         text        NOT NULL REFERENCES core.parceiro (id),
  conta_id            text        NOT NULL,
  nome                text        NOT NULL,
  documento           text        NOT NULL CHECK (documento ~ '^(\d{11}|\d{14})$'),
  codigo_cedente      text        NOT NULL CHECK (codigo_cedente ~ '^\d{1,8}$'),
  ultimo_nosso_numero bigint      NOT NULL DEFAULT 0 CHECK (ultimo_nosso_numero BETWEEN 0 AND 9999999999),
  situacao            text        NOT NULL CHECK (situacao IN ('ativo', 'inativo')),
  criado_por          text        NOT NULL,
  criado_em           timestamptz NOT NULL DEFAULT now(),
  ordem               bigint      GENERATED ALWAYS AS IDENTITY,
  UNIQUE (parceiro_id, codigo_cedente),
  UNIQUE (id, parceiro_id),
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id)
);
CREATE INDEX cedente_conta ON core.cedente (conta_id);

-- 3.4 · grupo de pagadores (só inclusão). Nome repetido na conta: 409 grupo_existente.
CREATE TABLE core.grupo_pagadores (
  conta_id    text        NOT NULL,
  nome        text        NOT NULL CHECK (char_length(nome) BETWEEN 1 AND 60),
  parceiro_id text        NOT NULL REFERENCES core.parceiro (id),
  criado_por  text        NOT NULL,
  criado_em   timestamptz NOT NULL DEFAULT now(),
  ordem       bigint      GENERATED ALWAYS AS IDENTITY,
  PRIMARY KEY (conta_id, nome),
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id)
);

-- 3.3 · pagador: o cabeçalho não muda; os dados ficam em versões (correção por novo registro, P4).
CREATE TABLE core.pagador (
  id          text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id text        NOT NULL REFERENCES core.parceiro (id),
  conta_id    text        NOT NULL,
  criado_em   timestamptz NOT NULL DEFAULT now(),
  ordem       bigint      GENERATED ALWAYS AS IDENTITY,
  UNIQUE (id, parceiro_id),
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id)
);

-- Versão vigente = maior versão. O documento NÃO é único na conta (filiais com e-mails diferentes, D7-09).
CREATE TABLE core.pagador_versao (
  pagador_id  text        NOT NULL REFERENCES core.pagador (id),
  versao      integer     NOT NULL CHECK (versao > 0),
  parceiro_id text        NOT NULL REFERENCES core.parceiro (id),
  conta_id    text        NOT NULL,
  nome        text        NOT NULL CHECK (char_length(nome) BETWEEN 3 AND 100),
  documento   text        NOT NULL CHECK (documento ~ '^(\d{11}|\d{14})$'),
  email       text        NOT NULL,
  telefone    text,
  cep         text        NOT NULL CHECK (cep ~ '^\d{8}$'),
  endereco    text        NOT NULL,
  -- Nulo = "Sem grupo". Com grupo nulo o Postgres não confere a chave estrangeira.
  grupo       text,
  ator_id     text        NOT NULL,
  criado_em   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pagador_id, versao),
  FOREIGN KEY (conta_id, grupo) REFERENCES core.grupo_pagadores (conta_id, nome)
);
CREATE INDEX pagador_versao_documento ON core.pagador_versao (conta_id, documento);
CREATE INDEX pagador_versao_grupo ON core.pagador_versao (conta_id, grupo);

-- 3.5 · série de boletos (parcelado ou recorrente). Boleto simples não tem série.
CREATE TABLE core.serie_boletos (
  id             text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id    text        NOT NULL REFERENCES core.parceiro (id),
  conta_id       text        NOT NULL,
  tipo           text        NOT NULL CHECK (tipo IN ('parcelado', 'recorrente')),
  total          integer     NOT NULL CHECK (total BETWEEN 2 AND 120),
  solicitacao_id text        NOT NULL,
  criado_em      timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id)
);

-- 3.6 · boleto: o cabeçalho. Poucos campos mudam com o ciclo de vida (3.16); toda mudança grava um
-- evento (`boleto_evento`) e uma linha de trilha na mesma transação.
CREATE TABLE core.boleto (
  id                      text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id             text        NOT NULL REFERENCES core.parceiro (id),
  conta_id                text        NOT NULL,
  cedente_id              text        NOT NULL,
  tipo                    text        NOT NULL CHECK (tipo IN ('simples', 'parcelado', 'recorrente')),
  serie_id                text        REFERENCES core.serie_boletos (id),
  parcela_numero          integer     CHECK (parcela_numero > 0),
  pagador_id              text        REFERENCES core.pagador (id),
  -- Fotografia de nome, documento, e-mail, CEP, endereço e grupo no momento da emissão (RC-04, RC-05).
  pagador                 jsonb       NOT NULL,
  descricao               text        NOT NULL CHECK (char_length(descricao) BETWEEN 1 AND 180),
  valor_original_centavos bigint      NOT NULL CHECK (valor_original_centavos BETWEEN 100 AND 9999999999),
  juros_pb_mes            integer     NOT NULL CHECK (juros_pb_mes BETWEEN 0 AND 100),
  multa_pb                integer     NOT NULL CHECK (multa_pb BETWEEN 0 AND 200),
  desconto_pb             integer     NOT NULL CHECK (desconto_pb BETWEEN 0 AND 9900),
  desconto_ate            date,
  situacao                text        NOT NULL
                          CHECK (situacao IN ('em_registro', 'recusado', 'aberto', 'pago', 'cancelado')),
  protesto                text        NOT NULL DEFAULT 'nenhum' CHECK (protesto IN ('nenhum', 'protestado')),
  negativacao             text        NOT NULL DEFAULT 'nenhuma' CHECK (negativacao IN ('nenhuma', 'negativado')),
  negociado               boolean     NOT NULL DEFAULT false,
  -- Aponta a versão vigente em `boleto_registro` (sem chave estrangeira: as duas se referenciam).
  versao_registro         integer     NOT NULL CHECK (versao_registro > 0),
  link_id                 text,
  emitido_por             text        NOT NULL,
  sessao_emissao          text,
  solicitacao_id          text        NOT NULL,
  data_emissao            date        NOT NULL,
  emitido_em              timestamptz NOT NULL DEFAULT now(),
  pago_em                 timestamptz,
  valor_pago_centavos     bigint      CHECK (valor_pago_centavos > 0),
  baixa_efetiva_id        text,
  motivo_recusa           text,
  atualizado_em           timestamptz NOT NULL DEFAULT now(),
  ordem                   bigint      GENERATED ALWAYS AS IDENTITY,
  UNIQUE (id, parceiro_id),
  FOREIGN KEY (conta_id, parceiro_id) REFERENCES core.conta (id, parceiro_id),
  FOREIGN KEY (cedente_id, parceiro_id) REFERENCES core.cedente (id, parceiro_id),
  CHECK ((tipo = 'simples') = (serie_id IS NULL)),
  CHECK ((serie_id IS NULL) = (parcela_numero IS NULL)),
  CHECK (desconto_pb = 0 OR desconto_ate IS NOT NULL),
  CHECK ((situacao = 'pago') = (pago_em IS NOT NULL)),
  CHECK ((situacao = 'recusado') = (motivo_recusa IS NOT NULL))
);
CREATE INDEX boleto_conta_situacao ON core.boleto (conta_id, situacao, id);
CREATE INDEX boleto_conta_emitido ON core.boleto (conta_id, emitido_em DESC);
CREATE INDEX boleto_serie ON core.boleto (serie_id);
CREATE INDEX boleto_link ON core.boleto (link_id);
CREATE INDEX boleto_parceiro_situacao ON core.boleto (parceiro_id, situacao);
CREATE INDEX boleto_busca_pagador ON core.boleto (conta_id, lower(pagador ->> 'nome') text_pattern_ops);

-- 3.2 · nosso número: todo número já usado, para nunca reutilizar (RC-09). Só inclusão.
CREATE TABLE core.nosso_numero (
  cedente_id  text        NOT NULL REFERENCES core.cedente (id),
  numero      text        NOT NULL CHECK (numero ~ '^\d{10}$'),
  parceiro_id text        NOT NULL REFERENCES core.parceiro (id),
  boleto_id   text        NOT NULL REFERENCES core.boleto (id),
  criado_em   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cedente_id, numero)
);

-- 3.7 · versão registrável do boleto: a emissão é a versão 1; prorrogar, abater e trocar cedente criam
-- a próxima. As anteriores ficam para a conciliação (uma baixa pode chegar pela linha antiga, CB-47).
CREATE TABLE core.boleto_registro (
  boleto_id       text        NOT NULL REFERENCES core.boleto (id),
  versao          integer     NOT NULL CHECK (versao > 0),
  parceiro_id     text        NOT NULL REFERENCES core.parceiro (id),
  cedente_id      text        NOT NULL,
  nosso_numero    text        NOT NULL,
  valor_centavos  bigint      NOT NULL CHECK (valor_centavos BETWEEN 100 AND 9999999999),
  vencimento      date        NOT NULL,
  linha_digitavel text        NOT NULL CHECK (linha_digitavel ~ '^\d{47}$'),
  codigo_barras   text        NOT NULL CHECK (codigo_barras ~ '^\d{44}$'),
  motivo          text        NOT NULL CHECK (motivo IN ('emissao', 'prorrogacao', 'abatimento', 'troca_cedente')),
  -- Sem chave estrangeira até a migração das instruções (frente G).
  instrucao_id    text,
  criado_em       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (boleto_id, versao),
  UNIQUE (parceiro_id, codigo_barras),
  FOREIGN KEY (cedente_id, nosso_numero) REFERENCES core.nosso_numero (cedente_id, numero)
);

-- 3.8 · histórico do boleto (só inclusão). Já aceita o ator `publico` (pagador do link, sem sessão).
CREATE TABLE core.boleto_evento (
  seq          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  boleto_id    text        NOT NULL REFERENCES core.boleto (id),
  parceiro_id  text        NOT NULL REFERENCES core.parceiro (id),
  tipo         text        NOT NULL CHECK (tipo IN (
                 'emitido', 'registrado', 'registro_recusado', 'enviado', 'vencimento_alterado',
                 'abatimento', 'protestado', 'negativado', 'cedente_alterado', 'cancelado', 'pago',
                 'instrucao_pendente', 'instrucao_reprovada', 'instrucao_falhou', 'pagamento_divergente')),
  descricao    text        NOT NULL,
  dados        jsonb,
  ator_tipo    text        NOT NULL CHECK (ator_tipo IN ('vinculo', 'pessoa', 'operador', 'publico', 'sistema')),
  ator_id      text        NOT NULL,
  instrucao_id text,
  quando       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX boleto_evento_boleto ON core.boleto_evento (boleto_id, seq);

-- 3.9 · fila de saída para a registradora. Tabela operacional: só as colunas de estado mudam (3.16),
-- e cada mudança grava trilha.
CREATE TABLE core.registro_envio (
  id                   text        PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 150),
  parceiro_id          text        NOT NULL REFERENCES core.parceiro (id),
  boleto_id            text        NOT NULL REFERENCES core.boleto (id),
  versao               integer,
  pedido               text        NOT NULL CHECK (pedido IN ('registrar', 'alterar', 'baixar', 'protestar', 'negativar')),
  situacao             text        NOT NULL CHECK (situacao IN ('pendente', 'aceito', 'recusado', 'erro')),
  tentativas           integer     NOT NULL DEFAULT 0 CHECK (tentativas >= 0),
  proxima_tentativa_em timestamptz NOT NULL DEFAULT now(),
  codigo_resposta      text,
  motivo               text,
  criado_em            timestamptz NOT NULL DEFAULT now(),
  respondido_em        timestamptz,
  -- Sem versão só em `baixar`, `protestar` e `negativar`.
  CHECK (versao IS NOT NULL OR pedido IN ('baixar', 'protestar', 'negativar')),
  FOREIGN KEY (boleto_id, versao) REFERENCES core.boleto_registro (boleto_id, versao),
  -- Um pedido de cada tipo por versão; um só `baixar`, `protestar` e `negativar` por boleto.
  UNIQUE NULLS NOT DISTINCT (boleto_id, pedido, versao)
);
CREATE INDEX registro_envio_pendente ON core.registro_envio (proxima_tentativa_em) WHERE situacao = 'pendente';

-- 3.14 · feriados nacionais (dado de plataforma, sem `parceiro_id`). Só nacionais (D7-04): feriado local
-- não bloqueia nem prorroga. Carga por migração, ano a ano; `core_app` só lê. Fixos do ano e Sexta-feira
-- Santa (Carnaval e Corpus Christi são ponto facultativo e ficam de fora).
CREATE TABLE core.feriado (
  data        date PRIMARY KEY,
  nome        text NOT NULL,
  abrangencia text NOT NULL CHECK (abrangencia = 'nacional')
);
INSERT INTO core.feriado (data, nome, abrangencia) VALUES
  ('2026-01-01', 'Confraternização Universal', 'nacional'),
  ('2026-04-03', 'Sexta-feira Santa', 'nacional'),
  ('2026-04-21', 'Tiradentes', 'nacional'),
  ('2026-05-01', 'Dia do Trabalho', 'nacional'),
  ('2026-09-07', 'Independência do Brasil', 'nacional'),
  ('2026-10-12', 'Nossa Senhora Aparecida', 'nacional'),
  ('2026-11-02', 'Finados', 'nacional'),
  ('2026-11-15', 'Proclamação da República', 'nacional'),
  ('2026-11-20', 'Dia da Consciência Negra', 'nacional'),
  ('2026-12-25', 'Natal', 'nacional'),
  ('2027-01-01', 'Confraternização Universal', 'nacional'),
  ('2027-03-26', 'Sexta-feira Santa', 'nacional'),
  ('2027-04-21', 'Tiradentes', 'nacional'),
  ('2027-05-01', 'Dia do Trabalho', 'nacional'),
  ('2027-09-07', 'Independência do Brasil', 'nacional'),
  ('2027-10-12', 'Nossa Senhora Aparecida', 'nacional'),
  ('2027-11-02', 'Finados', 'nacional'),
  ('2027-11-15', 'Proclamação da República', 'nacional'),
  ('2027-11-20', 'Dia da Consciência Negra', 'nacional'),
  ('2027-12-25', 'Natal', 'nacional');

-- 3.16 · privilégios de `core_app`. Tudo o que não está aqui é negado. Ninguém recebe DELETE.
GRANT SELECT, INSERT ON
  core.nosso_numero, core.pagador, core.pagador_versao, core.grupo_pagadores, core.serie_boletos,
  core.boleto_registro, core.boleto_evento
  TO core_app;
GRANT SELECT, INSERT ON core.cedente TO core_app;
GRANT UPDATE (ultimo_nosso_numero, situacao) ON core.cedente TO core_app;
GRANT SELECT, INSERT ON core.boleto TO core_app;
GRANT UPDATE (cedente_id, situacao, protesto, negativacao, negociado, versao_registro, pago_em,
              valor_pago_centavos, baixa_efetiva_id, motivo_recusa, atualizado_em)
  ON core.boleto TO core_app;
GRANT SELECT, INSERT ON core.registro_envio TO core_app;
GRANT UPDATE (situacao, tentativas, proxima_tentativa_em, codigo_resposta, motivo, respondido_em)
  ON core.registro_envio TO core_app;
GRANT SELECT ON core.feriado TO core_app;

-- RLS (P3a): ligado em toda tabela; a política `core_app_tudo` só libera o papel do core.
ALTER TABLE core.cedente         ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.grupo_pagadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.pagador         ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.pagador_versao  ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.serie_boletos   ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.boleto          ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.nosso_numero    ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.boleto_registro ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.boleto_evento   ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.registro_envio  ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.feriado         ENABLE ROW LEVEL SECURITY;

CREATE POLICY core_app_tudo ON core.cedente         FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.grupo_pagadores FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.pagador         FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.pagador_versao  FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.serie_boletos   FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.boleto          FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.nosso_numero    FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.boleto_registro FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.boleto_evento   FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.registro_envio  FOR ALL TO core_app USING (true) WITH CHECK (true);
CREATE POLICY core_app_tudo ON core.feriado         FOR ALL TO core_app USING (true) WITH CHECK (true);

-- Convenção da 0003: toda tabela nova do `core` dá leitura ao papel do QA.
GRANT SELECT ON
  core.cedente, core.grupo_pagadores, core.pagador, core.pagador_versao, core.serie_boletos,
  core.boleto, core.nosso_numero, core.boleto_registro, core.boleto_evento, core.registro_envio,
  core.feriado
  TO hml_qa_leitura;
CREATE POLICY qa_leitura ON core.cedente         FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.grupo_pagadores FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.pagador         FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.pagador_versao  FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.serie_boletos   FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.boleto          FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.nosso_numero    FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.boleto_registro FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.boleto_evento   FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.registro_envio  FOR SELECT TO hml_qa_leitura USING (true);
CREATE POLICY qa_leitura ON core.feriado         FOR SELECT TO hml_qa_leitura USING (true);
