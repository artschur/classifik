/**
 * Indicações entre anunciantes: constantes partilhadas pelo proxy (que guarda
 * o código do link num cookie) e pelo servidor (que regista a indicação e dá
 * os pontos). Ver db/queries/indicacoes.ts.
 */

/** Cookie com o código de quem indicou. Dura 30 dias. */
export const COOKIE_INDICACAO = 'os_indicacao';
export const DURACAO_COOKIE_INDICACAO_S = 30 * 24 * 60 * 60;

/** Pontos por cada anunciante indicada que é aprovada. */
export const PONTOS_POR_INDICACAO = 10;

/** Formato do código no link (?ref=...). */
export const FORMATO_CODIGO = /^[A-Z0-9]{6,16}$/;

/** O endereço que ela partilha: a página de quem quer anunciar. */
export function linkIndicacao(codigo: string): string {
  return `https://www.onesugar.pt/anunciar?ref=${codigo}`;
}
