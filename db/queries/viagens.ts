// Viagens e disponibilidade das anunciantes. Só para código do servidor; as
// escritas estão em app/profile/viagens/acoes.ts e app/profile/disponibilidade/acoes.ts.
import 'server-only';

import { and, asc, eq, gte, sql } from 'drizzle-orm';
import { db } from '..';
import { citiesTable, viagensTable } from '../schema';
import type { Viagem } from '@/lib/viagens';

/** Hoje em Lisboa, "aaaa-mm-dd". */
export function hojeEmLisboa(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
}

/** A viagem de hoje do perfil, para o aviso no perfil público. */
export async function viagemDeHoje(companionId: number): Promise<Viagem | null> {
  const hoje = hojeEmLisboa();
  const [v] = await db
    .select({ fim: viagensTable.fim, destino: citiesTable.city, slug: citiesTable.slug })
    .from(viagensTable)
    .leftJoin(citiesTable, eq(citiesTable.id, viagensTable.destino_city_id))
    .where(
      and(
        eq(viagensTable.companion_id, companionId),
        sql`${viagensTable.inicio} <= ${hoje}::date`,
        sql`${viagensTable.fim} >= ${hoje}::date`,
      ),
    )
    .limit(1);
  return v ?? null;
}

export type ViagemMarcada = {
  id: number;
  inicio: string;
  fim: string;
  destinoId: number | null;
  destino: string | null;
};

/** A viagem por acabar (a decorrer ou marcada): só pode haver uma. */
export async function viagemPorAcabar(companionId: number): Promise<ViagemMarcada | null> {
  const [v] = await db
    .select({
      id: viagensTable.id,
      inicio: viagensTable.inicio,
      fim: viagensTable.fim,
      destinoId: viagensTable.destino_city_id,
      destino: citiesTable.city,
    })
    .from(viagensTable)
    .leftJoin(citiesTable, eq(citiesTable.id, viagensTable.destino_city_id))
    .where(and(eq(viagensTable.companion_id, companionId), gte(viagensTable.fim, hojeEmLisboa())))
    .orderBy(asc(viagensTable.inicio))
    .limit(1);
  return v ?? null;
}
