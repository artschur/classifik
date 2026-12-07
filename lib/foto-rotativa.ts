/**
 * Fotos rotativas: a foto de cada cartão nas listagens, no carrossel de
 * destaques e na página principal é sorteada a cada visita, em vez de ser
 * sempre a primeira da ordem que a anunciante escolheu (pedido da cliente,
 * 07/12). O perfil mantém a ordem dela.
 *
 * O sorteio corre no servidor, depois das caches: as consultas continuam
 * guardadas meia hora, mas cada pedido sorteia de novo. Como o resultado
 * segue para o navegador nas props, o HTML do servidor e o do navegador
 * mostram a mesma foto e não há troca de imagem depois de a página abrir.
 *
 * Os vídeos nunca são sorteados para a frente: um cartão precisa de uma foto.
 */

const VIDEO = /\.(mp4|webm|ogg|mov)$/i;

/** Posição sorteada entre as que não são vídeo; 0 se não houver nenhuma. */
export function inicioSorteado<T>(lista: readonly T[], urlDe: (item: T) => string): number {
  const fotos: number[] = [];
  lista.forEach((item, i) => {
    if (!VIDEO.test(urlDe(item))) fotos.push(i);
  });
  if (fotos.length === 0) return 0;
  return fotos[Math.floor(Math.random() * fotos.length)];
}

/**
 * A mesma lista, a começar em `inicio` e a dar a volta: nenhuma foto se perde
 * e a ordem escolhida pela anunciante mantém-se a partir daí.
 */
export function rodarDesde<T>(lista: readonly T[], inicio: number): T[] {
  if (lista.length < 2) return [...lista];
  const i = ((inicio % lista.length) + lista.length) % lista.length;
  return [...lista.slice(i), ...lista.slice(0, i)];
}

/** A lista a começar numa foto sorteada. */
export function rodarFotos<T>(lista: readonly T[], urlDe: (item: T) => string): T[] {
  return rodarDesde(lista, inicioSorteado(lista, urlDe));
}

/** URL de uma foto guardada como texto ou como objecto do tipo Media. */
export function urlDaFoto(foto: string | { publicUrl: string }): string {
  return typeof foto === 'string' ? foto : foto.publicUrl;
}
