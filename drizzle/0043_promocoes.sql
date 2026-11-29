-- Promoções para as anunciantes (/promocoes, só com sessão iniciada).
--
-- O admin escreve-as na própria página: um título, o texto em blocos
-- (títulos H2 a H5, parágrafos e listas), a data de início e a duração em
-- dias. Quando a duração acaba, a promoção desaparece sozinha. Os códigos de
-- desconto, quando os houver, são criados à mão na Stripe e o texto só os
-- menciona.

CREATE TABLE IF NOT EXISTS "promocoes" (
  "id" serial PRIMARY KEY,
  "titulo" text NOT NULL,
  -- [{ "tipo": "h2" | "h3" | "h4" | "h5" | "p" | "lista", "texto": "..." }]
  "conteudo" jsonb NOT NULL,
  "inicio" timestamp NOT NULL,
  "duracao_dias" integer NOT NULL CHECK ("duracao_dias" > 0),
  "criado_por" text,
  "criado_em" timestamp DEFAULT now() NOT NULL,
  "atualizado_em" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "promocoes_inicio_idx" ON "promocoes" ("inicio");

-- Sem políticas: só a aplicação (como "postgres") lê e escreve.
ALTER TABLE "promocoes" ENABLE ROW LEVEL SECURITY;
