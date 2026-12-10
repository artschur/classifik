'use server';

import { cookies } from 'next/headers';
import { COOKIE_MAIORIDADE } from '@/lib/maioridade';

/**
 * Guarda a confirmação de maioridade num cookie do servidor, válido um ano.
 * O localStorage sozinho perde-se (Safari apaga ao fim de uns 7 dias sem
 * visita, e some em modo privado ou ao limpar dados), e o aviso voltava.
 * Um cookie definido pelo servidor não tem esse limite, e o servidor fica a
 * saber logo se deve desenhar o aviso, sem o fazer piscar.
 */
export async function confirmarMaioridade() {
  (await cookies()).set(COOKIE_MAIORIDADE, '1', {
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
  });
}
