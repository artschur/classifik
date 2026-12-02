// Indicações entre anunciantes. Só para código do servidor.
//
// Não é 'use server' de propósito: nada daqui fica chamável pelo navegador.
import 'server-only';

import { randomInt } from 'node:crypto';
import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { db } from '..';
import { companionsTable, indicacoesTable, sugarDoDiaComprasTable } from '../schema';
import { FORMATO_CODIGO } from '@/lib/indicacoes';
import { DURACAO_SUGAR_DO_DIA_SEGUNDOS } from '@/lib/sugar-do-dia';

// Sem letras e números que se confundem (O/0, I/1).
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function codigoNovo(): string {
  return Array.from({ length: 8 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
}

/** O código do link dela; cria-o na primeira vez. */
export async function codigoDaAnunciante(companionId: number): Promise<string> {
  const [atual] = await db
    .select({ codigo: companionsTable.codigo_indicacao })
    .from(companionsTable)
    .where(eq(companionsTable.id, companionId))
    .limit(1);
  if (atual?.codigo) return atual.codigo;

  for (let tentativa = 0; tentativa < 5; tentativa++) {
    try {
      const [gravado] = await db
        .update(companionsTable)
        .set({ codigo_indicacao: codigoNovo() })
        // Só se continuar sem código: dois pedidos ao mesmo tempo não trocam
        // o código que o outro acabou de dar.
        .where(and(eq(companionsTable.id, companionId), sql`${companionsTable.codigo_indicacao} is null`))
        .returning({ codigo: companionsTable.codigo_indicacao });
      if (gravado?.codigo) return gravado.codigo;
      const [outro] = await db
        .select({ codigo: companionsTable.codigo_indicacao })
        .from(companionsTable)
        .where(eq(companionsTable.id, companionId))
        .limit(1);
      if (outro?.codigo) return outro.codigo;
    } catch {
      // Código repetido (índice único): tenta outro.
    }
  }
  throw new Error('Não foi possível criar o código de indicação.');
}

/**
 * Regista que esta conta se registou pelo link de outra anunciante. Não dá
 * recompensa: só quando a amiga pagar um plano (confirmarIndicacao). Ignora
 * códigos que não existem, a própria conta, e contas já indicadas.
 */
export async function registarIndicacao(params: {
  codigo: string | undefined;
  indicadaAuthId: string;
  indicadaCompanionId: number;
}): Promise<void> {
  const codigo = params.codigo?.trim().toUpperCase();
  if (!codigo || !FORMATO_CODIGO.test(codigo)) return;

  const [indicadora] = await db
    .select({ id: companionsTable.id, authId: companionsTable.auth_id })
    .from(companionsTable)
    .where(eq(companionsTable.codigo_indicacao, codigo))
    .limit(1);
  if (!indicadora || indicadora.authId === params.indicadaAuthId) return;

  await db
    .insert(indicacoesTable)
    .values({
      indicadora_id: indicadora.id,
      indicada_auth_id: params.indicadaAuthId,
      indicada_companion_id: params.indicadaCompanionId,
    })
    .onConflictDoNothing({ target: indicacoesTable.indicada_auth_id });
}

/**
 * A amiga indicada pagou um plano: a indicação fica confirmada e vale 24 horas
 * no Sugar do Dia para quem indicou. Só a primeira vez conta. Para pagar um
 * plano o perfil já tem de estar aprovado, mas confirma-se na mesma.
 */
export async function confirmarIndicacao(indicadaAuthId: string): Promise<void> {
  await db.execute(sql`
    update indicacoes i set confirmada_em = now()
    from companions c
    where i.indicada_auth_id = ${indicadaAuthId}
      and i.confirmada_em is null
      and c.auth_id = i.indicada_auth_id
      and c.verified = true`);
}

export type RecompensasIndicacao = {
  confirmadas: number;
  porUtilizar: number;
  utilizadas: number;
};

/** O que a anunciante ganhou com as indicações. */
export async function recompensasDaAnunciante(companionId: number): Promise<RecompensasIndicacao> {
  const [r] = await db
    .select({
      confirmadas: sql<number>`count(*) filter (where ${indicacoesTable.confirmada_em} is not null)::int`,
      utilizadas: sql<number>`count(*) filter (where ${indicacoesTable.recompensa_usada_em} is not null)::int`,
    })
    .from(indicacoesTable)
    .where(eq(indicacoesTable.indicadora_id, companionId));
  const confirmadas = Number(r?.confirmadas ?? 0);
  const utilizadas = Number(r?.utilizadas ?? 0);
  return { confirmadas, utilizadas, porUtilizar: Math.max(0, confirmadas - utilizadas) };
}

/**
 * Reserva uma recompensa: entra na fila do Sugar do Dia como uma compra de
 * 0 €, por ordem de chegada como as outras. Conta para a espera de 24 horas
 * entre destaques. Devolve false se não houver recompensa por usar.
 */
export async function usarRecompensa(companionId: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [livre] = await tx
      .select({ id: indicacoesTable.id })
      .from(indicacoesTable)
      .where(
        and(
          eq(indicacoesTable.indicadora_id, companionId),
          isNotNull(indicacoesTable.confirmada_em),
          isNull(indicacoesTable.recompensa_usada_em),
        ),
      )
      .orderBy(asc(indicacoesTable.confirmada_em))
      .limit(1)
      .for('update');
    if (!livre) return false;
    await tx.update(indicacoesTable).set({ recompensa_usada_em: new Date() }).where(eq(indicacoesTable.id, livre.id));
    await tx
      .insert(sugarDoDiaComprasTable)
      .values({
        companion_id: companionId,
        stripe_session_id: `indicacao:${livre.id}`,
        valor_cents: 0,
        segundos_restantes: DURACAO_SUGAR_DO_DIA_SEGUNDOS,
      })
      .onConflictDoNothing({ target: sugarDoDiaComprasTable.stripe_session_id });
    return true;
  });
}
