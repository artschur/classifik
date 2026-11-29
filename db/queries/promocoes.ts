// Leitura das promoções. Só para código do servidor; as escritas estão em
// app/promocoes/acoes.ts, que confirma o admin.
import 'server-only';

import { asc, desc, sql } from 'drizzle-orm';
import { db } from '..';
import { promocoesTable, type BlocoPromocao } from '../schema';

export type Promocao = {
  id: number;
  titulo: string;
  conteudo: BlocoPromocao[];
  inicio: Date;
  duracaoDias: number;
  fim: Date;
};

const campos = {
  id: promocoesTable.id,
  titulo: promocoesTable.titulo,
  conteudo: promocoesTable.conteudo,
  inicio: promocoesTable.inicio,
  duracaoDias: promocoesTable.duracao_dias,
  fim: sql<Date>`${promocoesTable.inicio} + make_interval(days => ${promocoesTable.duracao_dias})`.mapWith(
    (v: string | Date) => new Date(v),
  ),
};

/** As que estão a decorrer agora: o que as anunciantes veem. */
export async function promocoesAtivas(): Promise<Promocao[]> {
  return db
    .select(campos)
    .from(promocoesTable)
    .where(
      sql`${promocoesTable.inicio} <= now() and now() < ${promocoesTable.inicio} + make_interval(days => ${promocoesTable.duracao_dias})`,
    )
    .orderBy(desc(promocoesTable.inicio));
}

/** Todas, para o admin: a decorrer, agendadas e terminadas. */
export async function todasAsPromocoes(): Promise<Promocao[]> {
  return db.select(campos).from(promocoesTable).orderBy(desc(promocoesTable.inicio), asc(promocoesTable.id));
}
