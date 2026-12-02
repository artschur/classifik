import { sql } from 'drizzle-orm';
import {
  integer,
  index,
  pgTable,
  serial,
  text,
  boolean,
  decimal,
  varchar,
  timestamp,
  PgArray,
  jsonb,
  json,
  date,
} from 'drizzle-orm/pg-core';

export const analyticsEventsTable = pgTable(
  'analytics_events',
  {
    id: serial('id').primaryKey(),
    companionId: integer('companion_id')
      .references(() => companionsTable.id, { onDelete: 'cascade' })
      .notNull(),
    event_type: text('event_type').notNull(), // 'page_view', 'whatsapp_click', etc.
    metadata: json('metadata'),
    created_at: timestamp('created_at').defaultNow(),
    user_agent: text('user_agent'),
    ip_hash: text('ip_hash'), // Store hashed IPs for unique visitor counting
  },
  (table) => ({
    analytics_events_companion_idx: index('analytics_events_companion_idx').on(
      table.companionId
    ),
    analytics_events_type_idx: index('analytics_events_type_idx').on(
      table.event_type
    ),
  })
);

export const paymentsTable = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    stripe_payment_id: text('stripe_payment_id').notNull(),
    stripe_customer_id: text('stripe_customer_id')
      .notNull()
      .references(() => companionsTable.stripe_customer_id, { onDelete: 'cascade' }),
    max_allowed_date: timestamp('max_allowed_date').notNull(),
    clerk_id: text('clerk_id').notNull(),
    date: timestamp('date').notNull(),
    plan_type: varchar('plan_type', { length: 50 }).notNull(),
  },
  (table) => ({
    payments_stripe_idx: index('payments_stripe_idx').on(
      table.stripe_payment_id
    ),
    payments_clerk_idx: index('payments_clerk_idx').on(table.clerk_id),
  })
);

export const subscriptionsTable = pgTable(
  'subscriptions',
  {
    id: serial('id').primaryKey(),
    stripe_subscription_id: text('stripe_subscription_id').notNull().unique(),
    stripe_customer_id: text('stripe_customer_id')
      .notNull()
      .references(() => companionsTable.stripe_customer_id, { onDelete: 'cascade' }),
    clerk_id: text('clerk_id').notNull(),
    price_id: text('price_id'),
    product_id: text('product_id'),
    plan_type: varchar('plan_type', { length: 50 }),
    status: varchar('status', { length: 50 }).notNull(),
    cancel_at_period_end: boolean('cancel_at_period_end')
      .default(false)
      .notNull(),
    current_period_start: timestamp('current_period_start').notNull(),
    current_period_end: timestamp('current_period_end').notNull(),
    created_at: timestamp('created_at').defaultNow(),
    updated_at: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    subscriptions_subscription_idx: index('subscriptions_subscription_idx').on(
      table.stripe_subscription_id
    ),
    subscriptions_clerk_idx: index('subscriptions_clerk_idx').on(
      table.clerk_id
    ),
    subscriptions_status_idx: index('subscriptions_status_idx').on(
      table.status
    ),
  })
);

