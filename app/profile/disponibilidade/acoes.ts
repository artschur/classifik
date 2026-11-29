'use server';

import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/db';
import { companionsTable } from '@/db/schema';
import { getLocale } from '@/lib/locale.server';

type Resultado = { success: true } | { success: false; error: string };

const MENSAGENS = {
  pt: {
    sessao: 'Sessão expirada. Entre outra vez.',
    dias: 'Escolha pelo menos um dia.',
    horas: 'Escolha as horas de início e de fim.',
  },
  en: {
    sessao: 'Your session has expired. Please sign in again.',
    dias: 'Choose at least one day.',
    horas: 'Choose the start and end times.',
  },
} as const;

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DIAS = new Set(['1', '2', '3', '4', '5', '6', '7']);

/**
 * Guarda os dias e as horas em que ela atende (segunda = "1"). Não aparecem
 * no perfil: servem só o filtro "Disponível agora". `null` apaga.
 */
export async function guardarDisponibilidade(
  dados: { dias: string[]; inicio: string; fim: string } | null,
): Promise<Resultado> {
  const m = MENSAGENS[await getLocale()];
  const { userId } = await auth();
  if (!userId) return { success: false, error: m.sessao };

  let valor: { days: string[]; hours: { start: string; end: string } } | null = null;
  if (dados) {
    const dias = [...new Set(dados.dias)].filter((d) => DIAS.has(d)).sort();
    if (!dias.length) return { success: false, error: m.dias };
    if (!HORA.test(dados.inicio) || !HORA.test(dados.fim)) return { success: false, error: m.horas };
    valor = { days: dias, hours: { start: dados.inicio, end: dados.fim } };
  }

  await db.update(companionsTable).set({ availability: valor }).where(eq(companionsTable.auth_id, userId));
  revalidateTag('companions-filter', 'max');
  revalidatePath('/profile/disponibilidade');
  return { success: true };
}
