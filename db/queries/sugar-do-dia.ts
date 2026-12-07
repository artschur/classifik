// Fila da Sugar do Dia paga. Só para código do servidor.
//
// Não é 'use server' de propósito: nada daqui fica chamável pelo navegador.
import 'server-only';

import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '..';
import { companionsTable, sugarDoDiaComprasTable } from '../schema';
import { DURACAO_SUGAR_DO_DIA_SEGUNDOS, ESPERA_ENTRE_COMPRAS_MS } from '@/lib/sugar-do-dia';

/** Pode aparecer no destaque: aprovada, no ar e não recusada. */
const noAr = and(
  eq(companionsTable.verified, true),
  eq(companionsTable.paused, false),
  isNull(companionsTable.rejected_at),
);

/** Nas últimas 3 horas do destaque atual, sem fila, há uma oportunidade de destaque. */
const JANELA_OPORTUNIDADE_SEGUNDOS = 3 * 60 * 60;

/** Chave do bloqueio da rotação: dois pedidos ao mesmo tempo não rodam a fila duas vezes. */
const CHAVE_BLOQUEIO = 734_201;

type Destaque = { companionId: number; fonte: 'compra' | 'reserva'; ate: Date | null };

/**
 * Quem está em destaque agora, rodando a fila se for preciso.
 *
 * Regras (pedidas pela equipa):
 * - Quem comprou primeiro aparece primeiro, durante 24 horas.
 * - Se, na sua vez, ela não estiver no ar (pausa, revisão), salta a vez e
 *   fica à frente quando voltar: a fila é por ordem de compra, e ela comprou
 *   antes das que estão atrás.
 * - Se sair do ar a meio do dia, as horas que faltam ficam guardadas e passam
 *   para quando voltar.
 * - Fila vazia: aparece a reserva escolhida pelo admin (is_sugar_of_day), que
 *   dá lugar a qualquer compra e volta quando a fila esvaziar.
 *
 * Corre ao abrir a página inicial. O caso normal (a atual ainda dentro das 24
 * horas) é só uma leitura; a rotação, rara, corre numa transação com bloqueio.
 */
export async function sugarDoDiaAtual(): Promise<Destaque | null> {
  const [atual] = await db
    .select({
      companionId: sugarDoDiaComprasTable.companion_id,
      inicio: sugarDoDiaComprasTable.inicio_atual,
      restantes: sugarDoDiaComprasTable.segundos_restantes,
      noAr: sql<boolean>`${noAr}`,
    })
    .from(sugarDoDiaComprasTable)
    .innerJoin(companionsTable, eq(companionsTable.id, sugarDoDiaComprasTable.companion_id))
    .where(eq(sugarDoDiaComprasTable.estado, 'em_destaque'))
    .limit(1);

  if (atual?.inicio && atual.noAr) {
    const ate = new Date(atual.inicio.getTime() + atual.restantes * 1000);
    if (ate > new Date()) return { companionId: atual.companionId, fonte: 'compra', ate };
  }

  if (!atual) {
    // Sem ninguém em destaque: só vale a pena a transação se houver fila.
    const [primeira] = await db
      .select({ id: sugarDoDiaComprasTable.id })
      .from(sugarDoDiaComprasTable)
      .where(eq(sugarDoDiaComprasTable.estado, 'na_fila'))
      .limit(1);
    if (!primeira) return reserva();
  }

  return rodarFila();
}

