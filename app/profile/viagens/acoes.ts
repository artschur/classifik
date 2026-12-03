'use server';

import { auth } from '@clerk/nextjs/server';
import { and, eq, gte, ne } from 'drizzle-orm';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/db';
import { citiesTable, companionsTable, viagensTable } from '@/db/schema';
import { getLocale } from '@/lib/locale.server';
import { getUserPlan } from '@/db/queries/plan';
import { temExtrasDoPlano } from '@/lib/beneficios-planos';

type Resultado = { success: true } | { success: false; error: string };

const MENSAGENS = {
  pt: {
    sessao: 'Sessão expirada. Entre outra vez.',
    semPerfil: 'Perfil não encontrado.',
    datas: 'Escolha as datas da viagem.',
    passado: 'A viagem não pode começar antes de hoje.',
    ordem: 'O regresso tem de ser no próprio dia ou depois da partida.',
    longa: 'Uma viagem pode durar no máximo 90 dias.',
    destino: 'Escolha o destino.',
    mesmoDistrito: 'O destino tem de ser outro distrito que não o seu.',
    umaDeCada: 'Já tem uma viagem marcada. Cancele-a ou espere que acabe para marcar outra.',
    soPagos: 'As viagens estão disponíveis nos planos Plus e VIP.',
  },
  en: {
    sessao: 'Your session has expired. Please sign in again.',
    semPerfil: 'Profile not found.',
    datas: 'Choose the dates of your trip.',
    passado: 'The trip cannot start before today.',
    ordem: 'The return date must be on or after the departure date.',
    longa: 'A trip can last up to 90 days.',
    destino: 'Choose the destination.',
    mesmoDistrito: 'The destination must be a district other than yours.',
    umaDeCada: 'You already have a trip booked. Cancel it or wait for it to end before adding another.',
    soPagos: 'Travel is available on the Plus and VIP plans.',
  },
} as const;

const DATA = /^\d{4}-\d{2}-\d{2}$/;

function hojeEmLisboa() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
}

async function perfilDaSessao() {
  const { userId } = await auth();
  if (!userId) return null;
  const [perfil] = await db
    .select({ id: companionsTable.id, cityId: companionsTable.city_id, authId: companionsTable.auth_id })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, userId))
    .limit(1);
  return perfil ?? null;
}

function revalidar() {
  // As listagens de distrito e o perfil mostram a viagem.
  revalidateTag('companions-filter', 'max');
  revalidateTag('companion', 'max');
  revalidatePath('/profile/viagens');
}

/**
 * Marca (ou altera) a viagem. `destino` é o id do distrito, ou "fora" para
 * fora de Portugal. Só uma viagem de cada vez: com uma por acabar, só se
 * pode alterar essa.
 */
export async function guardarViagem(dados: {
  id?: number;
  destino: string;
  inicio: string;
  fim: string;
}): Promise<Resultado> {
  const m = MENSAGENS[await getLocale()];
  const perfil = await perfilDaSessao();
  if (!perfil) return { success: false, error: m.sessao };
  // Marcar ou alterar viagens é dos planos Plus e VIP. Cancelar continua livre.
  if (!temExtrasDoPlano(await getUserPlan(perfil.authId))) return { success: false, error: m.soPagos };

  if (!DATA.test(dados.inicio) || !DATA.test(dados.fim)) return { success: false, error: m.datas };
  const hoje = hojeEmLisboa();
  // Uma viagem já a decorrer pode ser alterada mantendo a partida original.
  const [existente] = dados.id
    ? await db
        .select({ inicio: viagensTable.inicio })
        .from(viagensTable)
        .where(and(eq(viagensTable.id, dados.id), eq(viagensTable.companion_id, perfil.id)))
        .limit(1)
    : [];
  if (dados.id && !existente) return { success: false, error: m.semPerfil };
  if (dados.inicio < hoje && dados.inicio !== existente?.inicio) return { success: false, error: m.passado };
  if (dados.fim < dados.inicio) return { success: false, error: m.ordem };
  const dias = (Date.parse(dados.fim) - Date.parse(dados.inicio)) / 86_400_000;
  if (dias > 90) return { success: false, error: m.longa };

  let destinoId: number | null = null;
  if (dados.destino !== 'fora') {
    destinoId = Number(dados.destino);
    if (!Number.isInteger(destinoId) || destinoId <= 0) return { success: false, error: m.destino };
    if (destinoId === perfil.cityId) return { success: false, error: m.mesmoDistrito };
    const [cidade] = await db.select({ id: citiesTable.id }).from(citiesTable).where(eq(citiesTable.id, destinoId)).limit(1);
    if (!cidade) return { success: false, error: m.destino };
  }

  // Uma de cada vez: outra viagem por acabar que não seja esta.
  const [outra] = await db
    .select({ id: viagensTable.id })
    .from(viagensTable)
    .where(
      and(
        eq(viagensTable.companion_id, perfil.id),
        gte(viagensTable.fim, hoje),
        ...(dados.id ? [ne(viagensTable.id, dados.id)] : []),
      ),
    )
    .limit(1);
  if (outra) return { success: false, error: m.umaDeCada };

  if (dados.id) {
    await db
      .update(viagensTable)
      .set({ destino_city_id: destinoId, inicio: dados.inicio, fim: dados.fim })
      .where(and(eq(viagensTable.id, dados.id), eq(viagensTable.companion_id, perfil.id)));
  } else {
    await db.insert(viagensTable).values({
      companion_id: perfil.id,
      destino_city_id: destinoId,
      inicio: dados.inicio,
      fim: dados.fim,
    });
  }
  revalidar();
  return { success: true };
}

/** Cancela a viagem (só a própria). */
export async function cancelarViagem(id: number): Promise<Resultado> {
  const m = MENSAGENS[await getLocale()];
  const perfil = await perfilDaSessao();
  if (!perfil) return { success: false, error: m.sessao };
  await db.delete(viagensTable).where(and(eq(viagensTable.id, id), eq(viagensTable.companion_id, perfil.id)));
  revalidar();
  return { success: true };
}
