-- 0003_papel_qa_leitura · cartão P145-BACK-AMBIENTE-HOMOLOGACAO
--
-- Papel de leitura do QA (homologação). Nasce sem login, sem BYPASSRLS e só lê: nenhum INSERT, UPDATE,
-- DELETE nem CREATE. O login e a senha são ligados fora do repositório (scripts/homologacao, comando
-- `usuarios`). Só vale no Supabase depois do ok do Tide (regra de 19/12).
--
-- CONVENÇÃO: toda migração futura que crie tabela em `core` deve, no mesmo arquivo, trazer
-- ENABLE ROW LEVEL SECURITY, `GRANT SELECT ... TO hml_qa_leitura` e
-- `CREATE POLICY qa_leitura ON <tabela> FOR SELECT TO hml_qa_leitura USING (true)`.
-- A política lê todos os parceiros: aceitável com dados fictícios, pendente do aval do Tide (SDD).

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'hml_qa_leitura') THEN
    CREATE ROLE hml_qa_leitura NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

ALTER ROLE hml_qa_leitura SET default_transaction_read_only = on;

GRANT USAGE ON SCHEMA core TO hml_qa_leitura;
REVOKE ALL ON SCHEMA public FROM hml_qa_leitura;

-- Uma política de leitura por tabela existente em `core` (com RLS ligada, sem política não se vê linha).
DO $$
DECLARE
  t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'core' LOOP
    EXECUTE format('GRANT SELECT ON core.%I TO hml_qa_leitura', t);
    EXECUTE format('CREATE POLICY qa_leitura ON core.%I FOR SELECT TO hml_qa_leitura USING (true)', t);
  END LOOP;
END
$$;
