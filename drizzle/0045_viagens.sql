-- Viagens das anunciantes.
--
-- Dentro de Portugal (destino_city_id preenchido): durante as datas, o perfil
-- aparece também na página do distrito de destino, e no distrito dela mostra
-- "Na <destino> até dia X" com ligação para lá.
-- Fora de Portugal (destino_city_id a null): o perfil continua visível, com
-- "Em viagem até dia X", e não aparece no filtro "Disponível agora".
--
-- Uma viagem de cada vez: a aplicação não deixa criar outra enquanto houver
-- uma por acabar (fim >= hoje).

CREATE TABLE IF NOT EXISTS "viagens" (
  "id" serial PRIMARY KEY,
  "companion_id" integer NOT NULL
    REFERENCES "companions"("id") ON DELETE CASCADE,
  "destino_city_id" integer REFERENCES "cities"("id"),
  "inicio" date NOT NULL,
  "fim" date NOT NULL,
  "criado_em" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "viagens_datas" CHECK ("fim" >= "inicio")
);

CREATE INDEX IF NOT EXISTS "viagens_companion_idx" ON "viagens" ("companion_id");
CREATE INDEX IF NOT EXISTS "viagens_destino_idx" ON "viagens" ("destino_city_id", "inicio", "fim");

-- Sem políticas: só a aplicação (como "postgres") lê e escreve.
ALTER TABLE "viagens" ENABLE ROW LEVEL SECURITY;
