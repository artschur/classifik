import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { Megaphone } from 'lucide-react';
import { getLocale } from '@/lib/locale.server';
import { isAdmin } from '@/components/header';
import { LocaleLink } from '@/components/locale-link';
import { promocoesAtivas, todasAsPromocoes } from '@/db/queries/promocoes';
import type { Locale } from '@/lib/i18n';
import { BlocosPromocao } from './blocos';
import { GestaoPromocoes, type PromocaoAdmin } from './gestao-promocoes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Promoções OneSugar',
  robots: { index: false, follow: false },
};

const TEXT = {
  pt: {
    titulo: 'Promoções OneSugar',
    sub: 'Campanhas, descontos e vantagens para as anunciantes.',
    nenhuma: 'No momento não há nenhuma promoção ativa.',
    nenhumaSub: 'Volte em breve: as novas promoções aparecem aqui.',
    ate: (d: string) => `Válida até ${d}`,
    voltar: 'Voltar ao painel',
    admin: 'Vista de administração: as anunciantes só veem as promoções a decorrer.',
  },
  en: {
    titulo: 'OneSugar promotions',
    sub: 'Campaigns, discounts and perks for advertisers.',
    nenhuma: 'There are no active promotions at the moment.',
    nenhumaSub: 'Check back soon: new promotions appear here.',
    ate: (d: string) => `Valid until ${d}`,
    voltar: 'Back to dashboard',
    admin: 'Admin view: advertisers only see the promotions that are running.',
  },
} as const;

function data(d: Date, locale: Locale) {
  return d.toLocaleDateString(locale === 'en' ? 'en-GB' : 'pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Europe/Lisbon',
  });
}

/**
 * Promoções para as anunciantes. Só com sessão iniciada (o proxy pede-a). As
 * anunciantes veem as que estão a decorrer; o admin vê todas e edita-as aqui.
 */
export default async function PromocoesPage() {
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  const cabecalho = (
    <header className="mb-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
        <Megaphone className="h-7 w-7 text-rose-500" />
        {t.titulo}
      </h1>
      <p className="mt-1 text-muted-foreground">{t.sub}</p>
    </header>
  );

  if (isAdmin(userId)) {
    const agora = Date.now();
    const promocoes: PromocaoAdmin[] = (await todasAsPromocoes()).map((p) => ({
      id: p.id,
      titulo: p.titulo,
      conteudo: p.conteudo,
      inicio: p.inicio.toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' }),
      duracaoDias: p.duracaoDias,
      estado: p.inicio.getTime() > agora ? 'agendada' : p.fim.getTime() <= agora ? 'terminada' : 'ativa',
      periodo: `${data(p.inicio, locale)} a ${data(p.fim, locale)} (${p.duracaoDias} dias)`,
    }));
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8">
        {cabecalho}
        <p className="mb-4 rounded-lg bg-amber-500/10 px-3 py-2 text-sm">{t.admin}</p>
        <GestaoPromocoes promocoes={promocoes} />
      </div>
    );
  }

  const ativas = await promocoesAtivas();
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      {cabecalho}
      {ativas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="font-semibold">{t.nenhuma}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t.nenhumaSub}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {ativas.map((p) => (
            <article key={p.id} className="rounded-2xl border border-rose-500/30 bg-card p-4 sm:p-6">
              <p className="mb-1 text-xs font-semibold text-rose-600 dark:text-rose-400">{t.ate(data(p.fim, locale))}</p>
              <h2 className="mb-3 text-xl font-bold">{p.titulo}</h2>
              <BlocosPromocao blocos={p.conteudo} />
            </article>
          ))}
        </div>
      )}
      <LocaleLink locale={locale} href="/profile" className="mt-6 inline-block text-sm font-semibold text-rose-500 hover:underline">
        {t.voltar}
      </LocaleLink>
    </div>
  );
}