async function rodarFila(): Promise<Destaque | null> {
  const destaque = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${CHAVE_BLOQUEIO})`);
    const agora = new Date();

    const [atual] = await tx
      .select({
        id: sugarDoDiaComprasTable.id,
        companionId: sugarDoDiaComprasTable.companion_id,
        inicio: sugarDoDiaComprasTable.inicio_atual,
        restantes: sugarDoDiaComprasTable.segundos_restantes,
        noAr: sql<boolean>`${noAr}`,
      })
      .from(sugarDoDiaComprasTable)
      .innerJoin(companionsTable, eq(companionsTable.id, sugarDoDiaComprasTable.companion_id))
      .where(eq(sugarDoDiaComprasTable.estado, 'em_destaque'))
      .limit(1);

    if (atual) {
      const passados = atual.inicio ? Math.floor((agora.getTime() - atual.inicio.getTime()) / 1000) : 0;
      const faltam = atual.restantes - passados;
      if (faltam <= 0) {
        await tx
          .update(sugarDoDiaComprasTable)
          .set({ estado: 'concluida', segundos_restantes: 0, inicio_atual: null, concluida_em: agora })
          .where(eq(sugarDoDiaComprasTable.id, atual.id));
      } else if (!atual.noAr) {
        // Saiu do ar a meio: volta à fila com as horas que faltam. Como
        // comprou antes das que estão atrás, é a primeira quando voltar.
        await tx
          .update(sugarDoDiaComprasTable)
          .set({ estado: 'na_fila', segundos_restantes: faltam, inicio_atual: null })
          .where(eq(sugarDoDiaComprasTable.id, atual.id));
      } else {
        return {
          companionId: atual.companionId,
          fonte: 'compra' as const,
          ate: new Date(agora.getTime() + faltam * 1000),
        };
      }
    }

    // A primeira da fila que está no ar. As que não estão saltam a vez e
    // ficam no lugar delas.
    const [seguinte] = await tx
      .select({
        id: sugarDoDiaComprasTable.id,
        companionId: sugarDoDiaComprasTable.companion_id,
        restantes: sugarDoDiaComprasTable.segundos_restantes,
      })
      .from(sugarDoDiaComprasTable)
      .innerJoin(companionsTable, eq(companionsTable.id, sugarDoDiaComprasTable.companion_id))
      .where(and(eq(sugarDoDiaComprasTable.estado, 'na_fila'), noAr))
      .orderBy(asc(sugarDoDiaComprasTable.pago_em), asc(sugarDoDiaComprasTable.id))
      .limit(1);

    if (!seguinte) return null;
    await tx
      .update(sugarDoDiaComprasTable)
      .set({ estado: 'em_destaque', inicio_atual: agora })
      .where(eq(sugarDoDiaComprasTable.id, seguinte.id));
    return {
      companionId: seguinte.companionId,
      fonte: 'compra' as const,
      ate: new Date(agora.getTime() + seguinte.restantes * 1000),
    };
  });

  return destaque ?? reserva();
}

/** A reserva escolhida pelo admin, se estiver no ar. */
async function reserva(): Promise<Destaque | null> {
  const [r] = await db
    .select({ id: companionsTable.id })
    .from(companionsTable)
    .where(and(eq(companionsTable.is_sugar_of_day, true), noAr))
    .limit(1);
  return r ? { companionId: r.id, fonte: 'reserva', ate: null } : null;
}

/** Regista uma compra paga. O aviso repetido da Stripe não cria outra. */
/**
 * Devolve true só quando a compra é nova. A Stripe pode repetir o mesmo
 * evento, e a medição no GA4 não pode contar a receita duas vezes.
 */
export async function registarCompraSugarDoDia(params: {
  companionId: number;
  stripeSessionId: string;
  valorCents: number;
}): Promise<boolean> {
  const novas = await db
    .insert(sugarDoDiaComprasTable)
    .values({
      companion_id: params.companionId,
      stripe_session_id: params.stripeSessionId,
      valor_cents: params.valorCents,
      segundos_restantes: DURACAO_SUGAR_DO_DIA_SEGUNDOS,
    })
    .onConflictDoNothing({ target: sugarDoDiaComprasTable.stripe_session_id })
    .returning({ id: sugarDoDiaComprasTable.id });
  return novas.length > 0;
}

export type EstadoSugarDoDia = {
  /** Está em destaque agora, até esta hora. */
  emDestaqueAte: Date | null;
  /** Compras à espera (dela). */
  naFila: number;
  /** Estimativa em dias até aparecer (a primeira compra dela na fila). */
  diasAteAparecer: number | null;
  /** Só pode comprar outra vez a partir daqui (24 horas depois da última compra). */
  podeComprarApartirDe: Date | null;
  /**
   * Há lugar já ou quase: ninguém na fila e o destaque atual (se há) acaba
   * dentro de 3 horas. É quando o painel mostra o aviso de oportunidade.
   */
  oportunidade: boolean;
  /** Daqui a quantos dias uma compra nova apareceria (0 = hoje). */
  proximaDisponibilidadeDias: number;
};

/** O que o painel mostra a uma anunciante sobre a Sugar do Dia. */
export async function estadoSugarDoDia(companionId: number): Promise<EstadoSugarDoDia> {
  const atual = await sugarDoDiaAtual();

  const [fila, [ultima]] = await Promise.all([
    db
      .select({
        companionId: sugarDoDiaComprasTable.companion_id,
        restantes: sugarDoDiaComprasTable.segundos_restantes,
      })
      .from(sugarDoDiaComprasTable)
      .where(eq(sugarDoDiaComprasTable.estado, 'na_fila'))
      .orderBy(asc(sugarDoDiaComprasTable.pago_em), asc(sugarDoDiaComprasTable.id)),
    db
      .select({ pagoEm: sugarDoDiaComprasTable.pago_em })
      .from(sugarDoDiaComprasTable)
      .where(eq(sugarDoDiaComprasTable.companion_id, companionId))
      .orderBy(desc(sugarDoDiaComprasTable.pago_em))
      .limit(1),
  ]);

  const agora = Date.now();
  const emDestaqueAte =
    atual?.fonte === 'compra' && atual.companionId === companionId ? atual.ate : null;

  // Estimativa: o que falta à atual mais as compras à frente da primeira dela.
  let segundos =
    atual?.fonte === 'compra' && atual.ate ? Math.max(0, (atual.ate.getTime() - agora) / 1000) : 0;
  let diasAteAparecer: number | null = null;
  const minhas = fila.filter((f) => f.companionId === companionId).length;
  for (const f of fila) {
    if (f.companionId === companionId) {
      diasAteAparecer = Math.ceil(segundos / 86_400);
      break;
    }
    segundos += f.restantes;
  }

  const proxima = ultima ? new Date(ultima.pagoEm.getTime() + ESPERA_ENTRE_COMPRAS_MS) : null;

  // Quando caberia uma compra nova: o que falta à atual mais toda a fila.
  const faltaAtual =
    atual?.fonte === 'compra' && atual.ate ? Math.max(0, (atual.ate.getTime() - agora) / 1000) : 0;
  const totalFila = fila.reduce((soma, f) => soma + f.restantes, 0);
  const oportunidade = fila.length === 0 && faltaAtual <= JANELA_OPORTUNIDADE_SEGUNDOS;

  return {
    emDestaqueAte,
    naFila: minhas,
    diasAteAparecer,
    podeComprarApartirDe: proxima && proxima.getTime() > agora ? proxima : null,
    oportunidade,
    proximaDisponibilidadeDias: Math.floor((faltaAtual + totalFila) / 86_400),
  };
}

/** Para o checkout: a anunciante ainda está no intervalo de 24 horas depois da última compra? */
export async function emEsperaParaComprar(companionId: number): Promise<boolean> {
  const { podeComprarApartirDe } = await estadoSugarDoDiaSemRodar(companionId);
  return podeComprarApartirDe !== null;
}

async function estadoSugarDoDiaSemRodar(companionId: number) {
  const [ultima] = await db
    .select({ pagoEm: sugarDoDiaComprasTable.pago_em })
    .from(sugarDoDiaComprasTable)
    .where(eq(sugarDoDiaComprasTable.companion_id, companionId))
    .orderBy(desc(sugarDoDiaComprasTable.pago_em))
    .limit(1);
  const proxima = ultima ? new Date(ultima.pagoEm.getTime() + ESPERA_ENTRE_COMPRAS_MS) : null;
  return { podeComprarApartirDe: proxima && proxima.getTime() > Date.now() ? proxima : null };
}
