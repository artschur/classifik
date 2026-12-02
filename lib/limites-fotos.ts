/**
 * Fotos e vídeos por perfil, conforme o plano (definido pela cliente):
 *
 *   Plano      Fotos   Vídeos
 *   Gratuito     2       0
 *   Clássico     5       0
 *   Plus        10       1
 *   VIP         15       3
 *
 * Fotos e vídeos têm limites separados. O áudio de apresentação é à parte e
 * só do VIP (lib/audio-access.ts).
 *
 * Quem tem mais do que o plano atual permite (o plano acabou, ou desceu de
 * plano) não perde nada: no perfil público só aparecem as primeiras fotos e os
 * primeiros vídeos, pela ordem que ela escolheu, e os outros voltam a aparecer
 * quando o plano o permitir outra vez (db/queries/limite-fotos-sql.ts).
 */
export const FOTOS_POR_PLANO = {
  free: 2,
  classic: 5,
  plus: 10,
  vip: 15,
} as const;

export const VIDEOS_POR_PLANO = {
  free: 0,
  classic: 0,
  plus: 1,
  vip: 3,
} as const;

export const FOTOS_GRATIS = FOTOS_POR_PLANO.free;
export const FOTOS_MAXIMO = FOTOS_POR_PLANO.vip;

type Plano = keyof typeof FOTOS_POR_PLANO;
const plano = (p: string | null | undefined): Plano =>
  p === 'classic' || p === 'plus' || p === 'vip' ? p : 'free';

/** Quantas fotos o plano permite (qualquer valor desconhecido conta como gratuito). */
export function limiteFotos(p: string | null | undefined): number {
  return FOTOS_POR_PLANO[plano(p)];
}

/** Quantos vídeos o plano permite. */
export function limiteVideos(p: string | null | undefined): number {
  return VIDEOS_POR_PLANO[plano(p)];
}

/** "até 10 fotos e 1 vídeo", "até 5 fotos" (sem vídeos). */
export function limiteEmTexto(fotos: number, videos: number, locale: 'pt' | 'en'): string {
  if (locale === 'en') {
    const f = `up to ${fotos} photo${fotos === 1 ? '' : 's'}`;
    return videos > 0 ? `${f} and ${videos} video${videos === 1 ? '' : 's'}` : f;
  }
  const f = `até ${fotos} foto${fotos === 1 ? '' : 's'}`;
  return videos > 0 ? `${f} e ${videos === 1 ? '1 vídeo' : `${videos} vídeos`}` : f;
}
