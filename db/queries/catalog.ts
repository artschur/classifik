import 'server-only';

import { and, asc, desc, eq, gte, ilike, inArray, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { db } from '..';
import { characteristicsTable, citiesTable, companionsTable, imagesTable, reviewsTable } from '../schema';
import type { FilterTypesCompanions } from '@/types/types';
import { fotoDentroDoPlano } from './limite-fotos-sql';
import { disponivelAgora, noDistritoPorSlug, viagemAtual, type ViagemAtual } from './viagens-sql';
import { rodarFotos } from '@/lib/foto-rotativa';

/**
 * Catálogo da página principal (/): todas as sugars no ar, de
 * todos os distritos, com os mesmos filtros da página de distrito
 * (getCompanionsToFilter) e o total, para a paginação numerada.
 *
 * Fica num ficheiro à parte, e não em companions.ts, porque aquele é
 * 'use server' e tudo o que exporta passa a ser chamável do navegador.
 */
export type CatalogCompanion = {
  id: number;
  name: string;
  age: number;
  gender: string;
  city: string;
  citySlug: string;
  planType: string;
  identityVerified: boolean;
  price: number | null;
  cover: { url: string; focalX: number; focalY: number; zoom: number } | null;
  photoCount: number;
  rating: number | null;
  reviewCount: number;
  /** Viagem de hoje (destino null = fora de Portugal). */
  viagem: ViagemAtual;
};

type Foto = NonNullable<CatalogCompanion['cover']>;

/** Como fica na cache: todas as fotos que podem abrir o cartão. */
type PerfilEmCache = Omit<CatalogCompanion, 'cover'> & { fotos: Foto[] };

/**
 * Escolhe a foto que abre cada cartão, a cada pedido e fora da cache
 * (lib/foto-rotativa.ts). As fotos não seguem para o navegador: só a sorteada.
 */
function sortearCapas(perfis: PerfilEmCache[]): CatalogCompanion[] {
  return perfis.map(({ fotos, ...perfil }) => ({
    ...perfil,
    cover: rodarFotos(fotos, (f) => f.url)[0] ?? null,
  }));
}

/** Igual às condições da página de distrito, sem o distrito. */
function condicoes(filters?: FilterTypesCompanions): SQL[] {
  const c: SQL[] = [eq(companionsTable.verified, true), eq(companionsTable.paused, false)];
  if (filters?.disponivel === 'agora') c.push(disponivelAgora);

  if (filters?.search) {
    c.push(sql`LOWER(${companionsTable.name}) LIKE LOWER(${'%' + filters.search + '%'})`);
  }
  if (filters?.price) {
    const [min, max] = filters.price.split('-').map(Number);
    if (min && max) c.push(and(gte(companionsTable.price, min), lte(companionsTable.price, max))!);
  }
  if (filters?.gender) {
    const g = filters.gender.toLowerCase();
    if (g === 'feminino' || g === 'masculino' || g === 'trans') c.push(ilike(companionsTable.gender, g));
  }
  if (filters?.age) {
    const [min, max] = filters.age.split('-').map(Number);
    if (min && max) c.push(and(gte(companionsTable.age, min), lte(companionsTable.age, max))!);
  }
  if (filters?.height) {
    const [min, max] = filters.height.split('-').map(Number);
    if (min && max) {
      c.push(and(gte(characteristicsTable.height, String(min / 100)), lte(characteristicsTable.height, String(max / 100)))!);
    }
  }
  if (filters?.weight) {
    const [min, max] = filters.weight.split('-').map(Number);
    if (min && max) {
      c.push(and(gte(characteristicsTable.weight, String(min)), lte(characteristicsTable.weight, String(max)))!);
    }
  }
  if (filters?.hairColor) {
    const cores = filters.hairColor.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (cores.length) c.push(inArray(sql`LOWER(${characteristicsTable.hair_color})`, cores));
  }
  if (filters?.silicone) c.push(eq(characteristicsTable.silicone, true));
  if (filters?.tattoos) c.push(eq(characteristicsTable.tattoos, true));
  if (filters?.smoker) c.push(eq(characteristicsTable.smoker, true));

  return c;
}

/** Planos pagos primeiro (VIP, Plus, Clássico), como nos distritos. */
const ordemPlano = sql`CASE
  WHEN ${companionsTable.ad_expiration_date} IS NULL OR ${companionsTable.ad_expiration_date} <= NOW() THEN 0
  WHEN ${companionsTable.plan_type} = 'vip' THEN 3
  WHEN ${companionsTable.plan_type} = 'plus' THEN 2
  WHEN ${companionsTable.plan_type} = 'classic' THEN 1
  ELSE 0 END`;

const catalogoEmCache = unstable_cache(
  async (
    page: number,
    pageSize: number,
    filters?: FilterTypesCompanions,
  ): Promise<{ companions: PerfilEmCache[]; total: number }> => {
    const onde = and(...condicoes(filters));

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(companionsTable)
      .innerJoin(characteristicsTable, eq(characteristicsTable.companion_id, companionsTable.id))
      .where(onde);

    if (!total) return { companions: [], total: 0 };

    // Preço só ordena quando pedido; sem preço vai sempre para o fim.
    const ordemPreco =
      filters?.sort === 'price-asc'
        ? [sql`${companionsTable.price} asc nulls last`]
        : filters?.sort === 'price-desc'
          ? [sql`${companionsTable.price} desc nulls last`]
          : [];

    const linhas = await selecionar()
      .where(onde)
      // O id no fim dá uma ordem estável: sem ele, a mesma sugar podia
      // aparecer em duas páginas ou em nenhuma.
      .orderBy(desc(ordemPlano), ...ordemPreco, desc(companionsTable.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    return { total, companions: await completar(linhas) };
  },
  // Chave nova: a cache antiga guardava só a capa, sem as fotos.
  ['catalogo-home-fotos'],
  { revalidate: 1800, tags: ['companions', 'companions-filter'] },
);

export async function getCatalogCompanions(
  page: number,
  pageSize: number,
  filters?: FilterTypesCompanions,
): Promise<{ companions: CatalogCompanion[]; total: number }> {
  const { companions, total } = await catalogoEmCache(page, pageSize, filters);
  return { total, companions: sortearCapas(companions) };
}

/**
 * Destaques do topo: quem tem plano pago e válido, VIP primeiro, por ordem
 * aleatória dentro de cada plano (como o carrossel da página actual).
 */
const destaquesEmCache = unstable_cache(
  async (limite: number): Promise<PerfilEmCache[]> => {
    const linhas = await selecionar()
      .where(
        and(
          eq(companionsTable.verified, true),
          eq(companionsTable.paused, false),
          inArray(companionsTable.plan_type, ['vip', 'plus', 'classic']),
          sql`${companionsTable.ad_expiration_date} > NOW()`,
        ),
      )
      .orderBy(desc(ordemPlano), sql`RANDOM()`)
      .limit(limite);
    return completar(linhas);
  },
  ['destaques-home-fotos'],
  { revalidate: 300, tags: ['companions'] },
);

export async function getFeaturedCompanions(limite: number): Promise<CatalogCompanion[]> {
  return sortearCapas(await destaquesEmCache(limite));
}

/**
 * Perfis no ar dos distritos indicados, de todos os géneros, sem o perfil
 * `excluir`. Alimenta o bloco "Outros perfis" no fim de cada perfil e os
 * vizinhos de um distrito sem perfis. Planos pagos primeiro, como no catálogo.
 */
const perfisDosDistritosEmCache = unstable_cache(
  async (slugs: string[], excluir: number | null, limite: number): Promise<PerfilEmCache[]> => {
    if (!slugs.length) return [];
    const linhas = await selecionar()
      .where(
        and(
          eq(companionsTable.verified, true),
          eq(companionsTable.paused, false),
          // Dos distritos indicados, ou de viagem num deles hoje.
          or(...slugs.map((s) => noDistritoPorSlug(s)))!,
          ...(excluir ? [ne(companionsTable.id, excluir)] : []),
        ),
      )
      .orderBy(desc(ordemPlano), desc(companionsTable.id))
      .limit(limite);
    return completar(linhas);
  },
  ['perfis-dos-distritos-fotos'],
  { revalidate: 1800, tags: ['companions', 'companions-filter'] },
);

export async function getPerfisDosDistritos(
  slugs: string[],
  excluir: number | null,
  limite: number,
): Promise<CatalogCompanion[]> {
  return sortearCapas(await perfisDosDistritosEmCache(slugs, excluir, limite));
}

/**
 * Quantos perfis masculinos e trans estão no ar num distrito. A página do
 * distrito abre em feminino; com isto mostra que há mais, numa ligação.
 */
export const getOutrosGenerosNoDistrito = unstable_cache(
  async (slug: string): Promise<{ masculino: number; trans: number }> => {
    const linhas = await db
      .select({
        genero: sql<string>`lower(${companionsTable.gender})`,
        total: sql<number>`count(*)::int`,
      })
      .from(companionsTable)
      .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
      .where(
        and(
          eq(companionsTable.verified, true),
          eq(companionsTable.paused, false),
          // O distrito dela, ou o distrito para onde está de viagem hoje.
          noDistritoPorSlug(slug),
          inArray(sql`lower(${companionsTable.gender})`, ['masculino', 'trans']),
        ),
      )
      .groupBy(sql`lower(${companionsTable.gender})`);
    const total = (g: string) => linhas.find((l) => l.genero === g)?.total ?? 0;
    return { masculino: total('masculino'), trans: total('trans') };
  },
  ['outros-generos-distrito'],
  { revalidate: 1800, tags: ['companions', 'companions-filter'] },
);

/**
 * Quantos perfis masculinos e trans estão no ar no país todo. A página
 * principal abre o catálogo em feminino; com isto mostra que há mais.
 */
export const getOutrosGenerosNoPais = unstable_cache(
  async (): Promise<{ masculino: number; trans: number }> => {
    const linhas = await db
      .select({
        genero: sql<string>`lower(${companionsTable.gender})`,
        total: sql<number>`count(*)::int`,
      })
      .from(companionsTable)
      .where(
        and(
          eq(companionsTable.verified, true),
          eq(companionsTable.paused, false),
          inArray(sql`lower(${companionsTable.gender})`, ['masculino', 'trans']),
        ),
      )
      .groupBy(sql`lower(${companionsTable.gender})`);
    const total = (g: string) => linhas.find((l) => l.genero === g)?.total ?? 0;
    return { masculino: total('masculino'), trans: total('trans') };
  },
  ['outros-generos-pais'],
  { revalidate: 1800, tags: ['companions', 'companions-filter'] },
);

export type TotaisDistrito = { todos: number; feminino: number };

/**
 * Quantos perfis estão no ar em cada distrito, por slug: todos os géneros (a
 * lista de distritos da página principal) e só os femininos (a frase de
 * abertura do distrito, que abre em feminino). Distritos sem perfis não
 * aparecem no objecto.
 */
export const getTotaisPorDistrito = unstable_cache(
  async (): Promise<Record<string, TotaisDistrito>> => {
    // Cada perfil conta no distrito dele e, durante uma viagem dentro de
    // Portugal, também no distrito de destino (onde aparece na lista).
    const linhas = await db.execute<{ slug: string; todos: number; feminino: number }>(sql`
      select slug,
        count(distinct id)::int as todos,
        count(distinct id) filter (where genero = 'feminino')::int as feminino
      from (
        select c.id, ci.slug, lower(c.gender) as genero
        from companions c join cities ci on ci.id = c.location_id
        where c.verified and not c.paused
        union
        select c.id, ci.slug, lower(c.gender)
        from companions c
        join viagens v on v.companion_id = c.id
        join cities ci on ci.id = v.destino_city_id
        where c.verified and not c.paused
          and (now() at time zone 'Europe/Lisbon')::date between v.inicio and v.fim
      ) perfis
      group by slug`);
    return Object.fromEntries(
      Array.from(linhas).map((l) => [l.slug, { todos: Number(l.todos), feminino: Number(l.feminino) }]),
    );
  },
  // Chave nova com o formato novo: a antiga guardava só um número por distrito.
  ['totais-por-distrito-genero'],
  { revalidate: 1800, tags: ['companions', 'companions-filter'] },
);

function selecionar() {
  return db
    .select({
      id: companionsTable.id,
      name: companionsTable.name,
      age: companionsTable.age,
      gender: companionsTable.gender,
      price: companionsTable.price,
      identityVerified: companionsTable.identity_verified,
      city: citiesTable.city,
      citySlug: citiesTable.slug,
      planType: sql<string>`CASE WHEN ${companionsTable.ad_expiration_date} > NOW() THEN ${companionsTable.plan_type} ELSE 'free' END`,
      rating: sql<string | null>`(SELECT avg(r.rating) FROM ${reviewsTable} r WHERE r.companion_id = ${companionsTable.id})`,
      reviewCount: sql<number>`(SELECT count(*)::int FROM ${reviewsTable} r WHERE r.companion_id = ${companionsTable.id})`,
      viagem: viagemAtual,
    })
    .from(companionsTable)
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
    .innerJoin(characteristicsTable, eq(characteristicsTable.companion_id, companionsTable.id));
}

type Linha = Awaited<ReturnType<typeof selecionar>>[number];

/**
 * Junta as fotos que podem abrir o cartão (com o enquadramento escolhido em
 * cada uma) e o número de fotos. A que aparece é sorteada em sortearCapas.
 */
async function completar(linhas: Linha[]): Promise<PerfilEmCache[]> {
  const ids = linhas.map((l) => l.id);
  const fotos = ids.length
    ? await db
        .select({
          companionId: imagesTable.companionId,
          url: imagesTable.public_url,
          focalX: imagesTable.focal_x,
          focalY: imagesTable.focal_y,
          zoom: imagesTable.zoom,
        })
        .from(imagesTable)
        .where(
          and(
            inArray(imagesTable.companionId, ids),
            eq(imagesTable.pending_approval, false),
            eq(imagesTable.is_verification_video, false),
            // O número de fotos do cartão é o que o plano deixa mostrar.
            fotoDentroDoPlano,
          ),
        )
        .orderBy(asc(imagesTable.position), asc(imagesTable.id))
    : [];

  const porPerfil = new Map<number, typeof fotos>();
  for (const f of fotos) {
    // Vídeos não servem de capa num cartão.
    if (/\.(mp4|webm|ogg|mov)$/i.test(f.url)) continue;
    const lista = porPerfil.get(f.companionId) ?? [];
    lista.push(f);
    porPerfil.set(f.companionId, lista);
  }

  return linhas.map((l) => {
    const lista = porPerfil.get(l.id) ?? [];
    return {
      ...l,
      rating: l.rating === null ? null : Math.round(Number(l.rating) * 10) / 10,
      fotos: lista.map((f) => ({
        url: f.url,
        focalX: f.focalX ?? 50,
        focalY: f.focalY ?? 50,
        zoom: f.zoom ?? 100,
      })),
      photoCount: lista.length,
    };
  });
}