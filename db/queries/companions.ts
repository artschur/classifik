"use server";

import { TAMANHO_LISTA } from "@/lib/listagem";

import {
  companionsTable,
  characteristicsTable,
  citiesTable,
  NewCompanion,
  neighborhoodsTable,
  imagesTable,
  reviewsTable,
  blockedUsersTable,
  documentsTable,
  companionPendingEditsTable,
  audioRecordingsTable,
} from "../schema";
import { db } from "..";
import {
  caracteristicasParaBase,
  caracteristicasVazias,
  esquemasRegisto,
  type CompletarPerfilInput,
  type RegisterCompanionFormValues,
} from "@/lib/registo-schema";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { after } from "next/server";
import { avisarIndexNow } from "@/lib/indexnow";
import { isAdmin } from "@/components/header";
import {
  upsertContactInRD,
  tagCompanionInRD,
  sendConversionEventToRD,
  sendConversionEventWithReason,
  RD_CONVERSION_APROVADA,
  RD_CONVERSION_APROVADA_SEM_VERIFICACAO,
  RD_CONVERSION_RECUSADA,
  RD_CONVERSION_SELO_CONCEDIDO,
} from "@/lib/rd-station";
import { ZodError } from "zod";
import { getLocale } from "@/lib/locale.server";
import type { Locale } from "@/lib/i18n";
import {
  CompanionFiltered,
  CompanionPreview,
  DocumentoCartao,
  FilterTypesCompanions,
  Media,
  PendingChange,
} from "../../types/types";
import {
  eq,
  and,
  gte,
  lte,
  desc,
  asc,
  SQL,
  inArray,
  or,
  ilike,
  isNotNull,
  isNull,
} from "drizzle-orm";
import { sql } from "drizzle-orm";
import { getEmail } from "./userActions";
import { garantirTraducao, gravarTraducaoRevista } from "@/lib/traducao-perfis";
import {
  approvePendingImages,
  discardPendingImages,
  getImagesByAuthId,
} from "./images";
import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import { PlanType } from "./kv";
import { signDocumentUrls } from "@/lib/supabase-admin";
import { deleteAllDocumentsFromCompanion } from "@/app/actions/document-verification";
import {
  estadoVerificacao,
  resumoDocumentos,
  resumoDocumentosPorCompanion,
  temDocumentosPendentes,
  verificacaoCompletaPendente,
} from "./verificacao";
import { approvePendingAudio, discardPendingAudio } from "./audio";
import {
  cancelarSubscricoesNaStripe,
  retomarCobrancaNaStripe,
  suspenderCobrancaNaStripe,
  temCobrancaSuspensa,
  type MotivoSuspensao,
} from "./subscriptions";
import { resolveNeighborhoodId } from "./neighborhoods";
import { fotoDentroDoPlano } from "./limite-fotos-sql";
import { sugarDoDiaAtual } from "./sugar-do-dia";
import { disponivelAgora, noDistrito, noDistritoPorSlug, viagemAtual } from "./viagens-sql";
import { registarIndicacao } from "./indicacoes";
import { COOKIE_INDICACAO } from "@/lib/indicacoes";
import { cookies } from "next/headers";
import { rodarFotos, urlDaFoto } from "@/lib/foto-rotativa";
import { isImportedAuthId } from "@/lib/imported-profiles";
import { TODOS_OS_DISTRITOS } from "@/lib/districts";
import { registarConsentimentoAoPublicar } from "./consent";

/** Sem distrito (null), serve a listagem geral em /companions. */
function buildCompanionConditions(
  cityId: number | null,
  filters?: FilterTypesCompanions,
): SQL[] {
  const conditions: SQL[] = [
    eq(companionsTable.verified, true),
    eq(companionsTable.paused, false),
  ];
  // O distrito dela, ou o distrito para onde está de viagem hoje.
  if (cityId !== null) conditions.push(noDistrito(cityId));
  if (filters?.disponivel === "agora") conditions.push(disponivelAgora);

  if (filters?.search) {
    conditions.push(
      sql`LOWER(${companionsTable.name}) LIKE LOWER(${"%" + filters.search + "%"})`,
    );
  }

  if (filters?.price) {
    const [minPrice, maxPrice] = filters.price.split("-").map(Number);
    if (minPrice && maxPrice) {
      conditions.push(
        sql`${gte(companionsTable.price, minPrice)} and ${lte(companionsTable.price, maxPrice)}`,
      );
    }
  }

  if (filters?.gender) {
    const genderValue = filters.gender.toLowerCase();

    if (
      genderValue === "feminino" ||
      genderValue === "masculino" ||
      genderValue === "trans"
    ) {
      conditions.push(ilike(companionsTable.gender, genderValue));
    }
  }
  if (filters?.age) {
    const [minAge, maxAge] = filters.age.split("-").map(Number);
    if (minAge && maxAge) {
      conditions.push(
        sql`${gte(companionsTable.age, minAge)} and ${lte(companionsTable.age, maxAge)}`,
      );
    }
  }

  return conditions;
}

function buildCharacteristicConditions(filters?: FilterTypesCompanions): SQL[] {
  const conditions: SQL[] = [];

  if (filters?.height) {
    const [minHeight, maxHeight] = filters.height.split("-").map(Number);
    if (minHeight && maxHeight) {
      conditions.push(
        sql`${gte(characteristicsTable.height, (minHeight / 100).toString())} and ${lte(
          characteristicsTable.height,
          (maxHeight / 100).toString(),
        )}`,
      );
    }
  }

  if (filters?.weight) {
    const [minWeight, maxWeight] = filters.weight.split("-").map(Number);
    if (minWeight && maxWeight) {
      conditions.push(
        sql`${gte(characteristicsTable.weight, minWeight.toString())} and ${lte(
          characteristicsTable.weight,
          maxWeight.toString(),
        )}`,
      );
    }
  }

  if (filters?.hairColor) {
    const hairColors = filters.hairColor
      .split(",")
      .map((color) => color.trim().toLowerCase());
    conditions.push(
      inArray(sql`LOWER(${characteristicsTable.hair_color})`, hairColors),
    );
  }

  if (filters?.silicone)
    conditions.push(eq(characteristicsTable.silicone, true));
  if (filters?.tattoos) conditions.push(eq(characteristicsTable.tattoos, true));
  if (filters?.smoker) conditions.push(eq(characteristicsTable.smoker, true));

  return conditions;
}
function buildSortConditions(filters?: FilterTypesCompanions): SQL[] {
  const sortConditions: SQL[] = [];

  sortConditions.push(
    desc(
      sql`CASE
        WHEN ${companionsTable.has_active_ad} = true AND
             ${companionsTable.ad_expiration_date} > NOW()
        THEN 1
        ELSE 0
      END`,
    ),
  );

  if (filters?.sort) {
    switch (filters.sort) {
      // Sem preço (perfis por completar) vão sempre para o fim: por omissão o
      // Postgres põe os vazios primeiro na ordem descendente.
      case "price-asc":
        sortConditions.push(sql`${companionsTable.price} asc nulls last`);
        break;
      case "price-desc":
        sortConditions.push(sql`${companionsTable.price} desc nulls last`);
        break;
    }
  }

  return sortConditions;
}
// Function to get city ID from slug
async function getCityIdFromSlug(citySlug: string): Promise<number | null> {
  const [cityRow] = await db
    .select({ id: citiesTable.id })
    .from(citiesTable)
    .where(eq(citiesTable.slug, citySlug))
    .limit(1);

  return cityRow ? cityRow.id : null;
}

// Function to fetch companion images
async function getCompanionImages(
  companionIds: number[],
): Promise<Map<string, Media[]>> {
  if (companionIds.length === 0) return new Map();

  const images = await db
    .select({
      companionId: imagesTable.companionId,
      public_url: imagesTable.public_url,
      focal_x: imagesTable.focal_x,
      focal_y: imagesTable.focal_y,
      zoom: imagesTable.zoom,
    })
    .from(imagesTable)
    .where(
      and(
        inArray(imagesTable.companionId, companionIds),
        // Fotos de uma edição por rever não entram nas listagens: o que está
        // no ar continua a ser o conjunto aprovado.
        eq(imagesTable.pending_approval, false),
        // Só as que o plano deixa mostrar; as outras voltam com o plano.
        fotoDentroDoPlano,
      ),
    )
    .orderBy(asc(imagesTable.position), asc(imagesTable.id));

  return images.reduce((acc, img) => {
    if (!acc.has(img.companionId.toString())) {
      acc.set(img.companionId.toString(), []);
    }
    acc.get(img.companionId.toString())!.push({
      publicUrl: img.public_url,
      focalX: img.focal_x,
      focalY: img.focal_y,
      zoom: img.zoom,
    });
    return acc;
  }, new Map<string, Media[]>());
}

// Function to build the base companions query
function buildCompanionsQuery(
  cityId: number | null,
  companionConditions: SQL[],
  characteristicConditions: SQL[],
  sortConditions: SQL[],
) {
  const allConditions = [
    ...companionConditions,
    ...characteristicConditions,
  ].filter(Boolean);

  return db
    .select({
      companion: {
        id: companionsTable.id,
        name: companionsTable.name,
        shortDescription: companionsTable.shortDescription,
        shortDescriptionEn: companionsTable.shortDescriptionEn,
        price: companionsTable.price,
        age: companionsTable.age,
        verified: companionsTable.verified,
        identityVerified: companionsTable.identity_verified,
        gender: companionsTable.gender,
        hasActiveAd: sql<boolean>`CASE WHEN ${companionsTable.ad_expiration_date} > NOW() THEN ${companionsTable.has_active_ad} ELSE false END`.as('hasActiveAd'),
        planType: sql<string>`CASE WHEN ${companionsTable.ad_expiration_date} > NOW() THEN ${companionsTable.plan_type} ELSE 'free' END`.as('planType'),
      },
      city: {
        name: citiesTable.city,
      },
      viagem: viagemAtual,
      characteristics: {
        weight: characteristicsTable.weight,
        height: characteristicsTable.height,
        ethnicity: characteristicsTable.ethnicity,
        eye_color: characteristicsTable.eye_color,
        hair_color: characteristicsTable.hair_color,
        silicone: characteristicsTable.silicone,
        tattoos: characteristicsTable.tattoos,
        piercings: characteristicsTable.piercings,
        smoker: characteristicsTable.smoker,
      },
    })
    .from(companionsTable)
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
    .innerJoin(
      characteristicsTable,
      eq(characteristicsTable.companion_id, companionsTable.id),
    )
    .where(and(...allConditions))
    .orderBy(
      ...(sortConditions
        ? sortConditions
        : [
          desc(
            sql`CASE
              WHEN ${companionsTable.has_active_ad} = true AND
                   ${companionsTable.ad_expiration_date} > NOW()
              THEN 1
              ELSE 0
            END`,
          ),
          desc(
            sql`CASE
                WHEN ${companionsTable.plan_type} = 'vip' THEN 3
                WHEN ${companionsTable.plan_type} = 'plus' THEN 2
                WHEN ${companionsTable.plan_type} = 'classic' THEN 1
                ELSE 0
              END`,
          ),
          desc(companionsTable.id),
        ]),
    );
}

export async function getDoDiaCompanion() {
  // Quem está em destaque: a compra da vez na fila, ou a reserva do admin
  // quando a fila está vazia (db/queries/sugar-do-dia.ts).
  const destaque = await sugarDoDiaAtual();
  if (!destaque) return null;

  const results = await db
    .select({
      id: companionsTable.id,
      name: companionsTable.name,
      age: companionsTable.age,
      price: companionsTable.price,
      shortDescription: companionsTable.shortDescription,
      shortDescriptionEn: companionsTable.shortDescriptionEn,
      verified: companionsTable.verified,
      identityVerified: companionsTable.identity_verified,
      city: citiesTable.city,
      imageUrl: imagesTable.public_url,
      focalX: imagesTable.focal_x,
      focalY: imagesTable.focal_y,
      zoom: imagesTable.zoom,
    })
    .from(companionsTable)
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
    .leftJoin(
      imagesTable,
      and(
        eq(imagesTable.companionId, companionsTable.id),
        eq(imagesTable.is_verification_video, false),
      ),
    )
    .where(
      and(
        eq(companionsTable.id, destaque.companionId),
        eq(companionsTable.verified, true),
        eq(companionsTable.paused, false),
      ),
    )
    // Com o limit(1) sobre o join, sem ordenar saía uma foto qualquer do
    // perfil em vez da capa escolhida.
    .orderBy(asc(imagesTable.position), asc(imagesTable.id))
    .limit(1);

  if (!results.length) return null;
  const row = results[0];
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    price: row.price,
    shortDescription: row.shortDescription,
    shortDescriptionEn: row.shortDescriptionEn,
    verified: row.verified,
    identityVerified: row.identityVerified,
    city: row.city,
    imageUrl: row.imageUrl,
    focalX: row.focalX,
    focalY: row.focalY,
    zoom: row.zoom,
  };
}

