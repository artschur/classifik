/**
 * Sugar do Dia paga: o destaque no topo da página inicial.
 *
 * Pagamento único de 15 €, 24 horas no destaque, por ordem de compra. Depois
 * de comprar, ela espera 24 horas para poder comprar outra vez. A fila está em
 * db/queries/sugar-do-dia.ts.
 */
export const PRECO_SUGAR_DO_DIA_EUROS = 15;
export const DURACAO_SUGAR_DO_DIA_SEGUNDOS = 24 * 60 * 60;
export const ESPERA_ENTRE_COMPRAS_MS = 24 * 60 * 60 * 1000;
/** Marca as sessões de checkout desta compra, para o webhook as distinguir dos planos. */
export const TIPO_CHECKOUT_SUGAR_DO_DIA = 'sugar_do_dia';