export const companionsTable = pgTable(
  'companions',
  {
    id: serial('id').primaryKey(),
    auth_id: text('auth_id').notNull().unique(),

    stripe_customer_id: text('stripe_customer_id').unique(),
    has_active_ad: boolean('has_active_ad').default(false),
    ad_expiration_date: timestamp('ad_expiration_date'),
    plan_type: varchar('plan_type', { length: 50 }).default('free'),

    name: varchar('name', { length: 100 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    instagramHandle: varchar('instagram', { length: 40 }),
    phone: varchar('phone', { length: 20 }).notNull(),
    shortDescription: varchar('short_description', { length: 150 }),
    description: text('description').notNull(),
    // Versão inglesa das duas descrições, para /en. Gerada pela tradução
    // automática (lib/traducao-perfis.ts) e revista pelo admin na aprovação.
    // Sem ela, a versão inglesa mostra o texto em português com um aviso.
    shortDescriptionEn: text('short_description_en'),
    descriptionEn: text('description_en'),
    // Impressão digital do texto em português que foi traduzido. Se o texto
    // publicado mudar, deixa de bater certo e a tradução é refeita.
    translation_source: text('translation_source'),
    // 'auto' (tradução automática), 'revisto' (corrigida pelo admin) ou
    // 'original' (ela escreveu em inglês e o texto dela fica como está).
    translation_status: varchar('translation_status', { length: 20 }),
    translated_at: timestamp('translated_at'),
    price: integer('price'), // opcional: perfis criados pelo admin podem não ter (drizzle/0037)
    age: integer('age').notNull(),
    gender: varchar('gender', { length: 50 }).notNull(),
    gender_identity: varchar('gender_identity', { length: 100 }),
    languages: text('languages')
      .array()
      .notNull()
      .default(sql`ARRAY[]::TEXT[]`),
    city_id: integer('location_id')
      .notNull()
      .references(() => citiesTable.id),
    neighborhood_id: integer('neighborhood_id').references(
      () => neighborhoodsTable.id
    ),

    meets_at_hotel: boolean('meets_at_hotel').default(false).notNull(),
    meets_at_own_place: boolean('meets_at_own_place').default(false).notNull(),
    verified: boolean('verified').default(false).notNull(),
    // Selo "Verificada": o admin viu o documento e o vídeo. Diferente de
    // `verified`, que é estar publicado: uma candidata importada pode ficar
    // online com consentimento mas sem documento, e aí não tem selo.
    identity_verified: boolean('identity_verified').default(false).notNull(),
    // A companion pausa o próprio anúncio (fica invisível no site, mas os
    // dados continuam intactos) — diferente de `verified`, que é a aprovação
    // do admin, e não deve ser reutilizado para isto.
    paused: boolean('paused').default(false).notNull(),
    // Marca que foi o admin a devolver o perfil à fila de verificação. Sem
    // isto, desverificar quem já não tem documento guardado tirava-a do site
    // sem a fazer aparecer na fila, deixando-a sem caminho de volta.
    sent_to_review_at: timestamp('sent_to_review_at'),
    // Entrou na fila do admin: na criação do perfil (primeira foto) e outra
    // vez quando corrige um perfil recusado. Os registos anteriores a este
    // campo ficam a null e só entram na fila se enviarem documento.
    submitted_at: timestamp('submitted_at'),
    // Recusa do admin. Não apaga nada: ela vê o motivo e pode corrigir.
    rejected_at: timestamp('rejected_at'),
    rejection_reason: text('rejection_reason'),
    // Declarou ter 18 anos ou mais e aceitou os termos, no passo 1.
    terms_accepted_at: timestamp('terms_accepted_at'),
    // Quando, quem e por que via o selo foi dado ('documento' ou 'whatsapp').
    // Só o admin lê: no site o selo "Verificada" é igual para todas.
    identity_verified_at: timestamp('identity_verified_at'),
    identity_verified_by: text('identity_verified_by'),
    identity_verified_method: varchar('identity_verified_method', { length: 20 }),
    // Perfil colocado de propósito, sem pessoa por trás. Aparece no site como
    // qualquer outro, mas os botões de contacto ficam inertes: os números e
    // os Instagram que lá estão não são de quem o perfil diz ser.
    is_demo: boolean('is_demo').default(false).notNull(),
    // O destaque único no hero da homepage. Campo próprio, e não plan_type:
    // plan_type também decide o selo de plano nas listagens, a ordenação por
    // plano e quem entra no carrossel do topo, e é reescrito sempre que um
    // webhook do Stripe confirma uma assinatura — reaproveitá-lo para isto
    // apagava o VIP dela em todo o resto do site, e a renovação seguinte
    // apagava o "do dia" sem avisar ninguém.
    is_sugar_of_day: boolean('is_sugar_of_day').default(false).notNull(),
    // Código do link de indicação dela (drizzle/0044). Criado a primeira vez
    // que abre a página das indicações.
    codigo_indicacao: varchar('codigo_indicacao', { length: 16 }),

    created_at: timestamp('created_at').defaultNow(),
    updated_at: timestamp('updated_at').defaultNow(),

    availability: jsonb('availability').$type<{
      days: string[];
      hours: {
        start: string;
        end: string;
      };
    }>(),

    last_seen: timestamp('last_seen').defaultNow(),
  },
  (table) => ({
    companions_auth_idx: index('companions_auth_idx').on(table.auth_id),
    companions_stipe_idx: index('companions_stripe_idx').on(
      table.stripe_customer_id
    ),
    companions_price_idx: index('companions_price_idx').on(table.price),
    companions_age_idx: index('companions_age_idx').on(table.age),
    companions_verified_idx: index('companions_verified_idx').on(
      table.verified
    ),
    compations_city_idx: index('compations_city_idx').on(table.city_id),
  })
);

export const characteristicsTable = pgTable(
  'characteristics',
  {
    id: serial('id').primaryKey(),
    companion_id: integer('companion_id')
      .references(() => companionsTable.id, { onDelete: 'cascade' })
      .notNull(),
    weight: decimal('weight', { precision: 5, scale: 2 }),
    height: decimal('height', { precision: 3, scale: 2 }),
    ethnicity: varchar('ethnicity', { length: 50 }),
    eye_color: varchar('eye_color', { length: 30 }),
    hair_color: varchar('hair_color', { length: 30 }),
    hair_length: varchar('hair_length', { length: 30 }),
    shoe_size: integer('shoe_size'),
    silicone: boolean('silicone').default(false),
    tattoos: boolean('tattoos').default(false),
    piercings: boolean('piercings').default(false),
    smoker: boolean('smoker'),
  },
  (table) => ({
    characteristics_companion_idx: index('characteristics_companion_idx').on(
      table.companion_id
    ),
    characteristics_ethnicity_idx: index('characteristics_ethnicity_idx').on(
      table.ethnicity
    ),
    characteristics_eyes_idx: index('characteristics_eyes_idx').on(
      table.eye_color
    ),
    characteristics_hair_idx: index('characteristics_hair_idx').on(
      table.hair_color
    ),
  })
);

export const reviewsTable = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    companion_id: integer('companion_id')
      .references(() => companionsTable.id, { onDelete: 'cascade' })
      .notNull(),
    user_id: text('user_id').notNull(),
    userImageUrl: text('user_image_url'),
    username: text('username').notNull(),
    comment: text('comment').notNull(),
    liked_by: text('liked_by')
      .array()
      .default(sql`ARRAY[]::TEXT[]`),
    rating: integer('rating').notNull().default(5),
    created_at: timestamp('created_at').defaultNow(),
    updated_at: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    reviews_companion_idx: index('reviews_companion_idx').on(
      table.companion_id
    ),
  })
);

