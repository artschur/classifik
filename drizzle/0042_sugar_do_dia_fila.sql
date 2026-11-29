-- Sugar do Dia paga: fila por ordem de compra.
--
-- Cada compra (15 €, pagamento único) dá 24 horas no destaque do topo da
-- página inicial. Quem compra primeiro aparece primeiro; quando as 24 horas
-- acabam, passa a seguinte. Se ela sair do ar (pausa ou revisão) na sua vez,
-- salta a vez e fica à frente quando voltar; se sair a meio do dia, as horas
-- que faltam ficam guardadas em segundos_restantes.
--
-- A rotação é feita pela própria página inicial ao ler quem está em destaque
-- (db/queries/sugar-do-dia.ts), sem tarefa agendada.
--
-- is_sugar_of_day (0029) continua a existir, agora como a reserva escolhida
-- pelo admin: aparece quando a fila está vazia.

CREATE TABLE IF NOT EXISTS "sugar_do_dia_compras" (
  "id" serial PRIMARY KEY,
  "companion_id" integer NOT NULL
    REFERENCES "companions"("id") ON DELETE CASCADE,
  -- Sessão de checkout da Stripe: o aviso repetido da Stripe não cria duas.
  "stripe_session_id" text NOT NULL UNIQUE,
  "valor_cents" integer NOT NULL,
  "pago_em" timestamp DEFAULT now() NOT NULL,
  -- 'na_fila', 'em_destaque' ou 'concluida'.
  "estado" varchar(20) DEFAULT 'na_fila' NOT NULL,
  "segundos_restantes" integer DEFAULT 86400 NOT NULL,
  -- Quando começou o troço atual no destaque (só com estado 'em_destaque').
  "inicio_atual" timestamp,
  "concluida_em" timestamp
);

CREATE INDEX IF NOT EXISTS "sugar_do_dia_compras_fila_idx"
  ON "sugar_do_dia_compras" ("estado", "pago_em");

CREATE INDEX IF NOT EXISTS "sugar_do_dia_compras_companion_idx"
  ON "sugar_do_dia_compras" ("companion_id");

-- Só uma em destaque de cada vez.
CREATE UNIQUE INDEX IF NOT EXISTS "sugar_do_dia_compras_um_destaque"
  ON "sugar_do_dia_compras" ((estado))
  WHERE estado = 'em_destaque';

-- Sem políticas: a aplicação liga-se como "postgres", que ignora RLS, e a
-- tabela fica fechada à API REST pública.
ALTER TABLE "sugar_do_dia_compras" ENABLE ROW LEVEL SECURITY;
