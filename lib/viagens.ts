import type { Locale } from '@/lib/i18n';
import { nomeDistrito } from '@/lib/districts';

export type Viagem = { fim: string; destino: string | null; slug: string | null };

/** "2026-12-15" → "15/12". */
export function diaMes(data: string): string {
  const [, m, d] = data.split('-');
  return `${d}/${m}`;
}

/**
 * Texto curto da viagem de hoje, para cartões e perfil. Sem preposição antes
 * do destino ("na Madeira", "no Porto", "em Lisboa" mudam de distrito para
 * distrito), por isso fica "Em viagem: Madeira, até 15/12".
 */
export function textoViagem(viagem: Viagem, locale: Locale): string {
  const ate = diaMes(viagem.fim);
  if (!viagem.destino) return locale === 'en' ? `Travelling until ${ate}` : `Em viagem até ${ate}`;
  const destino = nomeDistrito(viagem.destino, locale);
  return locale === 'en' ? `Travelling: ${destino}, until ${ate}` : `Em viagem: ${destino}, até ${ate}`;
}