export const citiesTable = pgTable(
  'cities',
  {
    id: serial('id').primaryKey(),
    city: varchar('city', { length: 100 }).notNull(),
    state: varchar('state', { length: 2 }).notNull(),
    country: varchar('country', { length: 100 }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
  },
  (table) => ({
    cities_slug_idx: index('cities_slug_idx').on(table.slug),
    cities_city_state_idx: index('cities_city_state_idx').on(
      table.state,
      table.city
    ),
  })
);

export const imagesTable = pgTable(
  'images',
  {
    id: serial('id').primaryKey(),
    authId: text('owner_id'),
    companionId: integer('companion_id')
      .references(() => companionsTable.id, { onDelete: 'cascade' })
      .notNull(),
    storage_path: text('storage_path').notNull(),
    public_url: text('public_url').notNull(),
    created_at: timestamp('created_at').defaultNow().notNull(),
    is_verification_video: boolean('is_verification_video')
      .default(false)
      .notNull(), // Add this field
    // Ordem escolhida pela anunciante. Sem isto a ordem era a de inserção, e
    // reorganizar o perfil obrigava a apagar tudo e voltar a carregar.
    position: integer('position').default(0).notNull(),
    // Enquadramento não destrutivo: ponto focal em percentagem (50/50 é o
    // centro, que era o comportamento fixo do object-cover) e zoom em
    // percentagem (100 é a imagem sem ampliação).
    focal_x: integer('focal_x').default(50).notNull(),
    focal_y: integer('focal_y').default(50).notNull(),
    zoom: integer('zoom').default(100).notNull(),
    // Fotos enviadas numa edição de perfil já aprovado ficam invisíveis ao
    // público até um admin as ver. As do registo inicial entram a false: o
    // perfil inteiro já está escondido pelo `verified` nessa fase.
    pending_approval: boolean('pending_approval').default(false).notNull(),
  },
  (table) => ({
    images_owner_idx: index('images_ownimages_auth_idx').on(table.authId),
    images_companion_idx: index('images_companion_idx').on(table.companionId),
    images_created_idx: index('images_created_idx').on(table.created_at),
    images_companion_position_idx: index('images_companion_position_idx').on(
      table.companionId,
      table.position
    ),
  })
);

export const audioRecordingsTable = pgTable(
  'audio_recordings',
  {
    id: serial('id').primaryKey(),
    authId: text('owner_id').notNull(),
    companionId: integer('companion_id').notNull(),
    storage_path: text('storage_path').notNull(),
    public_url: text('public_url').notNull(),
    created_at: timestamp('created_at').defaultNow().notNull(),
    // Áudio gravado por quem já está no ar fica à espera do admin, como as
    // fotos novas: o perfil público continua com o áudio aprovado até lá.
    pending_approval: boolean('pending_approval').default(false).notNull(),
  },
  (table) => ({
    audio_owner_idx: index('audio_owner_idx').on(table.authId),
    audio_companion_idx: index('audio_companion_idx').on(table.companionId),
    audio_created_idx: index('audio_created_idx').on(table.created_at),
  })
);

export const documentsTable = pgTable(
  'documents',
  {
    id: serial('id').primaryKey(),
    authId: text('owner_id').notNull(),
    companionId: integer('companion_id')
      .references(() => companionsTable.id, { onDelete: 'cascade' })
      .notNull(),
    document_type: varchar('document_type', { length: 50 }).notNull(), // ID, passport, etc.
    storage_path: text('storage_path').notNull(),
    public_url: text('public_url').notNull(),
    verified: boolean('verified').default(false),
    // 'pendente', 'aprovado' ou 'recusado'. O booleano acima não distinguia
    // um documento recusado de um por rever; fica em sincronia por
    // compatibilidade.
    status: varchar('status', { length: 20 }).default('pendente').notNull(),
    reviewed_by: text('reviewed_by'),
    verification_date: timestamp('verification_date'),
    created_at: timestamp('created_at').defaultNow(),
    updated_at: timestamp('updated_at').defaultNow(),
    // Motivo da recusa, que ela vê.
    notes: text('notes'),
  },
  (table) => ({
    documents_owner_idx: index('documents_auth_idx').on(table.authId),
    documents_companion_idx: index('documents_companion_idx').on(
      table.companionId
    ),
    documents_type_idx: index('documents_type_idx').on(table.document_type),
  })
);

export const neighborhoodsTable = pgTable(
  'neighborhoods',
  {
    id: serial('id').primaryKey(),
    neighborhood: varchar('neighborhood', { length: 100 }).notNull(),
    city_id: integer('city_id')
      .references(() => citiesTable.id)
      .notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
  },
  (table) => ({
    neighborhoods_slug_idx: index('neighborhoods_slug_idx').on(table.slug),
    neighborhoods_city_idx: index('neighborhoods_city_idx').on(table.city_id),
  })
);

export const blockedUsersTable = pgTable(
  'blocked_users',
  {
    id: serial('id').primaryKey(),
    companion_id: integer('companion_id')
      .references(() => companionsTable.id, { onDelete: 'cascade' })
      .notNull(),
    blocked_user_id: text('blocked_user_id').notNull(), // Clerk ID of the blocked user
    reason: text('reason'), // Optional reason for blocking
    created_at: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    blocked_users_companion_idx: index('blocked_users_companion_idx').on(
      table.companion_id
    ),
    blocked_users_user_idx: index('blocked_users_user_idx').on(
      table.blocked_user_id
    ),
    blocked_users_unique_idx: index('blocked_users_unique_idx').on(
      table.companion_id,
      table.blocked_user_id
    ),
  })
);

