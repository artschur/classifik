-- Indicações entre anunciantes.
--
-- Cada anunciante tem um link com o seu código (codigo_indicacao). Quem chega
-- por esse link fica com o código guardado num cookie; se criar o perfil de
-- anunciante, fica registada a indicação. Os 10 pontos só são dados quando o
-- perfil indicado é aprovado pela equipa: contas falsas não geram pontos. O
-- que fazer com os pontos ainda não está decidido.

ALTER TABLE "companions"
  ADD COLUMN IF NOT EXISTS "codigo_indicacao" varchar(16);

CREATE UNIQUE INDEX IF NOT EXISTS "companions_codigo_indicacao_idx"
  ON "companions" ("codigo_indicacao")
  WHERE "codigo_indicacao" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "indicacoes" (
  "id" serial PRIMARY KEY,
  "indicadora_id" integer NOT NULL
    REFERENCES "companions"("id") ON DELETE CASCADE,
  -- Uma conta só pode ter sido indicada uma vez.
  "indicada_auth_id" text NOT NULL UNIQUE,
  "indicada_companion_id" integer
    REFERENCES "companions"("id") ON DELETE SET NULL,
  "criado_em" timestamp DEFAULT now() NOT NULL,
  -- 0 até o perfil indicado ser aprovado; depois 10.
  "pontos" integer DEFAULT 0 NOT NULL,
  "pontos_em" timestamp
);

CREATE INDEX IF NOT EXISTS "indicacoes_indicadora_idx" ON "indicacoes" ("indicadora_id");
CREATE INDEX IF NOT EXISTS "indicacoes_indicada_companion_idx" ON "indicacoes" ("indicada_companion_id");

-- Sem políticas: só a aplicação (como "postgres") lê e escreve.
ALTER TABLE "indicacoes" ENABLE ROW LEVEL SECURITY;