export async function getRandomCompanions(
  plans?: PlanType[],
  citySlug?: string,
): Promise<CompanionPreview[]> {
  const conditions: SQL[] = [
    eq(companionsTable.verified, true),
    eq(companionsTable.paused, false),
  ];
  if (plans) {
    conditions.push(inArray(companionsTable.plan_type, plans!));
    // Sem isto, uma sugar cujo plano VIP/Plus já expirou continuava a
    // aparecer no carrossel "VIP" para sempre, porque o plan_type gravado só
    // é actualizado quando um webhook de assinatura chega, e compras avulsas
    // nunca disparam esse evento.
    conditions.push(sql`${companionsTable.ad_expiration_date} > NOW()`);
  }
  if (citySlug) {
    // O distrito dela, ou o distrito para onde está de viagem hoje.
    conditions.push(noDistritoPorSlug(citySlug));
  }

  const planTypeOrder = sql`
    CASE
      WHEN ${companionsTable.ad_expiration_date} <= NOW() THEN 1
      WHEN ${companionsTable.plan_type} = 'free' THEN 1
      WHEN ${companionsTable.plan_type} = 'classic' THEN 2
      WHEN ${companionsTable.plan_type} = 'plus' THEN 3
      WHEN ${companionsTable.plan_type} = 'vip' THEN 4
      ELSE 0
    END DESC
  `;

  const results = await db
    .select({
      id: companionsTable.id,
      name: companionsTable.name,
      age: companionsTable.age,
      price: companionsTable.price,
      city: citiesTable.city,
      planType: sql<string>`CASE WHEN ${companionsTable.ad_expiration_date} > NOW() THEN ${companionsTable.plan_type} ELSE 'free' END`.as('planType'),
    })
    .from(companionsTable)
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
    .where(and(...conditions))
    .orderBy(planTypeOrder, sql`RANDOM()`, companionsTable.id)
    .limit(10);

  // As fotos vêm à parte (as aprovadas e dentro do plano), e a que abre o
  // cartão é sorteada a cada pedido (lib/foto-rotativa.ts). Antes era sempre
  // a primeira da ordem escolhida pela anunciante.
  const fotos = await getCompanionImages(results.map((r) => r.id));

  return results.map((row) => {
    const sorteadas = rodarFotos(fotos.get(String(row.id)) ?? [], urlDaFoto);
    return {
      id: row.id,
      name: row.name,
      age: row.age,
      price: row.price,
      city: row.city,
      // O carrossel só mostra uma foto: vai só a sorteada.
      images: sorteadas.slice(0, 1),
      planType: row.planType,
    };
  });
}

/**
 * Perfis no ar, só o que o mapa do site precisa: o identificador e a data da
 * última alteração. Sem cache de longa duração de propósito — o mapa existe
 * para o buscador saber que há uma acompanhante nova, e servir-lhe uma lista
 * de há meia hora atrasa justamente aquilo que ele vem buscar.
 */
export async function getSitemapCompanions(): Promise<
  { id: number; updatedAt: Date | null; }[]
> {
  return db
    .select({
      id: companionsTable.id,
      updatedAt: companionsTable.updated_at,
    })
    .from(companionsTable)
    .where(
      and(eq(companionsTable.verified, true), eq(companionsTable.paused, false)),
    )
    .orderBy(asc(companionsTable.id));
}

/**
 * Distrito de um perfil (nome na base e slug), para o título, o breadcrumb e
 * os dados estruturados da página do perfil.
 *
 * O título só com o nome repetia-se entre perfis com o mesmo nome (duas
 * "Bianca" tinham exactamente o mesmo título) e não dizia ao buscador onde a
 * acompanhante está. O slug serve para ligar o perfil de volta à página do
 * distrito. Devolve null se o perfil não tiver distrito.
 */
export async function getCompanionDistrict(
  companionId: number,
): Promise<{ city: string; slug: string } | null> {
  const [row] = await db
    .select({ city: citiesTable.city, slug: citiesTable.slug })
    .from(companionsTable)
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
    .where(eq(companionsTable.id, companionId))
    .limit(1);

  return row ?? null;
}

/**
 * Todas as acompanhantes no ar, para a listagem geral em /companions.
 *
 * Existe porque o buscador não encontrava caminho nenhum até aos perfis: a
 * lista dos distritos é desenhada no navegador, por isso o código que o
 * servidor entrega não tem uma única ligação para /companions/<id>. Esta
 * consulta alimenta uma página desenhada no servidor, com as ligações já no
 * HTML e paginação por endereço.
 *
 * A ordem termina no id de propósito: sem desempate estável, a mesma
 * acompanhante podia aparecer em duas páginas ou em nenhuma.
 */
export const getAllActiveCompanions = unstable_cache(
  async (
    page: number,
    pageSize: number,
    // Os mesmos filtros, ordenação e procura por nome das páginas de distrito.
    filters?: FilterTypesCompanions,
  ): Promise<{ companions: CompanionPreview[]; total: number; }> => {
    // Até ao limite que a página usa: o tamanho vem também do navegador.
    pageSize = Math.min(Math.max(1, Math.floor(pageSize) || 24), 48);
    const offset = (page - 1) * pageSize;

    // left join: um perfil sem linha de características continua na lista
    // enquanto não houver filtro de características.
    const onde = and(
      ...buildCompanionConditions(null, filters),
      ...buildCharacteristicConditions(filters),
    );
    const ordemPreco =
      filters?.sort === "price-asc"
        ? [sql`${companionsTable.price} asc nulls last`]
        : filters?.sort === "price-desc"
          ? [sql`${companionsTable.price} desc nulls last`]
          : [];

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(companionsTable)
      .leftJoin(characteristicsTable, eq(characteristicsTable.companion_id, companionsTable.id))
      .where(onde);

    if (total === 0) return { companions: [], total: 0 };

    const rows = await db
      .select({
        id: companionsTable.id,
        name: companionsTable.name,
        age: companionsTable.age,
        price: companionsTable.price,
        shortDescription: companionsTable.shortDescription,
        city: citiesTable.city,
        planType: sql<string>`CASE WHEN ${companionsTable.ad_expiration_date} > NOW() THEN ${companionsTable.plan_type} ELSE 'free' END`.as(
          'planType',
        ),
        planRank: sql<number>`CASE
          WHEN ${companionsTable.ad_expiration_date} <= NOW() OR ${companionsTable.ad_expiration_date} IS NULL THEN 3
          WHEN ${companionsTable.plan_type} = 'vip' THEN 0
          WHEN ${companionsTable.plan_type} = 'plus' THEN 1
          WHEN ${companionsTable.plan_type} = 'classic' THEN 2
          ELSE 3 END`.as('planRank'),
      })
      .from(companionsTable)
      .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
      .leftJoin(characteristicsTable, eq(characteristicsTable.companion_id, companionsTable.id))
      .where(onde)
      .orderBy(sql`"planRank" asc`, ...ordemPreco, asc(companionsTable.id))
      .limit(pageSize)
      .offset(offset);

    if (rows.length === 0) return { companions: [], total };

    const imagesMap = await getCompanionImages(rows.map((r) => r.id));

    return {
      companions: rows.map((row) => ({
        id: row.id,
        name: row.name,
        age: row.age,
        price: row.price,
        shortDescription: row.shortDescription,
        city: row.city,
        planType: row.planType,
        images: imagesMap.get(String(row.id)) || [],
      })) as unknown as CompanionPreview[],
      total,
    };
  },
  ["companions-all"],
  { revalidate: 1800, tags: ["companions", "companions-filter"] },
);

const listaFiltradaEmCache = unstable_cache(
  async (
    citySlug: string,
    page: number,
    filters?: FilterTypesCompanions,
  ): Promise<CompanionFiltered[]> => {
    const pageSize = TAMANHO_LISTA;
    const offset = (page - 1) * pageSize;

    // "portugal" é a listagem geral (/companions): todos os distritos.
    const cityId =
      citySlug === TODOS_OS_DISTRITOS ? null : await getCityIdFromSlug(citySlug);
    // Slug que não é distrito nenhum: lista vazia, como antes.
    if (cityId === null && citySlug !== TODOS_OS_DISTRITOS) return [];

    // Build query conditions
    const companionConditions = buildCompanionConditions(cityId, filters);
    const characteristicConditions = buildCharacteristicConditions(filters);
    const sortConditions = buildSortConditions(filters);

    // Create the base query
    const query = buildCompanionsQuery(
      cityId,
      companionConditions,
      characteristicConditions,
      sortConditions,
    );

    // Execute the paginated query to get companions
    const results = await query.limit(pageSize).offset(offset);
    if (results.length === 0) return [];

    // Get companion IDs for fetching related data
    const companionIds = results.map((r) => r.companion.id);

    // Fetch images in parallel with any other potential data fetches
    const imagesMap = await getCompanionImages(companionIds);

    // Map the results to the expected output format
    const planOrder: Record<string, number> = {
      vip: 0,
      plus: 1,
      classic: 2,
      free: 3,
    };
    const output = results
      .map(({ companion, city, characteristics, viagem }) => ({
        ...companion,
        city: city.name,
        viagem: viagem ?? null,
        weight: characteristics.weight,
        height: characteristics.height,
        eyeColor: characteristics.eye_color,
        hairColor: characteristics.hair_color,
        silicone: characteristics.silicone,
        tattoos: characteristics.tattoos,
        piercings: characteristics.piercings,
        smoker: characteristics.smoker,
        ethinicity: characteristics.ethnicity,
        planType: companion.planType,
        images: imagesMap.get(String(companion.id)) || [],
      }))
      .sort((a, b) => {
        const aPlan = (a.planType || "").toLowerCase();
        const bPlan = (b.planType || "").toLowerCase();
        return (planOrder[aPlan] ?? 999) - (planOrder[bPlan] ?? 999);
      });
    return output;
  },
  // A chave mudou com o tamanho da leva (9 para 12): com a antiga, a página 1
  // guardada em cache com 9 perfis e a página 2 já calculada com 12 deixavam
  // perfis de fora durante meia hora depois do deploy.
  ["companions-filter-12"],
  {
    revalidate: 1800,
    tags: ["companions", "companions-filter"],
  },
);

/**
 * Listagem dos distritos e de /companions. A consulta fica em cache meia
 * hora; a foto que abre cada cartão é sorteada a cada pedido, fora da cache
 * (lib/foto-rotativa.ts).
 */
export async function getCompanionsToFilter(
  citySlug: string,
  page: number,
  filters?: FilterTypesCompanions,
): Promise<CompanionFiltered[]> {
  const lista = await listaFiltradaEmCache(citySlug, page, filters);
  return lista.map((c) => ({ ...c, images: rodarFotos(c.images, urlDaFoto) }));
}

/** Mensagens que o registo e a edição do perfil mostram a quem preenche. */
const MENSAGENS_PERFIL = {
  pt: {
    sessaoExpirada: "Sessão expirada. Entre outra vez.",
    dadosInvalidos: "Dados inválidos",
    semEmail: "A conta não tem email associado.",
    perfilNaoEncontrado: "Perfil não encontrado",
  },
  en: {
    sessaoExpirada: "Your session has expired. Please sign in again.",
    dadosInvalidos: "Invalid data",
    semEmail: "Your account has no email address.",
    perfilNaoEncontrado: "Profile not found",
  },
} as const;

/** A primeira mensagem de um erro de validação, para mostrar a quem preenche. */
function mensagemDeValidacao(error: unknown, locale: Locale = "pt"): string | null {
  return error instanceof ZodError
    ? (error.issues[0]?.message ?? MENSAGENS_PERFIL[locale].dadosInvalidos)
    : null;
}

/**
 * Cria o perfil no primeiro upload de foto (passo 3 do registo), já na fila do
 * admin. Leva só os passos 1 e 2: o resto (passo 5) é opcional e vem depois.
 *
 * A conta e o email saem da sessão, nunca do pedido: este ficheiro é 'use
 * server', e com os dois como parâmetros dava para criar um perfil em nome de
 * outra conta.
 */
