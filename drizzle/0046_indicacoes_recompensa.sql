-- Indicações sem pontos: cada indicação confirmada vale 24 horas no Sugar do Dia.
--
-- A indicação é confirmada quando a amiga indicada paga o primeiro plano
-- (o perfil já tem de estar aprovado para poder pagar). A anunciante reserva a
-- recompensa quando quiser: entra na fila do Sugar do Dia como uma compra de
-- 0 € (sugar_do_dia_compras.stripe_session_id = 'indicacao:<id>').
--
-- A coluna "pontos" (0044) deixa de ser usada; fica para não apagar dados.

ALTER TABLE "indicacoes"
  ADD COLUMN IF NOT EXISTS "confirmada_em" timestamp,
  ADD COLUMN IF NOT EXISTS "recompensa_usada_em" timestamp;
