/**
 * Nomes e benefícios curtos de cada plano, para o painel da anunciante.
 *
 * Tem de dizer só o que o site faz hoje: o áudio de apresentação e a lista de
 * bloqueios são do VIP (lib/audio-access.ts e app/block), as fotos vêm de
 * lib/limites-fotos.ts. A lista completa, com a descrição de cada plano, está
 * na página dos planos (app/checkout).
 */
import type { Locale } from '@/lib/i18n';
import { FOTOS_GRATIS, FOTOS_POR_PLANO, VIDEOS_POR_PLANO } from '@/lib/limites-fotos';
import { PLANOS, type PlanoPago } from '@/lib/planos';

export type PlanoPainel = 'free' | PlanoPago;

export const NOME_PLANO: Record<Locale, Record<PlanoPainel, string>> = {
  pt: { free: 'Gratuito', classic: 'Clássico', plus: 'Plus', vip: 'VIP' },
  en: { free: 'Free', classic: 'Classic', plus: 'Plus', vip: 'VIP' },
};

const BENEFICIOS: Record<Locale, Record<PlanoPainel, string[]>> = {
  pt: {
    free: [
      'Publicação após aprovação',
      `Até ${FOTOS_GRATIS} fotos`,
      'Contacto direto dos clientes',
      'Selo de verificação opcional',
    ],
    classic: [
      'Destaque no seu distrito, antes dos perfis gratuitos',
      'Aparece no carrossel do distrito',
      `Até ${FOTOS_POR_PLANO.classic} fotos`,
      'Selo "Clássico" no perfil',
    ],
    plus: [
      'Acima dos perfis Clássico nas pesquisas',
      'Aparece no carrossel do distrito',
      `Até ${FOTOS_POR_PLANO.plus} fotos e ${VIDEOS_POR_PLANO.plus} vídeo`,
      'Selo "Plus" no perfil',
      'Viagens: aparece também no distrito para onde viaja',
    ],
    vip: [
      'Prioridade máxima no seu distrito',
      `Até ${FOTOS_POR_PLANO.vip} fotos e ${VIDEOS_POR_PLANO.vip} vídeos`,
      'Áudio de apresentação',
      'Lista de clientes bloqueados',
      'Selo "VIP" no perfil',
      'Viagens: aparece também no distrito para onde viaja',
    ],
  },
  en: {
    free: [
      'Published once approved',
      `Up to ${FOTOS_GRATIS} photos`,
      'Clients contact you directly',
      'Optional verified badge',
    ],
    classic: [
      'Featured in your district, before free profiles',
      'Shown in the district carousel',
      `Up to ${FOTOS_POR_PLANO.classic} photos`,
      '"Classic" badge on your profile',
    ],
    plus: [
      'Above Classic profiles in searches',
      'Shown in the district carousel',
      `Up to ${FOTOS_POR_PLANO.plus} photos and ${VIDEOS_POR_PLANO.plus} video`,
      '"Plus" badge on your profile',
      'Travel: also shown in the district you travel to',
    ],
    vip: [
      'Top priority in your district',
      `Up to ${FOTOS_POR_PLANO.vip} photos and ${VIDEOS_POR_PLANO.vip} videos`,
      'Audio introduction',
      'Blocked clients list',
      '"VIP" badge on your profile',
      'Travel: also shown in the district you travel to',
    ],
  },
};

export function planoDoPainel(plano: string | null | undefined): PlanoPainel {
  return plano === 'classic' || plano === 'plus' || plano === 'vip' ? plano : 'free';
}

/**
 * Viagens, Conteúdos exclusivos e Comunidade OneSugar: só nos planos Plus e
 * VIP (pedido da equipa a 03/12/2026). Gratuito e Clássico ficam com cadeado.
 */
export function temExtrasDoPlano(plano: string | null | undefined): boolean {
  const p = planoDoPainel(plano);
  return p === 'plus' || p === 'vip';
}

export function beneficiosPlano(plano: string | null | undefined, locale: Locale): string[] {
  return BENEFICIOS[locale][planoDoPainel(plano)];
}

/** O preço mais baixo de um plano (7 dias), para "desde X €". */
export function precoDesde(plano: PlanoPago): number {
  return Math.min(...PLANOS[plano].map((o) => o.valor));
}