export async function registerCompanion(companionData: RegisterCompanionFormValues) {
  const locale = await getLocale();
  const m = MENSAGENS_PERFIL[locale];
  const { userId: clerkId, sessionClaims } = await auth();
  if (!clerkId) {
    throw new Error(m.sessaoExpirada);
  }

  let dados;
  try {
    dados = esquemasRegisto(locale).registoNovoSchema.parse(companionData);
  } catch (error) {
    throw new Error(mensagemDeValidacao(error, locale) ?? m.dadosInvalidos);
  }

  let email = sessionClaims?.email;
  if (!email) {
    const cc = await clerkClient();
    const user = await cc.users.getUser(clerkId);
    email =
      user.emailAddresses?.find((e) => e.id === user.primaryEmailAddressId)?.emailAddress ??
      user.emailAddresses?.[0]?.emailAddress;
  }
  if (!email) {
    throw new Error(m.semEmail);
  }

  try {
    const agora = new Date();
    const newCompanion = await db.transaction(async (tx) => {
      const neighborhoodId = await resolveNeighborhoodId(
        tx as unknown as typeof db,
        dados.neighborhood,
        dados.city,
      );

      const [companion] = await tx
        .insert(companionsTable)
        .values({
          auth_id: clerkId,
          name: dados.name,
          email,
          phone: dados.phoneNumber,
          description: dados.description,
          price: dados.price,
          age: dados.age,
          gender: dados.gender,
          city_id: dados.city,
          neighborhood_id: neighborhoodId,
          meets_at_hotel: dados.meets_at_hotel,
          meets_at_own_place: dados.meets_at_own_place,
          // Entra logo na fila do admin, com ou sem verificação.
          submitted_at: agora,
          terms_accepted_at: agora,
        })
        .returning({ id: companionsTable.id });

      // A linha fica vazia até ao passo 5, mas tem de existir: as listagens
      // e a fila juntam-se a esta tabela.
      await tx.insert(characteristicsTable).values({ companion_id: companion.id });

      return companion;
    });

    // Chegou pelo link de indicação de outra anunciante: fica registado (a
    // recompensa de quem indicou só vem quando ela pagar um plano). Uma falha aqui não estraga o registo.
    try {
      const codigo = (await cookies()).get(COOKIE_INDICACAO)?.value;
      await registarIndicacao({ codigo, indicadaAuthId: clerkId, indicadaCompanionId: newCompanion.id });
    } catch (error) {
      console.error("Não foi possível registar a indicação:", error);
    }

    // O contacto já foi para o RD quando ela passou a primeira etapa do
    // formulário, que é bem antes de chegar aqui. Repetir o envio neste ponto
    // era uma segunda chamada com exactamente os mesmos dados. Quem trata
    // disso, incluindo repetir se a primeira tentativa falhou, é o formulário
    // (syncRegistrationContact em components/formCompanionRegister.tsx).

    return JSON.parse(JSON.stringify(newCompanion));
  } catch (error) {
    console.error("Failed to register companion in DB:", error);
    // Re-throw a more specific error
    throw new Error(
      `Database operation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}

/**
 * Este ficheiro é 'use server': cada função exportada é chamável pelo
 * navegador. As que recebem o id de uma conta só respondem sobre a conta da
 * própria sessão, ou a um admin. As páginas passam sempre o id da sessão, por
 * isso não mudam; um pedido forjado com o id de outra pessoa é recusado.
 */
async function exigirPropriaContaOuAdmin(clerkId: string): Promise<void> {
  const { userId } = await auth();
  if (!userId || (userId !== clerkId && !isAdmin(userId))) {
    throw new Error("Não autorizado");
  }
}

/** O mesmo, para funções que recebem o id do perfil. */
async function exigirDonaDoPerfilOuAdmin(companionId: number): Promise<void> {
  const { userId } = await auth();
  if (!userId) throw new Error("Não autorizado");
  if (isAdmin(userId)) return;
  const [perfil] = await db
    .select({ authId: companionsTable.auth_id })
    .from(companionsTable)
    .where(eq(companionsTable.id, companionId))
    .limit(1);
  if (!perfil || perfil.authId !== userId) throw new Error("Não autorizado");
}

export async function getRelevantInfoAnalytics({
  clerkId,
}: {
  clerkId: string;
}) {
  await exigirPropriaContaOuAdmin(clerkId);
  const [companion] = await db
    .select({
      id: companionsTable.id,
      name: companionsTable.name,
      plan: sql<string>`CASE WHEN ${companionsTable.ad_expiration_date} > NOW() THEN ${companionsTable.plan_type} ELSE 'free' END`.as('plan'),
      stripeCustomerId: companionsTable.stripe_customer_id,
      isPaying: companionsTable.has_active_ad,
      paused: companionsTable.paused,
      interactions: sql<number>`COALESCE(CAST(COUNT(CASE WHEN ${reviewsTable.liked_by} IS NOT NULL THEN 1 END) AS INTEGER), 0)`,
      averageRating: sql<number>`COALESCE(avg(${reviewsTable.rating}), 0)`,
    })
    .from(companionsTable)
    .leftJoin(reviewsTable, eq(reviewsTable.companion_id, companionsTable.id))
    .where(eq(companionsTable.auth_id, clerkId))
    .groupBy(companionsTable.id, companionsTable.name) // Include name in GROUP BY
    .limit(1);

  if (!companion) {
    return {
      id: 0,
      name: "Usuário",
      paused: false,
      interactions: 0,
      averageRating: 0,
    };
  }

  return {
    id: companion.id,
    name: companion.name,
    plan: companion.plan,
    stripeCustomerId: companion.stripeCustomerId,
    isPaying: companion.isPaying,
    paused: companion.paused,
    interactions: companion.interactions,
    averageRating: Number(companion.averageRating).toFixed(1),
  };
}

export async function getCompanionNameByClerkId(
  clerkId: string,
): Promise<{ name: string; id: number }> {
  await exigirPropriaContaOuAdmin(clerkId);
  const [companion] = await db
    .select({
      name: companionsTable.name,
      id: companionsTable.id,
    })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, clerkId))
    .limit(1);
  if (!companion) {
    throw new Error("Companion not found");
  }
  return {
    name: companion.name,
    id: companion.id,
  };
}

export async function isUserACompanion(clerkId: string): Promise<boolean> {
  await exigirPropriaContaOuAdmin(clerkId);
  const companion = await db
    .select({ id: companionsTable.id })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, clerkId))
    .limit(1);

  return companion.length > 0;
}

export async function getCompanionByClerkId(
  clerkId: string,
): Promise<CompanionFiltered> {
  await exigirPropriaContaOuAdmin(clerkId);
  const query = db
    .select({
      id: companionsTable.id,
      name: companionsTable.name,
      shortDescription: companionsTable.shortDescription,
      price: companionsTable.price,
      age: companionsTable.age,
      ethinicity: characteristicsTable.ethnicity,
      city: citiesTable.city,
      weight: characteristicsTable.weight,
      height: characteristicsTable.height,
      eyeColor: characteristicsTable.eye_color,
      hairColor: characteristicsTable.hair_color,
      silicone: characteristicsTable.silicone,
      tattoos: characteristicsTable.tattoos,
      piercings: characteristicsTable.piercings,
      smoker: characteristicsTable.smoker,
      verified: companionsTable.verified,
      planType: sql<string>`CASE WHEN ${companionsTable.ad_expiration_date} > NOW() THEN ${companionsTable.plan_type} ELSE 'free' END`.as('planType'),
    })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, clerkId))
    .limit(1)
    .innerJoin(
      characteristicsTable,
      eq(characteristicsTable.companion_id, companionsTable.id),
    )
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id));

  const [response, images] = await Promise.all([
    query,
    getImagesByAuthId(clerkId),
  ]);

  return {
    ...response[0],
    images: images.map((image) => ({
      publicUrl: image.publicUrl,
      focalX: image.focalX,
      focalY: image.focalY,
      zoom: image.zoom,
    })),
  };
}

export async function getCompanionToEdit(
  clerkId: string,
): Promise<(RegisterCompanionFormValues & { companionId: number }) | null> {
  // Telefone, Instagram e o resto do formulário: só da própria conta.
  await exigirPropriaContaOuAdmin(clerkId);
  // Fetch companion base data
  const [companion] = await db
    .select({
      companionId: companionsTable.id,
      name: companionsTable.name,
      shortDescription: companionsTable.shortDescription,
      phoneNumber: companionsTable.phone,
      instagramHandle: companionsTable.instagramHandle,
      description: companionsTable.description,
      price: companionsTable.price,
      age: companionsTable.age,
      gender: companionsTable.gender,
      gender_identity: companionsTable.gender_identity,
      languages: companionsTable.languages,
      city: companionsTable.city_id,
      neighborhoodId: companionsTable.neighborhood_id,
      meets_at_hotel: companionsTable.meets_at_hotel,
      meets_at_own_place: companionsTable.meets_at_own_place,
    })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, clerkId))
    .limit(1);

  if (!companion) return null;

  const [characteristics, cityInfo, neighborhood] = await Promise.all([
    db
      .select({
        weight: characteristicsTable.weight,
        height: characteristicsTable.height,
        ethnicity: characteristicsTable.ethnicity,
        eye_color: characteristicsTable.eye_color,
        hair_color: characteristicsTable.hair_color,
        hair_length: characteristicsTable.hair_length,
        shoe_size: characteristicsTable.shoe_size,
        silicone: characteristicsTable.silicone,
        tattoos: characteristicsTable.tattoos,
        piercings: characteristicsTable.piercings,
        smoker: characteristicsTable.smoker,
      })
      .from(characteristicsTable)
      .where(eq(characteristicsTable.companion_id, companion.companionId))
      .limit(1),

    db
      .select({
        state: citiesTable.state,
        country: citiesTable.country,
      })
      .from(citiesTable)
      .where(eq(citiesTable.id, companion.city))
      .limit(1),

    // Antes isto comparava o id do concelho com o id da companion, dois
    // números sem qualquer relação, por isso o campo voltava sempre vazio.
    companion.neighborhoodId
      ? db
        .select({
          neighborhood: neighborhoodsTable.neighborhood,
        })
        .from(neighborhoodsTable)
        .where(eq(neighborhoodsTable.id, companion.neighborhoodId))
        .limit(1)
      : Promise.resolve([]),
  ]);

  const row = {
    ...companion,
    ...characteristics[0],
    ...cityInfo[0],
    ...neighborhood[0],
  };

  if (!row) {
    return null;
  }

  // Se ela já guardou alterações que estão à espera de revisão, é isso que
  // tem de reaparecer no formulário. Mostrar a versão publicada dava a
  // sensação de que o que escreveu se tinha perdido.
  const [pendingEdit] = await db
    .select({ payload: companionPendingEditsTable.payload })
    .from(companionPendingEditsTable)
    .where(eq(companionPendingEditsTable.companion_id, companion.companionId))
    .limit(1);

  const published = {
    companionId: row.companionId,
    name: row.name ?? "",
    shortDescription: row.shortDescription ?? "",
    phoneNumber:
      row.phoneNumber && !row.phoneNumber.startsWith("+")
        ? `+${row.phoneNumber}`
        : (row.phoneNumber ?? ""),
    instagramHandle: row.instagramHandle ?? "",
    description: row.description ?? "",
    price: row.price ?? 0,
    age: row.age ?? 0,
    // Os perfis importados têm "feminino" em minúsculas; as opções do
    // formulário são "Feminino", "Masculino" e "Trans".
    gender:
      ({ feminino: "Feminino", masculino: "Masculino", trans: "Trans" } as Record<string, string>)[
        (row.gender ?? "").trim().toLowerCase()
      ] ?? row.gender ?? "",
    gender_identity: row.gender_identity ?? "",
    languages: row.languages ?? [],
    // As características são opcionais (passo 5): o que falta chega vazio ao
    // formulário, e não com um valor inventado que ficava gravado.
    weight: row.weight ? Number(row.weight) : undefined,
    height: row.height ? Number(row.height) : undefined,
    ethnicity: row.ethnicity ?? "",
    eye_color: row.eye_color ?? "",
    hair_color: row.hair_color ?? "",
    hair_length: row.hair_length ?? "",
    shoe_size: row.shoe_size ?? undefined,
    silicone: row.silicone ?? false,
    tattoos: row.tattoos ?? false,
    piercings: row.piercings ?? false,
    smoker: row.smoker ?? false,

    city: row.city ?? 1,
    state: row.state ?? "",
    country: row.country ?? "",
    neighborhood: row.neighborhood ?? "",
    meets_at_hotel: row.meets_at_hotel ?? false,
    meets_at_own_place: row.meets_at_own_place ?? false,
  };

  if (!pendingEdit) return published;

  return {
    ...published,
    ...(pendingEdit.payload as Partial<RegisterCompanionFormValues>),
    companionId: published.companionId,
  };
}

/**
 * Grava as características, com o que não foi preenchido a null. Se a linha
 * não existir (não devia, a criação do perfil já a insere), cria-a: sem ela o
 * perfil desaparecia das listagens, que se juntam a esta tabela.
 */
async function gravarCaracteristicas(
  executor: typeof db,
  companionId: number,
  data: Partial<CompletarPerfilInput>,
) {
  const valores = caracteristicasParaBase(data);
  const atualizadas = await executor
    .update(characteristicsTable)
    .set(valores)
    .where(eq(characteristicsTable.companion_id, companionId))
    .returning({ id: characteristicsTable.id });
  if (!atualizadas.length) {
    await executor.insert(characteristicsTable).values({ companion_id: companionId, ...valores });
  }
}

/**
 * Escreve mesmo os valores do formulário no perfil. É o caminho usado tanto
 * por quem ainda não foi aprovada (que não tem nada no ar a proteger) como
 * pela aprovação de uma edição que esteve à espera.
 *
 * Não mexe no `verified` de propósito: quem decide isso é quem chama.
 */
async function applyCompanionFormValues(
  companionId: number,
  data: RegisterCompanionFormValues,
) {
  let email: string | undefined;

  await db.transaction(async (tx) => {
    const neighborhoodId = await resolveNeighborhoodId(
      tx as unknown as typeof db,
      data.neighborhood,
      data.city,
    );

    const [companion] = await tx
      .update(companionsTable)
      .set({
        name: data.name,
        phone: data.phoneNumber,
        shortDescription: data.shortDescription || null,
        description: data.description,
        instagramHandle: data.instagramHandle || null,
        price: data.price,
        age: data.age,
        gender: data.gender,
        gender_identity: data.gender_identity || null,
        languages: data.languages ?? [],
        city_id: data.city,
        neighborhood_id: neighborhoodId,
        meets_at_hotel: data.meets_at_hotel,
        meets_at_own_place: data.meets_at_own_place,
        updated_at: new Date(),
      } as NewCompanion)
      .where(eq(companionsTable.id, companionId))
      .returning({ email: companionsTable.email });

    email = companion?.email;

    await gravarCaracteristicas(tx as unknown as typeof db, companionId, data);
  });

  // Só depois de os valores serem mesmo os publicados é que o CRM é
  // actualizado: enquanto a edição está à espera, o nome e o telefone que
  // valem continuam a ser os aprovados.
  if (email) {
    await upsertContactInRD({ email, name: data.name, phone: data.phoneNumber });
  }
}

/**
 * Guarda uma edição de perfil.
 *
 * Quem já foi aprovada não sai do ar por editar: a proposta fica guardada à
 * parte e o site continua a mostrar a versão aprovada até um admin a rever.
 * Quem ainda não passou pela verificação grava directamente, porque não há
 * versão publicada nenhuma para proteger.
 */
export async function updateCompanionFromForm(
  data: RegisterCompanionFormValues,
): Promise<{ pendingReview: boolean; reenviado: boolean; }> {
  const locale = await getLocale();
  const m = MENSAGENS_PERFIL[locale];
  // A conta sai da sessão, nunca do pedido: o id da conta aparece no
  // endereço das fotos públicas, e com ele qualquer pessoa alterava o perfil
  // de outra (o telefone de um registo por aprovar, por exemplo).
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    throw new Error(m.sessaoExpirada);
  }

  let dados;
  try {
    dados = esquemasRegisto(locale).edicaoPerfilSchema.parse(data);
  } catch (error) {
    throw new Error(mensagemDeValidacao(error, locale) ?? m.dadosInvalidos);
  }

  const companion = await perfilDaSessao(clerkId, locale);

  if (!companion.verified) {
    await applyCompanionFormValues(companion.id, dados);
    const reenviado = await reenviarSeRecusado(companion);
    // Só ela (e o admin) vêem o perfil por aprovar, mas a pré-visualização
    // dela lê da cache.
    revalidateTag("companion", "max");
    return { pendingReview: false, reenviado };
  }

  await guardarEdicaoPendente(companion.id, dados);
  // Importada reivindicada e recusada (continua em pausa): corrigir devolve-a
  // à fila, como a qualquer registo recusado.
  const reenviado = await reenviarSeRecusado(companion);
  return { pendingReview: true, reenviado };
}

/**
 * Passo 5 do registo (e o separador equivalente da edição): descrição curta,
 * Instagram, identidade de género, línguas e características. Tudo opcional.
 *
 * Por aprovar, grava directo e o admin vê logo na fila. Já no ar, passa pela
 * revisão como qualquer outra edição: junta-se à que estiver à espera ou parte
 * do que está publicado.
 */
export async function saveCompletarPerfil(
  input: CompletarPerfilInput,
): Promise<{ pendingReview: boolean; }> {
  const locale = await getLocale();
  const m = MENSAGENS_PERFIL[locale];
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    throw new Error(m.sessaoExpirada);
  }

  let dados;
  try {
    dados = esquemasRegisto(locale).completarPerfilSchema.parse(input);
  } catch (error) {
    throw new Error(mensagemDeValidacao(error, locale) ?? m.dadosInvalidos);
  }

  const companion = await perfilDaSessao(clerkId, locale);

  if (!companion.verified) {
    await db.transaction(async (tx) => {
      await tx
        .update(companionsTable)
        .set({
          shortDescription: dados.shortDescription || null,
          instagramHandle: dados.instagramHandle || null,
          gender_identity: dados.gender_identity || null,
          languages: dados.languages,
          updated_at: new Date(),
        })
        .where(eq(companionsTable.id, companion.id));
      await gravarCaracteristicas(tx as unknown as typeof db, companion.id, dados);
    });
    await reenviarSeRecusado(companion);
    revalidateTag("companion", "max");
    return { pendingReview: false };
  }

  const atual = await getCompanionToEdit(clerkId);
  if (!atual) {
    throw new Error(m.perfilNaoEncontrado);
  }
  const { companionId: _id, ...publicado } = atual;
  await guardarEdicaoPendente(companion.id, { ...publicado, ...dados });
  await reenviarSeRecusado(companion);
  return { pendingReview: true };
}

/** O perfil de quem está com sessão iniciada, com o estado que as gravações precisam. */
async function perfilDaSessao(clerkId: string, locale: Locale) {
  const [companion] = await db
    .select({
      id: companionsTable.id,
      verified: companionsTable.verified,
      rejectedAt: companionsTable.rejected_at,
    })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, clerkId))
    .limit(1);

  if (!companion) {
    throw new Error(MENSAGENS_PERFIL[locale].perfilNaoEncontrado);
  }
  return companion;
}

/**
 * Um perfil recusado que ela corrige volta à fila do admin. O motivo antigo
 * fica gravado, para o admin saber porque foi recusado da última vez.
 */
async function reenviarSeRecusado(companion: { id: number; rejectedAt: Date | null; }) {
  if (!companion.rejectedAt) return false;
  await db
    .update(companionsTable)
    .set({ rejected_at: null, submitted_at: new Date(), updated_at: new Date() })
    .where(eq(companionsTable.id, companion.id));
  return true;
}

/**
 * Guarda a proposta de um perfil que já está no ar. Os campos vazios ficam a
 * null, e não de fora: sem isso, apagar um valor não aparecia como alteração
 * no ecrã do admin, embora fosse aplicado ao aprovar.
 */
async function guardarEdicaoPendente(
  companionId: number,
  dados: Partial<RegisterCompanionFormValues>,
) {
  const payload = JSON.parse(
    JSON.stringify(dados, (_chave, valor) => (valor === undefined ? null : valor)),
  ) as Record<string, unknown>;

  await db
    .insert(companionPendingEditsTable)
    .values({ companion_id: companionId, payload })
    .onConflictDoUpdate({
      target: companionPendingEditsTable.companion_id,
      set: { payload, updated_at: new Date() },
    });
}

/**
 * Perfis que já estavam aprovados antes da desverificação em massa e que, por
 * não terem documentos, ficariam invisíveis na fila e sem forma de voltarem ao
 * ar pela interface. Entram uma vez para poderem ser reaprovados, e a aprovação
 * tira-os da fila sozinha.
 *
 * A tabela é um artefacto temporário dessa operação, por isso a leitura é
 * tolerante: se ela for apagada, a lista fica vazia e volta a valer só a regra
 * normal de exigir documento.
 */
// Cópia de segurança antiga: só se lê, e não muda enquanto o servidor corre.
// Guardada 10 minutos para não custar uma ida à base de dados (~250 ms) a cada
// abertura do /verify.
let legacyApprovedCache: { ids: number[]; ate: number } | null = null;

async function getLegacyApprovedIds(): Promise<number[]> {
  if (legacyApprovedCache && legacyApprovedCache.ate > Date.now()) return legacyApprovedCache.ids;
  try {
    const rows = await db.execute<{ id: number; }>(
      sql`SELECT id FROM companions_verified_backup`,
    );
    const ids = Array.from(rows as Iterable<{ id: number; }>).map((row) =>
      Number(row.id),
    );
    legacyApprovedCache = { ids, ate: Date.now() + 10 * 60 * 1000 };
    return ids;
  } catch {
    return [];
  }
}

/** Campos comparados no ecrã de revisão, pela ordem em que são mostrados. */
const EDIT_DIFF_FIELDS: { key: keyof RegisterCompanionFormValues; label: string; }[] =
  [
    { key: "name", label: "Nome" },
    { key: "age", label: "Idade" },
    { key: "price", label: "Preço" },
    { key: "phoneNumber", label: "Telemóvel" },
    { key: "instagramHandle", label: "Instagram" },
    { key: "shortDescription", label: "Descrição curta" },
    { key: "description", label: "Descrição" },
    { key: "languages", label: "Línguas" },
    { key: "gender", label: "Género" },
    { key: "gender_identity", label: "Identidade de género" },
    { key: "weight", label: "Peso" },
    { key: "height", label: "Altura" },
    { key: "ethnicity", label: "Etnia" },
    { key: "eye_color", label: "Cor dos olhos" },
    { key: "hair_color", label: "Cor do cabelo" },
    { key: "hair_length", label: "Comprimento do cabelo" },
    { key: "shoe_size", label: "Número de calçado" },
    { key: "silicone", label: "Silicone" },
    { key: "tattoos", label: "Tatuagens" },
    { key: "piercings", label: "Piercings" },
    { key: "smoker", label: "Fumadora" },
    { key: "meets_at_hotel", label: "Atende em hotel" },
    { key: "meets_at_own_place", label: "Atende em local próprio" },
  ];

function describeValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "(vazio)";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  return String(value);
}

/**
 * Compara o que está publicado com o que foi proposto. Números passam pela
 * comparação numérica porque a base devolve-os como texto: sem isso, "1.70"
 * e 1.7 apareciam como uma alteração que ninguém fez.
 */
function sameValue(published: unknown, proposed: unknown): boolean {
  const isEmpty = (value: unknown) =>
    value === null || value === undefined || value === "";

  if (!isEmpty(published) && !isEmpty(proposed)) {
    const a = Number(published);
    const b = Number(proposed);
    if (!Number.isNaN(a) && !Number.isNaN(b)) return a === b;
  }

  return describeValue(published) === describeValue(proposed);
}

function diffPendingEdit(
  published: Record<string, unknown>,
  proposed: Record<string, unknown>,
): PendingChange[] {
  return EDIT_DIFF_FIELDS.filter(
    ({ key }) => key in proposed && !sameValue(published[key], proposed[key]),
  ).map(({ key, label }) => ({
    label,
    before: describeValue(published[key]),
    after: describeValue(proposed[key]),
  }));
}

/**
 * Os cartões do /verify. Sem argumentos, a fila de registos. Com
 * `companionIds` (a busca por telefone), o cartão completo desses perfis, em
 * qualquer estado: no ar, em pausa, recusados, por aprovar.
 */
export async function getUnverifiedCompanions(
  opcoes: { companionIds?: number[] } = {},
): Promise<(CompanionFiltered & { description: string })[]> {
  // A página /verify já só a chama para admins, mas este ficheiro é 'use
  // server' e a função leva consigo os vídeos de verificação: não pode
  // depender de quem a chama ter feito a verificação.
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    throw new Error("Não autorizado");
  }

  const idsPedidos = Array.isArray(opcoes.companionIds)
    ? opcoes.companionIds.filter((id) => Number.isInteger(id) && id > 0).slice(0, 50)
    : null;
  if (idsPedidos && idsPedidos.length === 0) return [];

  const legacyApprovedIds = idsPedidos ? [] : await getLegacyApprovedIds();

  let query = db
    .select({
      companion: {
        id: companionsTable.id,
        name: companionsTable.name,
        shortDescription: companionsTable.shortDescription,
        description: companionsTable.description,
        price: companionsTable.price,
        age: companionsTable.age,
        verified: companionsTable.verified,
        identityVerified: companionsTable.identity_verified,
        identityVerifiedMethod: companionsTable.identity_verified_method,
        phone: companionsTable.phone,
        planType: sql<string>`CASE WHEN ${companionsTable.ad_expiration_date} > NOW() THEN ${companionsTable.plan_type} ELSE 'free' END`.as('planType'),
      },
      city: {
        name: citiesTable.city,
      },
      characteristics: {
        weight: characteristicsTable.weight,
        height: characteristicsTable.height,
        ethnicity: characteristicsTable.ethnicity,
        eye_color: characteristicsTable.eye_color,
        hair_color: characteristicsTable.hair_color,
        silicone: characteristicsTable.silicone,
        tattoos: characteristicsTable.tattoos,
        piercings: characteristicsTable.piercings,
        smoker: characteristicsTable.smoker,
      },
      // Fica à parte do grupo `companion` porque esse é devolvido inteiro ao
      // ecrã: estes campos servem só para comparar com a edição proposta.
      publishedOnly: {
        phoneNumber: companionsTable.phone,
        instagramHandle: companionsTable.instagramHandle,
        gender: companionsTable.gender,
        gender_identity: companionsTable.gender_identity,
        languages: companionsTable.languages,
        meets_at_hotel: companionsTable.meets_at_hotel,
        meets_at_own_place: companionsTable.meets_at_own_place,
        hair_length: characteristicsTable.hair_length,
        shoe_size: characteristicsTable.shoe_size,
      },
      review: {
        sentToReviewAt: companionsTable.sent_to_review_at,
        submittedAt: companionsTable.submitted_at,
        createdAt: companionsTable.created_at,
        rejectionReason: companionsTable.rejection_reason,
        reivindicada: sql<boolean>`EXISTS (
          SELECT 1 FROM staging.candidatos s
          WHERE s.companion_id = ${companionsTable.id} AND s.status = 'reivindicado'
        )`,
      },
    })
    .from(companionsTable)
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
    // leftJoin: um perfil sem a linha de características não pode ficar
    // invisível ao admin. A criação do perfil insere-a sempre, mas a fila é o
    // último sítio onde um registo se pode perder em silêncio.
    .leftJoin(
      characteristicsTable,
      eq(characteristicsTable.companion_id, companionsTable.id),
    )
    .where(
      idsPedidos ? inArray(companionsTable.id, idsPedidos) : or(
        // Registo por aprovar, ainda sem nada publicado.
        and(
          eq(companionsTable.verified, false),
          // Recusados saem da fila (ficam no separador "Recusadas") até ela
          // corrigir o perfil.
          isNull(companionsTable.rejected_at),
          sql`EXISTS (
            SELECT 1 FROM ${imagesTable}
            WHERE ${imagesTable.companionId} = ${companionsTable.id}
          )`,
          // Entra logo que o perfil é criado (submitted_at), com ou sem
          // verificação. Os registos anteriores a essa regra só entram se
          // tiverem enviado documento, como antes; mais as excepções de
          // sempre: os que já estavam aprovados antes da desverificação em
          // massa e os que o admin devolveu à fila de propósito.
          or(
            isNotNull(companionsTable.submitted_at),
            sql`EXISTS (
              SELECT 1 FROM ${documentsTable}
              WHERE ${documentsTable.companionId} = ${companionsTable.id}
            )`,
            isNotNull(companionsTable.sent_to_review_at),
            legacyApprovedIds.length > 0
              ? inArray(companionsTable.id, legacyApprovedIds)
              : sql`false`,
          ),
        ),
        // No ar sem selo, com vídeo e documento à espera: entra para o admin
        // os ver, sem sair do site.
        and(
          eq(companionsTable.verified, true),
          eq(companionsTable.identity_verified, false),
          sql`EXISTS (
            SELECT 1 FROM ${documentsTable}
            WHERE ${documentsTable.companionId} = ${companionsTable.id}
              AND ${documentsTable.document_type} = 'verification_video'
              AND ${documentsTable.status} = 'pendente'
          )`,
          sql`EXISTS (
            SELECT 1 FROM ${documentsTable}
            WHERE ${documentsTable.companionId} = ${companionsTable.id}
              AND ${documentsTable.document_type} IN ('id_card', 'passport', 'drivers_license', 'selfie')
              AND ${documentsTable.status} = 'pendente'
          )`,
        ),
        // Perfil no ar com alterações por rever. Entra na fila sem sair do
        // site: o visitante continua a ver a versão aprovada.
        //
        // O `verified` aqui não é redundante. Sem ele, um perfil por aprovar
        // que tivesse um rascunho antigo entrava na fila por esta via, sem
        // passar pela exigência de documento, e aparecia como registo novo —
        // ou seja, com o botão de recusar a apagá-lo.
        and(
          eq(companionsTable.verified, true),
          // Só uma importada reivindicada e recusada tem isto no ar (em
          // pausa): fica nas "Recusadas" até ela corrigir e guardar.
          isNull(companionsTable.rejected_at),
          or(
            sql`EXISTS (
              SELECT 1 FROM ${companionPendingEditsTable}
              WHERE ${companionPendingEditsTable.companion_id} = ${companionsTable.id}
            )`,
            // Fotos novas contam como edição, mesmo sem texto nenhum mudado.
            sql`EXISTS (
              SELECT 1 FROM ${imagesTable}
              WHERE ${imagesTable.companionId} = ${companionsTable.id}
                AND ${imagesTable.pending_approval}
            )`,
            // E o mesmo para um áudio novo.
            sql`EXISTS (
              SELECT 1 FROM ${audioRecordingsTable}
              WHERE ${audioRecordingsTable.companionId} = ${companionsTable.id}
                AND ${audioRecordingsTable.pending_approval}
            )`,
          ),
        ),
        // Importada que ela reivindicou e que continua na pausa da equipa,
        // mesmo sem ter mudado nada: só sai do esconderijo com uma aprovação.
        // Recusada, sai da fila (fica nas "Recusadas") até ela corrigir.
        and(
          eq(companionsTable.verified, true),
          eq(companionsTable.paused, true),
          isNull(companionsTable.rejected_at),
          sql`EXISTS (
            SELECT 1 FROM staging.candidatos s
            WHERE s.companion_id = ${companionsTable.id} AND s.status = 'reivindicado'
          )`,
        ),
      ),
    )
    // Os mais recentes primeiro.
    .orderBy(
      desc(sql`COALESCE(${companionsTable.submitted_at}, ${companionsTable.created_at})`),
    );

  const results = await query;
  if (results.length === 0) return [];

  const companionIds = results.map((r) => r.companion.id);
  const resumosPromise = resumoDocumentosPorCompanion(companionIds);

  // Aqui, ao contrário das leituras públicas, as fotos por aprovar têm mesmo
  // de aparecer: são elas que o admin precisa de ver.
  const imagesPromise = db
    .select({
      companionId: imagesTable.companionId,
      public_url: imagesTable.public_url,
      storage_path: imagesTable.storage_path,
      focal_x: imagesTable.focal_x,
      focal_y: imagesTable.focal_y,
      zoom: imagesTable.zoom,
      pending_approval: imagesTable.pending_approval,
    })
    .from(imagesTable)
    .where(inArray(imagesTable.companionId, companionIds))
    // As novas primeiro: é o que o admin está ali para rever.
    .orderBy(
      desc(imagesTable.pending_approval),
      asc(imagesTable.position),
      asc(imagesTable.id),
    );

  const pendingEditsPromise = db
    .select({
      companionId: companionPendingEditsTable.companion_id,
      payload: companionPendingEditsTable.payload,
    })
    .from(companionPendingEditsTable)
    .where(inArray(companionPendingEditsTable.companion_id, companionIds));

  const audiosPromise = db
    .select({
      companionId: audioRecordingsTable.companionId,
      public_url: audioRecordingsTable.public_url,
      pending: audioRecordingsTable.pending_approval,
    })
    .from(audioRecordingsTable)
    .where(inArray(audioRecordingsTable.companionId, companionIds))
    .orderBy(desc(audioRecordingsTable.created_at));

  // Os documentos de todos os cartões, de uma vez. Antes cada cartão pedia os
  // seus ao abrir, uma acção de servidor por cartão, e o Next corre-as uma de
  // cada vez: com 14 cartões eram ~20 segundos, e qualquer clique ficava à
  // espera na mesma fila.
  const documentosPromise = db
    .select({
      companionId: documentsTable.companionId,
      id: documentsTable.id,
      document_type: documentsTable.document_type,
      storage_path: documentsTable.storage_path,
      public_url: documentsTable.public_url,
      verified: documentsTable.verified,
      status: documentsTable.status,
      verification_date: documentsTable.verification_date,
      notes: documentsTable.notes,
      created_at: documentsTable.created_at,
    })
    .from(documentsTable)
    .where(inArray(documentsTable.companionId, companionIds))
    .orderBy(documentsTable.created_at)
    // O bucket dos documentos é privado: só abrem por endereço assinado. Um
    // pedido por bucket para todos os documentos, e não um por documento.
    .then(async (rows) => {
      const urls = await signDocumentUrls(
        rows.map((r) => ({ storage_path: r.storage_path, public_url: r.public_url })),
      );
      return rows.map(({ public_url: _publico, ...doc }, i) => ({ ...doc, url: urls[i] }));
    });

  const [images, pendingEdits, audios, resumos, documentosLinhas] = await Promise.all([
    imagesPromise,
    pendingEditsPromise,
    audiosPromise,
    resumosPromise,
    documentosPromise,
  ]);

  const documentosMap = new Map<number, DocumentoCartao[]>();
  for (const { companionId, ...documento } of documentosLinhas) {
    const lista = documentosMap.get(companionId) ?? [];
    lista.push(documento);
    documentosMap.set(companionId, lista);
  }

  // O vídeo que aparece no cartão é o que está à espera; depois o aprovado;
  // por fim o recusado mais recente. É um dos documentos já assinados acima,
  // por isso não há segundo pedido (antes era uma consulta e uma assinatura à
  // parte, depois do lote).
  const ordemDoVideo = (status: string) => (status === "pendente" ? 0 : status === "aprovado" ? 1 : 2);
  const videosMap = new Map<string, string>();
  for (const id of companionIds) {
    const videos = documentosLinhas
      .filter((d) => d.companionId === id && d.document_type === "verification_video")
      .sort(
        (a, b) =>
          ordemDoVideo(a.status) - ordemDoVideo(b.status) ||
          new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
      );
    if (videos[0]?.url) videosMap.set(String(id), videos[0].url);
  }

  // O áudio que está no perfil e o que está à espera, para o admin ouvir os
  // dois. Mais recentes primeiro: fica o primeiro de cada tipo.
  const audioMap = new Map<number, { current?: string; pending?: string }>();
  for (const audio of audios) {
    const entry = audioMap.get(audio.companionId) ?? {};
    if (audio.pending) entry.pending ??= audio.public_url;
    else entry.current ??= audio.public_url;
    audioMap.set(audio.companionId, entry);
  }

  const imagesMap = images.reduce((acc, img) => {
    if (!acc.has(img.companionId.toString())) {
      acc.set(img.companionId.toString(), []);
    }
    // O storage_path vai junto para o admin poder reenquadrar a foto durante
    // a verificação, que é a forma de identificar a imagem ao gravar.
    acc.get(img.companionId.toString())!.push({
      publicUrl: img.public_url,
      storagePath: img.storage_path,
      focalX: img.focal_x,
      focalY: img.focal_y,
      zoom: img.zoom,
      pendingApproval: img.pending_approval,
    });
    return acc;
  }, new Map<string, Media[]>());

  const pendingEditsMap = new Map(
    pendingEdits.map((edit) => [edit.companionId, edit.payload]),
  );

  return results.map(({ companion, city, characteristics, publishedOnly, review }) => {
    const proposed = pendingEditsMap.get(companion.id);
    const images = imagesMap.get(String(companion.id)) || [];

    const audio = audioMap.get(companion.id);
    const resumo = resumos.get(companion.id)!;

    // Estar no ar e aparecer nesta lista acontece por causa de uma edição
    // por rever (no texto, em fotos novas ou num áudio novo) ou de vídeo e
    // documento à espera.
    const isPendingEdit =
      companion.verified === true &&
      (Boolean(proposed) ||
        images.some((image) => image.pendingApproval) ||
        Boolean(audio?.pending));

    return {
      ...companion,
      description: companion.description,
      city: city.name,
      weight: characteristics?.weight ?? null,
      height: characteristics?.height ?? null,
      eyeColor: characteristics?.eye_color ?? null,
      hairColor: characteristics?.hair_color ?? null,
      silicone: characteristics?.silicone ?? null,
      tattoos: characteristics?.tattoos ?? null,
      piercings: characteristics?.piercings ?? null,
      smoker: characteristics?.smoker ?? null,
      ethinicity: characteristics?.ethnicity ?? null,
      // Mostrado no cartão: é a categoria em que o anúncio aparece.
      gender: publishedOnly.gender,
      planType: companion.planType,
      images,
      verificationVideoUrl: videosMap.get(String(companion.id)) || null,
      documentos: documentosMap.get(companion.id) ?? [],
      currentAudioUrl: audio?.current ?? null,
      pendingAudioUrl: audio?.pending ?? null,
      // Já esteve aprovada e foi o admin que a devolveu à fila. Importa
      // distinguir de um registo novo.
      wasSentToReview: review.sentToReviewAt !== null,
      isPendingEdit,
      reivindicadaPorPublicar: review.reivindicada === true,
      isDocsReview:
        companion.verified === true &&
        !companion.identityVerified &&
        temDocumentosPendentes(resumo),
      verificacao: estadoVerificacao(companion.identityVerified, resumo),
      verificacaoCompletaPendente: verificacaoCompletaPendente(resumo),
      temDocumentosPendentes: temDocumentosPendentes(resumo),
      motivoRecusaDocumentos: resumo.motivoRecusa,
      semCaracteristicas: caracteristicasVazias({
        ...(characteristics ?? {}),
        hair_length: publishedOnly.hair_length,
        shoe_size: publishedOnly.shoe_size,
      }),
      submittedAt: review.submittedAt ?? review.createdAt,
      // Fora do separador "Recusadas", um motivo gravado é de uma recusa
      // anterior: ela corrigiu o perfil e reenviou.
      recusaAnterior: review.rejectionReason,
      pendingChanges: proposed
        ? diffPendingEdit(
          {
            ...companion,
            ...(characteristics ?? {}),
            ...publishedOnly,
          },
          proposed,
        )
        : [],
    };
  });
}

export async function updateCompanionAge(id: number, age: number) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    throw new Error("Não autorizado");
  }

  if (!Number.isInteger(age) || age < 18 || age > 99) {
    throw new Error("Idade inválida");
  }

  await db
    .update(companionsTable)
    .set({ age })
    .where(eq(companionsTable.id, id));

  return { success: true, id, age };
}

/**
 * Perfis importados ainda sem conta têm um email provisório (.invalid): não há
 * ninguém do outro lado para receber a automação do RD.
 */
function emailParaRD(email: string | null | undefined): email is string {
  return Boolean(email) && !email!.endsWith(".invalid");
}

/**
 * Dá o selo "Verificada": aprova o vídeo e o documento que estiverem à espera
 * e devolve os campos com quem o deu, quando e por que via. A via é
 * 'documento' se ela enviou o documento de identificação pelo site, senão
 * 'whatsapp' (o admin viu-o fora do site). Só o admin lê estes campos: no
 * site o selo é igual para todas.
 */
async function darSelo(companionId: number, adminId: string) {
  const resumo = await resumoDocumentos(companionId);
  const agora = new Date();

  await db
    .update(documentsTable)
    .set({
      status: "aprovado",
      verified: true,
      verification_date: agora,
      reviewed_by: adminId,
      updated_at: agora,
    })
    .where(
      and(eq(documentsTable.companionId, companionId), eq(documentsTable.status, "pendente")),
    );

  const viaDocumento = resumo.documento === "pendente" || resumo.documento === "aprovado";
  return {
    identity_verified: true,
    identity_verified_at: agora,
    identity_verified_by: adminId,
    identity_verified_method: viaDocumento ? "documento" : "whatsapp",
  };
}

/**
 * Aprova um registo novo ou uma edição de um perfil que já está no ar. Nos dois
 * casos é aqui que o conteúdo por rever passa a ser o publicado: as alterações
 * guardadas à espera são escritas no perfil e as fotos novas tornam-se visíveis.
 *
 * O selo é decisão explícita do admin (`comSelo`), e não consequência de
 * existir um documento: um documento pode ter sido recusado, e um admin pode
 * ter visto o documento por WhatsApp.
 */
export async function approveCompanion(
  id: number,
  {
    comSelo = false,
    ingles,
  }: {
    comSelo?: boolean;
    /**
     * Versão inglesa vista no separador "Inglês" da fila. `fonte` é a
     * impressão digital do português que foi traduzido; sem isto (ou se o
     * português entretanto mudou), a tradução é feita automaticamente.
     */
    ingles?: {
      shortEn: string;
      descEn: string;
      fonte: string;
      editada: boolean;
      original?: boolean;
    };
  } = {},
) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    throw new Error("Não autorizado");
  }

  const [before] = await db
    .select({
      verified: companionsTable.verified,
      identityVerified: companionsTable.identity_verified,
      sentToReviewAt: companionsTable.sent_to_review_at,
      authId: companionsTable.auth_id,
      stripeCustomerId: companionsTable.stripe_customer_id,
    })
    .from(companionsTable)
    .where(eq(companionsTable.id, id))
    .limit(1);

  if (!before) {
    throw new Error("Perfil não encontrado");
  }

  // Importada que ela reivindicou e que continua na pausa posta pela equipa:
  // a aprovação é o momento de a pôr no ar, e conta como a entrada dela na
  // plataforma, como um registo aprovado.
  const porPublicar = await reivindicadaPorPublicar(id);
  const primeiraEntrada = !before.verified || porPublicar;

  // Com vídeo e documento enviados, já não se põe no ar sem selo: ou se
  // aprova como verificada, ou se recusam os documentos primeiro. Uma
  // verificação a meio não bloqueia, e ela continua com o aviso para acabar.
  if (primeiraEntrada && !before.identityVerified && !comSelo) {
    if (verificacaoCompletaPendente(await resumoDocumentos(id))) {
      throw new Error(
        "Ela enviou vídeo e documento: aprove como verificada ou recuse os documentos primeiro.",
      );
    }
  }

  const [pendingEdit] = await db
    .select({ payload: companionPendingEditsTable.payload })
    .from(companionPendingEditsTable)
    .where(eq(companionPendingEditsTable.companion_id, id))
    .limit(1);

  if (pendingEdit) {
    await applyCompanionFormValues(
      id,
      pendingEdit.payload as unknown as RegisterCompanionFormValues,
    );
    await db
      .delete(companionPendingEditsTable)
      .where(eq(companionPendingEditsTable.companion_id, id));
  }

  // Versão inglesa do texto que vai ficar publicado. Logo a seguir à edição,
  // e não no fim: se um passo abaixo falhar, o português novo já está no ar
  // (quem tinha sido aprovada continua visível) e o inglês antigo não pode
  // ficar ao lado dele. Nenhuma das duas lança erros: uma falha na tradução
  // deixa o perfil com o português em /en e não impede a aprovação.
  const traducao = ingles ? await gravarTraducaoRevista(id, ingles) : null;
  if (!ingles || traducao === 'desatualizada') {
    await garantirTraducao(id);
  }

  await approvePendingImages(id);
  await approvePendingAudio(id);

  const novoSelo = comSelo && !before.identityVerified;
  const selo = novoSelo ? await darSelo(id, userId) : {};

  const [companion] = await db
    .update(companionsTable)
    .set({
      verified: true,
      sent_to_review_at: null,
      rejected_at: null,
      ...(porPublicar ? { paused: false } : {}),
      ...selo,
    })
    .where(eq(companionsTable.id, id))
    .returning({ email: companionsTable.email, name: companionsTable.name, paused: companionsTable.paused });

  if (porPublicar) await largarMarcaReivindicada(id);

  // Só quem foi mandada para revisão pelo admin pode ter a cobrança suspensa
  // (ver sendCompanionToReview). As outras aprovações não falam com a Stripe.
  // Aprovada mas ainda em pausa, continua fora do ar: a cobrança fica
  // suspensa e só volta quando o admin tirar a pausa.
  const avisoCobranca = before.sentToReviewAt
    ? await retomarCobrancaDoPerfil(
        before.authId,
        before.stripeCustomerId,
        "revisao",
        companion?.paused ? "pausa_admin" : undefined,
      )
    : null;

  if (emailParaRD(companion?.email)) {
    // O evento de conversão marca a entrada na plataforma, por isso só
    // dispara na primeira aprovação. Aprovar uma edição de quem já estava no
    // ar não é uma conversão nova e não pode voltar a contar como tal. Sem
    // selo, o evento é outro, para as boas-vindas pedirem a verificação. A
    // importada reivindicada entra aqui quando sai da pausa da importação.
    if (primeiraEntrada) {
      await tagCompanionInRD(companion.email, "aprovado", companion.name);
      await sendConversionEventToRD(
        companion.email,
        before.identityVerified || comSelo
          ? RD_CONVERSION_APROVADA
          : RD_CONVERSION_APROVADA_SEM_VERIFICACAO,
        companion.name,
      );
    }
    if (novoSelo) {
      await tagCompanionInRD(companion.email, "verificada", companion.name);
      // Na primeira aprovação o sugar-aprovada já diz que é verificada (e
      // tira-a dos lembretes); aqui só falta avisar quando o selo chega depois.
      if (!primeiraEntrada) {
        await sendConversionEventToRD(companion.email, RD_CONVERSION_SELO_CONCEDIDO, companion.name);
      }
    }
  }

  // Sem isto a aprovação só ficava visível quando o cache da listagem
  // expirasse sozinho, o que podia demorar até meia hora.
  revalidateTag("companion", "max");
  revalidateTag("companions", "max");
  revalidateTag("companions-filter", "max");

  // Perfil novo ou alterado no ar: avisa o Bing pelo IndexNow, com a página
  // do perfil e a do distrito, onde ele passa a aparecer. Corre depois da
  // resposta, por isso não atrasa a aprovação.
  after(async () => {
    const distrito = await getCompanionDistrict(id).catch(() => null);
    await avisarIndexNow([
      `/companions/${id}`,
      ...(distrito ? [`/location/${distrito.slug}`] : []),
    ]);
  });

  return { success: true, id, avisoCobranca };
}

/**
 * Selo "Verificada" dado fora da aprovação: a partir do perfil dela (o admin
 * recebeu o documento por WhatsApp) ou na fila, para quem já está no ar e
 * enviou vídeo e documento. Não mexe na publicação.
 */
export async function verifyIdentityAsAdmin(companionId: number) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    return { success: false, error: "Não autorizado" };
  }

  const [alvo] = await db
    .select({
      identityVerified: companionsTable.identity_verified,
      email: companionsTable.email,
      name: companionsTable.name,
    })
    .from(companionsTable)
    .where(eq(companionsTable.id, companionId))
    .limit(1);

  if (!alvo) {
    return { success: false, error: "Perfil não encontrado." };
  }
  if (alvo.identityVerified) {
    return { success: true, method: null };
  }

  const selo = await darSelo(companionId, userId);
  await db
    .update(companionsTable)
    .set({ ...selo, updated_at: new Date() })
    .where(eq(companionsTable.id, companionId));

  if (emailParaRD(alvo.email)) {
    await tagCompanionInRD(alvo.email, "verificada", alvo.name);
    await sendConversionEventToRD(alvo.email, RD_CONVERSION_SELO_CONCEDIDO, alvo.name);
  }

  revalidateTag("companion", "max");
  revalidateTag("companions", "max");
  revalidateTag("companions-filter", "max");

  return { success: true, method: selo.identity_verified_method };
}

/**
 * Retira o selo "Verificada" dado por engano. Só admin.
 *
 * O perfil não muda de estado (no ar continua no ar, na fila continua na
 * fila): passa só a não ter selo. Os documentos que tinham sido aprovados
 * com o selo voltam a "pendente", para ficarem outra vez por rever no
 * cartão; sem isso, o painel dela mostrava "em análise" sem ninguém a rever.
 * Os vídeos e documentos recusados não mudam.
 */
export async function removeIdentityAsAdmin(companionId: number) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    return { success: false, error: "Não autorizado" };
  }

  const [alvo] = await db
    .select({ identityVerified: companionsTable.identity_verified })
    .from(companionsTable)
    .where(eq(companionsTable.id, companionId))
    .limit(1);
  if (!alvo) {
    return { success: false, error: "Perfil não encontrado." };
  }
  if (!alvo.identityVerified) {
    return { success: true };
  }

  const agora = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(companionsTable)
      .set({
        identity_verified: false,
        identity_verified_at: null,
        identity_verified_by: null,
        identity_verified_method: null,
        updated_at: agora,
      })
      .where(eq(companionsTable.id, companionId));
    await tx
      .update(documentsTable)
      .set({
        status: "pendente",
        verified: false,
        verification_date: null,
        reviewed_by: null,
        updated_at: agora,
      })
      .where(
        and(eq(documentsTable.companionId, companionId), eq(documentsTable.status, "aprovado")),
      );
  });

  revalidateTag("companion", "max");
  revalidateTag("companions", "max");
  revalidateTag("companions-filter", "max");

  // O estado dos documentos depois de retirar o selo, para o cartão se pôr
  // em dia sem recarregar a página.
  const resumo = await resumoDocumentos(companionId);
  return {
    success: true,
    verificacao: estadoVerificacao(false, resumo),
    docsPendentes: temDocumentosPendentes(resumo),
    completaPendente: verificacaoCompletaPendente(resumo),
  };
}

/**
 * Recusar tem dois significados, consoante o que está em revisão:
 *
 * - Perfil já no ar: o que se recusa é a edição. As alterações propostas e as
 *   fotos novas são descartadas, e o anúncio aprovado fica exactamente como
 *   estava. Apagar a acompanhante aqui seria destruir uma cliente por causa
 *   de uma mudança de descrição.
 * - Registo por aprovar: o perfil sai da fila, com o motivo, mas não se apaga
 *   nada. Ela vê o motivo ao entrar e, se corrigir o perfil, volta à fila. O
 *   admin pode reverter ou apagar de vez no separador "Recusadas".
 */
export async function rejectCompanion(id: number, motivo?: string) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    throw new Error("Não autorizado");
  }

  const [companion] = await db
    .select({
      verified: companionsTable.verified,
      email: companionsTable.email,
      name: companionsTable.name,
    })
    .from(companionsTable)
    .where(eq(companionsTable.id, id))
    .limit(1);

  if (!companion) {
    return { success: false, id, discardedEdit: false };
  }

  // Importada reivindicada, ainda na pausa da equipa: "Recusar perfil" (com
  // motivo) é como num registo: sai da fila, nada se apaga, continua em
  // pausa, e a edição que ela tenha proposto fica guardada para a corrigir.
  // Sem motivo é "Recusar alterações": descarta a edição, como no ar.
  const recusarReivindicada =
    companion.verified && Boolean(motivo?.trim()) && (await reivindicadaPorPublicar(id));

  if (companion.verified && !recusarReivindicada) {
    await db
      .delete(companionPendingEditsTable)
      .where(eq(companionPendingEditsTable.companion_id, id));
    await discardPendingImages(id);
    await discardPendingAudio(id);

    revalidateTag("companion", "max");
    revalidateTag("companions", "max");
    revalidateTag("companions-filter", "max");

    return { success: true, id, discardedEdit: true };
  }

  const razao = motivo?.trim();
  if (!razao) {
    throw new Error("Escreva o motivo da recusa: ela vai vê-lo.");
  }

  await db
    .update(companionsTable)
    .set({
      rejected_at: new Date(),
      rejection_reason: razao.slice(0, 1000),
      updated_at: new Date(),
    })
    .where(eq(companionsTable.id, id));

  if (emailParaRD(companion.email)) {
    await tagCompanionInRD(companion.email, "recusado", companion.name);
    await sendConversionEventWithReason(
      companion.email,
      RD_CONVERSION_RECUSADA,
      companion.name,
      razao,
    );
  }

  // Não estava no ar, por isso nenhuma listagem muda; é pela pré-visualização
  // dela, que lê da cache.
  revalidateTag("companion", "max");

  return { success: true, id, discardedEdit: false };
}

/** Devolve um perfil recusado à fila, como se ela o tivesse reenviado. */
export async function revertRejection(id: number) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    return { success: false, error: "Não autorizado" };
  }

  const [companion] = await db
    .update(companionsTable)
    .set({ rejected_at: null, submitted_at: new Date(), updated_at: new Date() })
    .where(and(eq(companionsTable.id, id), isNotNull(companionsTable.rejected_at)))
    .returning({ id: companionsTable.id, name: companionsTable.name });

  if (!companion) {
    return { success: false, error: "Perfil não encontrado ou já não está recusado." };
  }

  revalidateTag("companion", "max");
  return { success: true, name: companion.name };
}

/**
 * Apaga de vez um perfil recusado, com fotos, áudio, vídeo e documentos, e
 * cancela na Stripe o que ainda o pudesse cobrar. É o caminho para pedidos de
 * remoção (RGPD) e para spam. Não avisa o RD.
 *
 * Só aceita perfis recusados: um clique fora do sítio não pode apagar um
 * anúncio no ar.
 */
export async function deleteCompanionPermanently(id: number) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    return { success: false, error: "Não autorizado" };
  }

  const [alvo] = await db
    .select({
      rejectedAt: companionsTable.rejected_at,
      authId: companionsTable.auth_id,
      stripeCustomerId: companionsTable.stripe_customer_id,
    })
    .from(companionsTable)
    .where(eq(companionsTable.id, id))
    .limit(1);

  if (!alvo) {
    return { success: false, error: "Perfil não encontrado." };
  }
  if (!alvo.rejectedAt) {
    return { success: false, error: "Só se apagam de vez perfis recusados." };
  }

  // Antes de tudo, a cobrança: apagar o perfil não pára a Stripe, e uma
  // subscrição que ficasse viva continuava a cobrar sem anúncio nenhum. Se
  // não der para cancelar, não se apaga nada.
  try {
    const { falhas } = await cancelarSubscricoesNaStripe({
      clerkId: alvo.authId,
      stripeCustomerId: alvo.stripeCustomerId,
    });
    if (falhas.length > 0) {
      return {
        success: false,
        error: "Não foi possível cancelar a subscrição na Stripe. O perfil não foi apagado.",
      };
    }
  } catch (error) {
    console.error("Falha ao procurar subscrições na Stripe antes de apagar:", error);
    return {
      success: false,
      error: "Não foi possível falar com a Stripe para cancelar a subscrição. O perfil não foi apagado.",
    };
  }

  // Os ficheiros a seguir: depois de apagar o perfil já não se sabe a pasta.
  const ficheiros = await deleteAllDocumentsFromCompanion(id);
  if (!ficheiros.success) {
    return {
      success: false,
      error: "Não foi possível apagar os ficheiros. O perfil não foi apagado.",
    };
  }

  await db.transaction(async (tx) => {
    // audio_recordings não tem chave estrangeira para companions, por isso não
    // vai com o cascade.
    await tx
      .delete(audioRecordingsTable)
      .where(eq(audioRecordingsTable.companionId, id));
    await tx.delete(companionsTable).where(eq(companionsTable.id, id));
  });

  revalidateTag("companion", "max");
  revalidateTag("companions", "max");
  revalidateTag("companions-filter", "max");

  return { success: true };
}

/** Separador "Recusadas" da página de verificação. */
export async function getRejectedCompanions() {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    throw new Error("Não autorizado");
  }

  return db
    .select({
      id: companionsTable.id,
      name: companionsTable.name,
      phone: companionsTable.phone,
      city: citiesTable.city,
      rejectedAt: companionsTable.rejected_at,
      rejectionReason: companionsTable.rejection_reason,
      cover: sql<string | null>`(
        SELECT ${imagesTable.public_url} FROM ${imagesTable}
        WHERE ${imagesTable.companionId} = ${companionsTable.id}
        ORDER BY ${imagesTable.position}, ${imagesTable.id}
        LIMIT 1
      )`,
    })
    .from(companionsTable)
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
    .where(
      and(
        isNotNull(companionsTable.rejected_at),
        or(
          eq(companionsTable.verified, false),
          // Importada reivindicada recusada: aprovada na importação, mas em pausa.
          sql`EXISTS (
            SELECT 1 FROM staging.candidatos s
            WHERE s.companion_id = ${companionsTable.id} AND s.status = 'reivindicado'
          )`,
        ),
      ),
    )
    .orderBy(desc(companionsTable.rejected_at));
}

/**
 * Pausa ou reactiva o anúncio da própria companion. Diferente de `verified`
 * (aprovação do admin) — o anúncio fica invisível no site sem perder o
 * estado de verificação, e volta a aparecer sozinho ao reactivar.
 */
// Não exportada: este ficheiro é 'use server'. Em /en traduz-se em togglePauseAd.
const ERRO_A_AGUARDAR_APROVACAO =
  "O teu perfil está à espera da aprovação da equipa OneSugar. Assim que for aprovado, fica no ar.";
const ERRO_PAUSA_DA_EQUIPA =
  "O teu anúncio foi pausado pela equipa OneSugar e a cobrança do plano está suspensa. Fala connosco para o reactivar.";

export async function setCompanionPaused(paused: boolean) {
  // A conta sai da sessão, nunca do pedido: este ficheiro é 'use server', e
  // com o id como parâmetro qualquer pessoa pausava ou reactivava o anúncio
  // de outra (o id aparece nos endereços públicos das fotos).
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return { success: false, error: "Sessão expirada." };
  }

  // Importada que reivindicou o convite e ainda não foi aprovada: a pausa é da
  // equipa, e só a aprovação no /verify a põe no ar. Sem isto ela reactivava o
  // próprio anúncio e saltava a aprovação (e a marca "reivindicada" apagava-se,
  // tirando-a da fila).
  if (!paused) {
    const aguarda = await db.execute(sql`
      select 1 from staging.candidatos s
      join companions c on c.id = s.companion_id
      where c.auth_id = ${clerkId} and s.status = 'reivindicado'
      limit 1`);
    if (Array.from(aguarda).length > 0) {
      return { success: false, error: ERRO_A_AGUARDAR_APROVACAO, aguardaAprovacao: true };
    }

    // Pausa posta pela equipa com o plano suspenso: só a equipa a tira. Sem
    // isto, o anúncio voltava ao ar com a cobrança parada. Se a Stripe não
    // responder, deixa-a reactivar: não se bloqueia quem pode não ter nada a
    // ver com isto.
    if (!isImportedAuthId(clerkId)) {
      const [dono] = await db
        .select({ stripeCustomerId: companionsTable.stripe_customer_id })
        .from(companionsTable)
        .where(eq(companionsTable.auth_id, clerkId))
        .limit(1);
      const pausaDaEquipa = await temCobrancaSuspensa({
        clerkId,
        stripeCustomerId: dono?.stripeCustomerId,
        motivo: "pausa_admin",
      }).catch((error) => {
        console.error("Falha ao consultar a Stripe antes de reactivar:", error);
        return false;
      });
      if (pausaDaEquipa) {
        return { success: false, error: ERRO_PAUSA_DA_EQUIPA, pausaDaEquipa: true };
      }
    }
  }

  const [companion] = await db
    .update(companionsTable)
    .set({ paused, updated_at: new Date() })
    // Recusada (importada reivindicada, aprovada mas em pausa): não se põe no
    // ar sozinha; tem de corrigir e passar outra vez pela fila.
    .where(
      paused
        ? eq(companionsTable.auth_id, clerkId)
        : and(eq(companionsTable.auth_id, clerkId), isNull(companionsTable.rejected_at)),
    )
    .returning({ id: companionsTable.id, rejectedAt: companionsTable.rejected_at });

  if (!companion) {
    return {
      success: false,
      error: paused
        ? "Perfil não encontrado."
        : "O teu perfil foi recusado: corrige-o e guarda para voltar à revisão.",
    };
  }

  // A marca "reivindicada" não se toca aqui: se ainda existe, o anúncio está
  // em pausa à espera da aprovação (reactivar foi recusado acima), e pausar
  // outra vez não pode tirá-la da fila.

  revalidateTag("companion", "max");
  revalidateTag("companions", "max");
  revalidateTag("companions-filter", "max");

  return { success: true, paused };
}

/**
 * Pausa ou reactiva um anúncio a partir da página do próprio perfil, pelo
 * admin. Fica separada de setCompanionPaused porque aquela identifica a
 * companion pela sessão de quem grava, e é essa verificação de dono que não
 * pode ser afrouxada só para servir os dois casos.
 */
export async function setCompanionPausedAsAdmin(
  companionId: number,
  paused: boolean,
) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    return { success: false, error: "Não autorizado" };
  }

  // Perfil criado pelo admin e ainda sem conta dela: pôr no ar é o admin a
  // confirmar que ela autorizou por WhatsApp, e fica registado como tal.
  if (!paused) {
    const [alvo] = await db
      .select({ authId: companionsTable.auth_id })
      .from(companionsTable)
      .where(eq(companionsTable.id, companionId))
      .limit(1);
    if (alvo && isImportedAuthId(alvo.authId)) {
      await registarConsentimentoAoPublicar(db, companionId, userId);
    }
  }

  const [companion] = await db
    .update(companionsTable)
    .set({ paused, updated_at: new Date() })
    .where(eq(companionsTable.id, companionId))
    .returning({
      id: companionsTable.id,
      authId: companionsTable.auth_id,
      stripeCustomerId: companionsTable.stripe_customer_id,
    });

  if (!companion) {
    return { success: false, error: "Perfil não encontrado." };
  }

  // Fora do ar por decisão nossa, não paga renovações: pausar suspende a
  // cobrança do plano e só esta reactivação, pelo admin, a retoma. Ela não
  // consegue tirar esta pausa sozinha (ver setCompanionPaused).
  const avisoCobranca = paused
    ? await suspenderCobrancaDoPerfil(companion.authId, companion.stripeCustomerId, "pausa_admin")
    : await retomarCobrancaDoPerfil(companion.authId, companion.stripeCustomerId, "pausa_admin");

  // O admin decidiu à mão: a próxima aprovação já não mexe na pausa.
  await largarMarcaReivindicada(companion.id);
  // Pôr no ar uma importada que tinha sido recusada desfaz a recusa (sem isto
  // as edições dela nunca mais entravam na fila).
  if (!paused) {
    await db
      .update(companionsTable)
      .set({ rejected_at: null })
      .where(and(eq(companionsTable.id, companion.id), eq(companionsTable.verified, true)));
  }

  revalidateTag("companion", "max");
  revalidateTag("companions", "max");
  revalidateTag("companions-filter", "max");

  return { success: true, paused, avisoCobranca };
}

/*
 * Importadas reivindicadas. Na importação o perfil ficou em pausa para estar
 * escondido até ela autorizar; ao reivindicar o convite, a candidata fica com
 * status 'reivindicado' (app/actions/convite.ts). Enquanto a marca existir, a
 * pausa é da equipa e a primeira aprovação põe o perfil no ar. Qualquer pausa
 * ou reactivação feita à mão apaga a marca e passa a valer essa decisão.
 *
 * Não são exportadas: este ficheiro é 'use server'.
 */
async function reivindicadaPorPublicar(companionId: number): Promise<boolean> {
  const linhas = await db.execute(sql`
    select 1 from staging.candidatos
    where companion_id = ${companionId} and status = 'reivindicado'
    limit 1`);
  return Array.from(linhas).length > 0;
}

async function largarMarcaReivindicada(companionId: number): Promise<void> {
  await db.execute(sql`
    update staging.candidatos
    set status = 'publicado', atualizado_em = now()
    where companion_id = ${companionId} and status = 'reivindicado'`);
}

/**
 * Tira o anúncio do ar e devolve-o à fila de verificação.
 *
 * O `sent_to_review_at` não é decorativo: a fila exige documento de
 * verificação para alguém entrar, e há perfis aprovados que já não têm
 * documento. Sem esta marca, desverificá-los tirava-os do site sem os fazer
 * aparecer na fila, deixando-os sem caminho de volta pela interface.
 */
export async function sendCompanionToReview(companionId: number) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    return { success: false, error: "Não autorizado" };
  }

  const [companion] = await db
    .update(companionsTable)
    .set({
      verified: false,
      sent_to_review_at: new Date(),
      updated_at: new Date(),
    })
    .where(eq(companionsTable.id, companionId))
    .returning({
      id: companionsTable.id,
      name: companionsTable.name,
      authId: companionsTable.auth_id,
      stripeCustomerId: companionsTable.stripe_customer_id,
    });

  if (!companion) {
    return { success: false, error: "Perfil não encontrado." };
  }

  revalidateTag("companion", "max");
  revalidateTag("companions", "max");
  revalidateTag("companions-filter", "max");

  // Fora do ar por decisão nossa, não deve continuar a pagar renovações. O
  // perfil sai do ar mesmo que a Stripe falhe: o aviso diz ao admin para
  // tratar da cobrança à mão.
  const avisoCobranca = await suspenderCobrancaDoPerfil(companion.authId, companion.stripeCustomerId, "revisao");

  return { success: true, name: companion.name, avisoCobranca };
}

/** Aviso para o admin sobre a cobrança do plano; `falhou` pede acção à mão. */
type AvisoCobranca = { texto: string; falhou: boolean } | null;

/**
 * Suspende na Stripe a cobrança de quem o admin tirou do ar (revisão ou
 * pausa). Sem aviso quando não havia plano a renovar.
 */
async function suspenderCobrancaDoPerfil(
  authId: string,
  stripeCustomerId: string | null,
  motivo: MotivoSuspensao,
): Promise<AvisoCobranca> {
  if (isImportedAuthId(authId)) return null;
  try {
    const { suspensas, falhas } = await suspenderCobrancaNaStripe({ clerkId: authId, stripeCustomerId, motivo });
    if (falhas.length > 0) {
      return {
        texto: `Não foi possível suspender a cobrança do plano na Stripe (${falhas.join(", ")}). Suspenda à mão.`,
        falhou: true,
      };
    }
    const ate = motivo === "revisao" ? "até ser aprovada outra vez" : "até tirar a pausa";
    return suspensas > 0
      ? { texto: `Tinha um plano ativo: a cobrança fica suspensa ${ate}.`, falhou: false }
      : null;
  } catch (error) {
    console.error("Falha ao suspender a cobrança na Stripe:", error);
    return {
      texto: "Não foi possível verificar o plano na Stripe. Se ela tiver plano ativo, suspenda a cobrança à mão.",
      falhou: true,
    };
  }
}

/**
 * Retoma a cobrança suspensa com este motivo (aprovação depois da revisão, ou
 * o admin a tirar a pausa). Com `passarA`, mantém-na suspensa com outro
 * motivo. Só há aviso quando falha.
 */
async function retomarCobrancaDoPerfil(
  authId: string,
  stripeCustomerId: string | null,
  motivo: MotivoSuspensao,
  passarA?: MotivoSuspensao,
): Promise<AvisoCobranca> {
  if (isImportedAuthId(authId)) return null;
  try {
    const { falhas } = await retomarCobrancaNaStripe({ clerkId: authId, stripeCustomerId, motivo, passarA });
    return falhas.length > 0
      ? {
          texto: `Não foi possível retomar a cobrança do plano na Stripe (${falhas.join(", ")}). Retome à mão.`,
          falhou: true,
        }
      : null;
  } catch (error) {
    console.error("Falha ao retomar a cobrança na Stripe:", error);
    return {
      texto: "Não foi possível verificar o plano na Stripe. Se a cobrança estiver suspensa, retome-a à mão.",
      falhou: true,
    };
  }
}

/**
 * Marca uma sugar como a reserva da "sugar do dia": aparece no topo da página
 * inicial quando ninguém comprou o destaque (a fila paga está em
 * db/queries/sugar-do-dia.ts), dá lugar a qualquer compra e volta quando a
 * fila esvaziar. Qualquer perfil aprovado e no ar serve.
 *
 * A troca é uma única transacção — desmarca quem tinha o título e marca a
 * nova — para nunca haver duas ao mesmo tempo, nem por um instante.
 */
export async function setSugarOfDay(companionId: number) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    return { success: false, error: "Não autorizado" };
  }

  const [elegivel] = await db
    .select({
      id: companionsTable.id,
      name: companionsTable.name,
      verified: companionsTable.verified,
      paused: companionsTable.paused,
    })
    .from(companionsTable)
    .where(eq(companionsTable.id, companionId))
    .limit(1);

  if (!elegivel) {
    return { success: false, error: "Perfil não encontrado." };
  }
  if (!elegivel.verified || elegivel.paused) {
    return {
      success: false,
      error: "Só um perfil aprovado e no ar pode ser a sugar do dia.",
    };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(companionsTable)
      .set({ is_sugar_of_day: false, updated_at: new Date() })
      .where(eq(companionsTable.is_sugar_of_day, true));

    await tx
      .update(companionsTable)
      .set({ is_sugar_of_day: true, updated_at: new Date() })
      .where(eq(companionsTable.id, companionId));
  });

  revalidateTag("companion", "max");
  revalidatePath("/");

  return { success: true, name: elegivel.name };
}

/** Tira o destaque sem escolher outra sugar para o lugar. */
export async function clearSugarOfDay(companionId: number) {
  const { userId } = await auth();
  if (!userId || !isAdmin(userId)) {
    return { success: false, error: "Não autorizado" };
  }

  const [companion] = await db
    .update(companionsTable)
    .set({ is_sugar_of_day: false, updated_at: new Date() })
    .where(eq(companionsTable.id, companionId))
    .returning({ id: companionsTable.id, name: companionsTable.name });

  if (!companion) {
    return { success: false, error: "Perfil não encontrado." };
  }

  revalidateTag("companion", "max");
  revalidatePath("/");

  return { success: true, name: companion.name };
}

export async function getCompanionIdByClerkId(id: string): Promise<number> {
  await exigirPropriaContaOuAdmin(id);
  const companion = await db
    .select({ id: companionsTable.id })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, id))
    .limit(1);

  return companion[0].id;
}

// Blocked Users Management Functions
export async function blockUser(
  companionId: number,
  blockedUserId: string,
  reason?: string,
) {
  await exigirDonaDoPerfilOuAdmin(companionId);
  try {
    await db.insert(blockedUsersTable).values({
      companion_id: companionId,
      blocked_user_id: blockedUserId,
      reason: reason || null,
    });
    return { success: true };
  } catch (error) {
    // If user is already blocked, return success
    if (error instanceof Error && error.message.includes("duplicate key")) {
      return { success: true };
    }
    throw error;
  }
}

export async function unblockUser(companionId: number, blockedUserId: string) {
  await exigirDonaDoPerfilOuAdmin(companionId);
  await db
    .delete(blockedUsersTable)
    .where(
      and(
        eq(blockedUsersTable.companion_id, companionId),
        eq(blockedUsersTable.blocked_user_id, blockedUserId),
      ),
    );
  return { success: true };
}

export async function getBlockedUsers(companionId: number) {
  await exigirDonaDoPerfilOuAdmin(companionId);
  return await db
    .select({
      id: blockedUsersTable.id,
      blocked_user_id: blockedUsersTable.blocked_user_id,
      reason: blockedUsersTable.reason,
      created_at: blockedUsersTable.created_at,
    })
    .from(blockedUsersTable)
    .where(eq(blockedUsersTable.companion_id, companionId))
    .orderBy(desc(blockedUsersTable.created_at));
}

export async function isUserBlocked(
  companionId: number,
  userId: string,
): Promise<boolean> {
  // Só para quem está a ver: saber se outra pessoa foi bloqueada não é
  // da conta de ninguém.
  await exigirPropriaContaOuAdmin(userId);
  const blockedUser = await db
    .select({ id: blockedUsersTable.id })
    .from(blockedUsersTable)
    .where(
      and(
        eq(blockedUsersTable.companion_id, companionId),
        eq(blockedUsersTable.blocked_user_id, userId),
      ),
    )
    .limit(1);

  return blockedUser.length > 0;
}

export async function companionExists(companionId: number): Promise<boolean> {
  const companion = await db
    .select({ id: companionsTable.id })
    .from(companionsTable)
    .where(eq(companionsTable.id, companionId))
    .limit(1);

  return companion.length > 0;
}
