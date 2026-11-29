// Indicações entre anunciantes. Só para código do servidor.
//
// Não é 'use server' de propósito: nada daqui fica chamável pelo navegador.
import 'server-only';

import { randomInt } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '..';
import { companionsTable, indicacoesTable } from '../schema';
import { FORMATO_CODIGO, PONTOS_POR_INDICACAO } from '@/lib/indicacoes';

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
 * pontos: só quando o perfil for aprovado (darPontosIndicacao). Ignora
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

/** O perfil indicado foi aprovado: a indicadora recebe os pontos (uma vez). */
export async function darPontosIndicacao(indicadaCompanionId: number): Promise<void> {
  await db
    .update(indicacoesTable)
    .set({ pontos: PONTOS_POR_INDICACAO, pontos_em: new Date() })
    .where(and(eq(indicacoesTable.indicada_companion_id, indicadaCompanionId), eq(indicacoesTable.pontos, 0)));
}

/** Total de pontos da anunciante. */
export async function pontosDaAnunciante(companionId: number): Promise<number> {
  const [r] = await db
    .select({ total: sql<number>`coalesce(sum(${indicacoesTable.pontos}), 0)::int` })
    .from(indicacoesTable)
    .where(eq(indicacoesTable.indicadora_id, companionId));
  return Number(r?.total ?? 0);
}
