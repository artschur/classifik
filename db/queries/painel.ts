// Dados do painel da anunciante (/profile). Só para código do servidor.
//
// Não é 'use server' de propósito: nada daqui fica chamável pelo navegador. A
// página passa sempre o id da conta com sessão.
import 'server-only';

import { and, asc, avg, count, desc, eq, gt } from 'drizzle-orm';
import { db } from '..';
import { citiesTable, companionsTable, imagesTable, paymentsTable, reviewsTable } from '../schema';
import { getActiveSubscriptionByClerkId } from './subscriptions';
import { getUserPlan } from './plan';

export type EstadoAnuncio = 'ativo' | 'pausado' | 'revisao' | 'recusado';

export type ResumoPainel = {
  id: number;
  nome: string;
  cidade: string;
  citySlug: string;
  capa: { url: string; focalX: number; focalY: number; zoom: number } | null;
  selo: boolean;
  estado: EstadoAnuncio;
  aprovado: boolean;
  pausado: boolean;
  stripeCustomerId: string | null;
  avaliacaoMedia: number | null;
  avaliacoes: number;
  plano: string;
  /** Fim do período pago do plano, se houver plano. */
  planoAte: Date | null;
  /** O plano não renova (cancelado para o fim do período, ou compra avulsa antiga). */
  planoTermina: boolean;
};

const VIDEO = /\.(mp4|webm|ogg|mov)$/i;

export async function resumoPainel(clerkId: string): Promise<ResumoPainel | null> {
  const [perfil] = await db
    .select({
      id: companionsTable.id,
      nome: companionsTable.name,
      cidade: citiesTable.city,
      citySlug: citiesTable.slug,
      selo: companionsTable.identity_verified,
      verificado: companionsTable.verified,
      pausado: companionsTable.paused,
      recusado: companionsTable.rejected_at,
      stripeCustomerId: companionsTable.stripe_customer_id,
    })
    .from(companionsTable)
    .innerJoin(citiesTable, eq(citiesTable.id, companionsTable.city_id))
    .where(eq(companionsTable.auth_id, clerkId))
    .limit(1);
  if (!perfil) return null;

  const [fotos, [avaliacoes], plano, subscricao] = await Promise.all([
    db
      .select({
        url: imagesTable.public_url,
        focalX: imagesTable.focal_x,
        focalY: imagesTable.focal_y,
        zoom: imagesTable.zoom,
      })
      .from(imagesTable)
      .where(and(eq(imagesTable.companionId, perfil.id), eq(imagesTable.is_verification_video, false)))
      .orderBy(asc(imagesTable.pending_approval), asc(imagesTable.position), asc(imagesTable.id))
      .limit(6),
    db
      .select({ media: avg(reviewsTable.rating), total: count() })
      .from(reviewsTable)
      .where(eq(reviewsTable.companion_id, perfil.id)),
    getUserPlan(clerkId),
    getActiveSubscriptionByClerkId(clerkId),
  ]);

  let planoAte: Date | null = subscricao?.current_period_end ?? null;
  let planoTermina = subscricao?.cancel_at_period_end ?? false;
  if (!subscricao && plano !== 'free') {
    // Compra avulsa do sistema antigo: não renova.
    const [pagamento] = await db
      .select({ ate: paymentsTable.max_allowed_date })
      .from(paymentsTable)
      .where(and(eq(paymentsTable.clerk_id, clerkId), gt(paymentsTable.max_allowed_date, new Date())))
      .orderBy(desc(paymentsTable.max_allowed_date))
      .limit(1);
    planoAte = pagamento?.ate ?? null;
    planoTermina = true;
  }

  const capa = fotos.find((f) => !VIDEO.test(f.url)) ?? null;
  const estado: EstadoAnuncio = perfil.recusado
    ? 'recusado'
    : !perfil.verificado
      ? 'revisao'
      : perfil.pausado
        ? 'pausado'
        : 'ativo';

  return {
    id: perfil.id,
    nome: perfil.nome.trim(),
    cidade: perfil.cidade,
    citySlug: perfil.citySlug,
    capa,
    selo: perfil.selo,
    estado,
    aprovado: perfil.verificado,
    pausado: perfil.pausado,
    stripeCustomerId: perfil.stripeCustomerId,
    avaliacaoMedia: avaliacoes?.media === null || avaliacoes?.media === undefined ? null : Number(avaliacoes.media),
    avaliacoes: Number(avaliacoes?.total ?? 0),
    plano,
    planoAte,
    planoTermina,
  };
}