export type Companion = typeof companionsTable.$inferSelect;
export type NewCompanion = typeof companionsTable.$inferInsert;

export type Characteristic = typeof characteristicsTable.$inferSelect;
export type NewCharacteristic = Omit<
  typeof characteristicsTable.$inferInsert,
  'companion_id'
> & {
  weight: number;
  height: number;
};

export type Review = typeof reviewsTable.$inferSelect;
export type NewReview = typeof reviewsTable.$inferInsert;

export type City = typeof citiesTable.$inferSelect;
export type NewCity = typeof citiesTable.$inferInsert;

export type Neighborhood = typeof neighborhoodsTable.$inferSelect;
export type NewNeighborhood = typeof neighborhoodsTable.$inferInsert;

export type Document = typeof documentsTable.$inferSelect;
export type NewDocument = typeof documentsTable.$inferInsert;

export type BlockedUser = typeof blockedUsersTable.$inferSelect;
export type NewBlockedUser = typeof blockedUsersTable.$inferInsert;

export const storiesTable = pgTable(
  'stories',
  {
    id: serial('id').primaryKey(),
    slug: varchar('slug', { length: 200 }).notNull().unique(),
    title: varchar('title', { length: 300 }).notNull(),
    collection: varchar('collection', { length: 100 }).notNull(),
    collection_slug: varchar('collection_slug', { length: 100 }).notNull(),
    cover_image_url: text('cover_image_url'),
    cover_storage_path: text('cover_storage_path'),
    excerpt: text('excerpt').notNull(),
    author: varchar('author', { length: 100 }).notNull().default('Onesugar'),
    read_time: integer('read_time').notNull().default(5),
    featured: boolean('featured').default(false).notNull(),
    paragraphs: jsonb('paragraphs').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    inline_images: jsonb('inline_images')
      .$type<{ afterIndex: number; src: string; storagePath: string; alt: string }[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    // Ligação opcional ao perfil de uma acompanhante, para quem acaba de ler
    // ter um caminho directo para o anúncio. SET NULL ao apagar o perfil: o
    // conto vale por si e não deve desaparecer atrás dele.
    companion_id: integer('companion_id').references(() => companionsTable.id, {
      onDelete: 'set null',
    }),
    published_at: timestamp('published_at').defaultNow().notNull(),
    created_at: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    stories_slug_idx: index('stories_slug_idx').on(table.slug),
    stories_featured_idx: index('stories_featured_idx').on(table.featured),
    stories_published_idx: index('stories_published_idx').on(table.published_at),
    stories_collection_idx: index('stories_collection_idx').on(table.collection_slug),
  })
);

