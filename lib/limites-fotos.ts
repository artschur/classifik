/**
 * Fotos e vídeos por perfil, conforme o plano.
 *
 *   Gratuito   2  (pelo menos 1 foto: 2 fotos, ou 1 foto e 1 vídeo)
 *   Clássico  10
 *   Plus      15
 *   VIP       30
 *
 * Nos planos pagos os vídeos contam no mesmo total, sem limite próprio.
 *
 * Quem tem mais ficheiros do que o plano atual permite (o plano acabou, ou
 * desceu de plano) não perde nada: no perfil público só aparecem os primeiros,
 * pela ordem que ela escolheu, e os outros voltam a aparecer quando o plano o
 * permitir outra vez.
 */
export const FOTOS_GRATIS = 2;

export const FOTOS_POR_PLANO = {
  free: FOTOS_GRATIS,
  classic: 10,
  plus: 15,
  vip: 30,
} as const;

/** O máximo de todos os planos. */
export const FOTOS_MAXIMO = FOTOS_POR_PLANO.vip;

/** Quantos ficheiros o plano permite (qualquer valor desconhecido conta como gratuito). */
export function limiteFotos(plano: string | null | undefined): number {
  return FOTOS_POR_PLANO[(plano ?? 'free') as keyof typeof FOTOS_POR_PLANO] ?? FOTOS_GRATIS;
}
