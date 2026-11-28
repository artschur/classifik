'use client';

import { useRouter } from 'next/navigation';
import { useAuth, useClerk } from '@clerk/nextjs';
import { ArrowRight } from 'lucide-react';
import { gaEvent } from '@/lib/ga';
import { localizeHref, type Locale } from '@/lib/i18n';

/**
 * Botão "Ver planos" da /anunciar.
 *
 * Com sessão, vai para os planos (a própria página dos planos trata de quem
 * ainda não tem perfil ou está em revisão). Sem sessão, abre a criação de
 * conta e segue para o registo do perfil, porque sem perfil aprovado não há
 * plano a escolher. Quem já tem conta e prefere entrar vai para os planos.
 */
export function BotaoPlanos({ texto, locale }: { texto: string; locale: Locale }) {
  const { openSignUp } = useClerk();
  const { isSignedIn } = useAuth();
  const router = useRouter();

  const planos = localizeHref('/checkout', locale);
  const registo = localizeHref('/companions/register', locale);

  const abrir = () => {
    gaEvent('anunciar_ver_planos', { com_sessao: Boolean(isSignedIn) });
    if (isSignedIn) {
      router.push(planos);
      return;
    }
    openSignUp({ forceRedirectUrl: registo, signInForceRedirectUrl: planos });
  };

  return (
    <button
      type="button"
      onClick={abrir}
      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-base font-bold text-white shadow-lg shadow-rose-950/30 transition-colors hover:bg-rose-500 sm:w-auto sm:self-start"
    >
      {texto}
      <ArrowRight className="h-4 w-4" />
    </button>
  );
}