export type DbStory = typeof storiesTable.$inferSelect;
export type NewDbStory = typeof storiesTable.$inferInsert;

/**
 * Traduções já feitas pelo Google, por impressão digital do texto em
 * português (lib/traducao-perfis.ts). Evita pagar o mesmo texto duas vezes:
 * rever na fila, aprovar e repetir o botão "Traduzir os que faltam" usam
 * esta cache. Não é lida pelas páginas públicas.
 */
export const translationCacheTable = pgTable('translation_cache', {
  fonte: text('fonte').primaryKey(),
  short_en: text('short_en'),
  desc_en: text('desc_en'),
  // A descrição já estava em inglês: o texto é o dela, não uma tradução.
  original: boolean('original').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Alterações a um perfil já aprovado, à espera de revisão. Enquanto esta linha
 * existir, o site continua a mostrar a versão aprovada: só na aprovação é que
 * o `payload` é escrito nas tabelas reais.
 *
 * Uma linha por acompanhante — voltar a guardar substitui a proposta anterior,
 * porque o que interessa rever é sempre o estado final que ela quer publicar.
 * O payload tem o formato do formulário de registo (RegisterCompanionFormValues).
 */
export const companionPendingEditsTable = pgTable('companion_pending_edits', {
  companion_id: integer('companion_id')
    .primaryKey()
    .references(() => companionsTable.id, { onDelete: 'cascade' }),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

export type CompanionPendingEdit =
  typeof companionPendingEditsTable.$inferSelect;
export type NewCompanionPendingEdit =
  typeof companionPendingEditsTable.$inferInsert;

/**
 * Compras da Sugar do Dia (drizzle/0042): uma fila por ordem de compra, cada
 * compra com 24 horas no destaque do topo da página inicial. A rotação está
 * em db/queries/sugar-do-dia.ts.
 */
export const sugarDoDiaComprasTable = pgTable(
  'sugar_do_dia_compras',
  {
    id: serial('id').primaryKey(),
    companion_id: integer('companion_id')
      .notNull()
      .references(() => companionsTable.id, { onDelete: 'cascade' }),
    stripe_session_id: text('stripe_session_id').notNull().unique(),
    valor_cents: integer('valor_cents').notNull(),
    pago_em: timestamp('pago_em').defaultNow().notNull(),
    /** 'na_fila', 'em_destaque' ou 'concluida'. */
    estado: varchar('estado', { length: 20 }).default('na_fila').notNull(),
    segundos_restantes: integer('segundos_restantes').default(86400).notNull(),
    inicio_atual: timestamp('inicio_atual'),
    concluida_em: timestamp('concluida_em'),
  },
  (table) => ({
    sugar_do_dia_compras_fila_idx: index('sugar_do_dia_compras_fila_idx').on(table.estado, table.pago_em),
    sugar_do_dia_compras_companion_idx: index('sugar_do_dia_compras_companion_idx').on(table.companion_id),
  })
);

/** Um bloco do texto de uma promoção (drizzle/0043). */
export type BlocoPromocao = {
  tipo: 'h2' | 'h3' | 'h4' | 'h5' | 'p' | 'lista' | 'imagem';
  /** O texto do bloco; numa imagem, o endereço dela. */
  texto: string;
  /** Só nas imagens: descrição para leitores de ecrã. */
  alt?: string;
};

/**
 * Promoções para as anunciantes (/promocoes). Desaparecem sozinhas quando a
 * duração acaba (inicio + duracao_dias).
 */
export const promocoesTable = pgTable(
  'promocoes',
  {
    id: serial('id').primaryKey(),
    titulo: text('titulo').notNull(),
    conteudo: jsonb('conteudo').$type<BlocoPromocao[]>().notNull(),
    inicio: timestamp('inicio').notNull(),
    duracao_dias: integer('duracao_dias').notNull(),
    criado_por: text('criado_por'),
    criado_em: timestamp('criado_em').defaultNow().notNull(),
    atualizado_em: timestamp('atualizado_em').defaultNow().notNull(),
  },
  (table) => ({
    promocoes_inicio_idx: index('promocoes_inicio_idx').on(table.inicio),
  })
);

/**
 * Indicações entre anunciantes (drizzle/0044): quem se registou pelo link de
 * outra. Os pontos (10) só são dados quando o perfil indicado é aprovado.
 */
export const indicacoesTable = pgTable(
  'indicacoes',
  {
    id: serial('id').primaryKey(),
    indicadora_id: integer('indicadora_id')
      .notNull()
      .references(() => companionsTable.id, { onDelete: 'cascade' }),
    indicada_auth_id: text('indicada_auth_id').notNull().unique(),
    indicada_companion_id: integer('indicada_companion_id').references(() => companionsTable.id, {
      onDelete: 'set null',
    }),
    criado_em: timestamp('criado_em').defaultNow().notNull(),
    /** Já não é usada (drizzle/0046): as indicações dão Sugar do Dia, não pontos. */
    pontos: integer('pontos').default(0).notNull(),
    pontos_em: timestamp('pontos_em'),
    /** A amiga pagou o primeiro plano: a indicação vale 24 horas no Sugar do Dia. */
    confirmada_em: timestamp('confirmada_em'),
    /** A recompensa foi reservada na fila do Sugar do Dia. */
    recompensa_usada_em: timestamp('recompensa_usada_em'),
  },
  (table) => ({
    indicacoes_indicadora_idx: index('indicacoes_indicadora_idx').on(table.indicadora_id),
    indicacoes_indicada_companion_idx: index('indicacoes_indicada_companion_idx').on(table.indicada_companion_id),
  })
);

/**
 * Viagens das anunciantes (drizzle/0045). Com destino em Portugal, o perfil
 * aparece também no distrito de destino durante as datas; sem destino (fora
 * de Portugal), fica com "Em viagem até dia X". Uma de cada vez.
 */
export const viagensTable = pgTable(
  'viagens',
  {
    id: serial('id').primaryKey(),
    companion_id: integer('companion_id')
      .notNull()
      .references(() => companionsTable.id, { onDelete: 'cascade' }),
    destino_city_id: integer('destino_city_id').references(() => citiesTable.id),
    /** "aaaa-mm-dd" (data de Lisboa). */
    inicio: date('inicio', { mode: 'string' }).notNull(),
    fim: date('fim', { mode: 'string' }).notNull(),
    criado_em: timestamp('criado_em').defaultNow().notNull(),
  },
  (table) => ({
    viagens_companion_idx: index('viagens_companion_idx').on(table.companion_id),
    viagens_destino_idx: index('viagens_destino_idx').on(table.destino_city_id, table.inicio, table.fim),
  })
);
