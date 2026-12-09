'use client';

import { UserButton } from '@clerk/nextjs';
import { HelpCircle, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { localizeHref, type Locale } from '@/lib/i18n';

const TEXT = {
  pt: { painel: 'O meu painel', ajuda: 'Ajuda para anunciantes', verificar: 'Verificar perfis' },
  en: { painel: 'My dashboard', ajuda: 'Advertiser help', verificar: 'Review profiles' },
} as const;

/**
 * O menu do avatar do Clerk, com as ligações da conta antes de "Configurar
 * conta" e "Terminar sessão". Sozinho, o avatar ao lado do modo noturno não
 * dizia a ninguém para que servia; com "O meu painel" no topo percebe-se que
 * é a área da conta.
 *
 * Fica num componente de cliente porque os itens próprios do UserButton
 * (UserButton.MenuItems) têm de ser montados no navegador.
 */
export function MenuConta({
  locale,
  anunciante,
  admin,
}: {
  locale: Locale;
  /** Quem não é cliente: anunciantes e contas que ainda não escolheram. */
  anunciante: boolean;
  admin: boolean;
}) {
  const t = TEXT[locale];
  return (
    <UserButton>
      <UserButton.MenuItems>
        {anunciante && (
          <UserButton.Link
            label={t.painel}
            labelIcon={<LayoutDashboard className="h-4 w-4" />}
            href={localizeHref('/profile', locale)}
          />
        )}
        {anunciante && (
          <UserButton.Link
            label={t.ajuda}
            labelIcon={<HelpCircle className="h-4 w-4" />}
            href={localizeHref('/ajuda-anunciantes', locale)}
          />
        )}
        {admin && (
          <UserButton.Link
            label={t.verificar}
            labelIcon={<ShieldCheck className="h-4 w-4" />}
            href="/verify"
          />
        )}
        <UserButton.Action label="manageAccount" />
        <UserButton.Action label="signOut" />
      </UserButton.MenuItems>
    </UserButton>
  );
}
