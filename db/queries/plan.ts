import { and, desc, eq, gt, inArray } from 'drizzle-orm';
import { db } from '..';
import { paymentsTable, subscriptionsTable } from '../schema';

const ORDEM_PLANOS: Record<string, number> = { vip: 3, plus: 2, classic: 1 };

/**
 * Entre subscrições activas ao mesmo tempo, a que manda: a de plano mais alto
 * e, no mesmo plano, a que dura mais. Só há mais de uma quando se sobrepõem
 * planos diferentes (ver somarSubscricoesSobrepostas).
 */
export function melhorSubscricao<T extends { plan: string | null; end: Date }>(linhas: T[]): T | undefined {
  return [...linhas].sort(
    (a, b) =>
      (ORDEM_PLANOS[b.plan ?? ''] ?? 0) - (ORDEM_PLANOS[a.plan ?? ''] ?? 0) ||
      b.end.getTime() - a.end.getTime(),
  )[0];
}

export async function getUserPlan(auth_id: string) {
  // Prefer active subscription plan if any
  const now = new Date();
  const ativas = await db
    .select({ plan: subscriptionsTable.plan_type, end: subscriptionsTable.current_period_end })
    .from(subscriptionsTable)
    .where(
      and(
        eq(subscriptionsTable.clerk_id, auth_id),
        inArray(subscriptionsTable.status, ['active', 'trialing']),
        gt(subscriptionsTable.current_period_end, now)
      )
    );

  // Com duas subscrições a correr, vale a de plano mais alto (a mesma regra
  // do plano gravado no perfil, em upsertSubscriptionFromStripe).
  const subscricao = melhorSubscricao(ativas);
  if (subscricao?.plan) return subscricao.plan;

  // Fallback para compra avulsa (não-assinatura). Sem o filtro de
  // max_allowed_date, qualquer pagamento antigo, mesmo já expirado, mantinha
  // o plano pago para sempre — era o bug de "compra uma vez, fica pra
  // sempre". O desc() garante que, havendo mais de um pagamento, pegamos o
  // mais recente e não um qualquer.
  const [plan] = await db
    .select({ plan: paymentsTable.plan_type })
    .from(paymentsTable)
    .where(
      and(
        eq(paymentsTable.clerk_id, auth_id),
        gt(paymentsTable.max_allowed_date, now)
      )
    )
    .orderBy(desc(paymentsTable.max_allowed_date))
    .limit(1);

  return plan?.plan ?? 'free';
}
