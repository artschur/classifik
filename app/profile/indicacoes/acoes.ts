'use server';

import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { companionsTable } from '@/db/schema';
import { usarRecompensa } from '@/db/queries/indicacoes';
import { emEsperaParaComprar } from '@/db/queries/sugar-do-dia';
import { getLocale } from '@/lib/locale.server';

type Resultado = { success: true } | { success: false; error: string };

const MENSAGENS = {
  pt: {
    sessao: 'Sessão expirada. Entre outra vez.',
    porAprovar: 'O Sugar do Dia fica disponível depois de o perfil ser aprovado.',
    espera: 'Só pode reservar outro destaque 24 horas depois do último.',
    semRecompensa: 'Não tem nenhum Sugar do Dia por utilizar.',
  },
  en: {
    sessao: 'Your session has expired. Please sign in again.',
    porAprovar: 'Sugar of the Day becomes available once your profile is approved.',
    espera: 'You can only book another feature 24 hours after the last one.',
    semRecompensa: 'You have no Sugar of the Day left to use.',
  },
} as const;

/**
 * Reserva o Sugar do Dia ganho com uma indicação: entra na fila pela ordem
 * normal, como uma compra. As regras são as da compra: perfil aprovado e 24
 * horas desde o último destaque.
 */
export async function reservarSugarDoDiaIndicacao(): Promise<Resultado> {
  const m = MENSAGENS[await getLocale()];
  const { userId } = await auth();
  if (!userId) return { success: false, error: m.sessao };

  const [perfil] = await db
    .select({ id: companionsTable.id, aprovado: companionsTable.verified, recusado: companionsTable.rejected_at })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, userId))
    .limit(1);
  if (!perfil || !perfil.aprovado || perfil.recusado) return { success: false, error: m.porAprovar };
  if (await emEsperaParaComprar(perfil.id)) return { success: false, error: m.espera };
  if (!(await usarRecompensa(perfil.id))) return { success: false, error: m.semRecompensa };

  revalidatePath('/profile/indicacoes');
  revalidatePath('/profile');
  return { success: true };
}
