import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { Gift } from 'lucide-react';
import { db } from '@/db';
import { companionsTable } from '@/db/schema';
import { codigoDaAnunciante, pontosDaAnunciante } from '@/db/queries/indicacoes';
import { getLocale } from '@/lib/locale.server';
import { localizeHref } from '@/lib/i18n';
import { linkIndicacao, PONTOS_POR_INDICACAO } from '@/lib/indicacoes';
import { LocaleLink } from '@/components/locale-link';
import { CopiarLink } from './copiar-link';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Indicações', robots: { index: false, follow: false } };

const TEXT = {
  pt: {
    titulo: 'Indicações',
    sub: 'Indique amigas que queiram anunciar na OneSugar e ganhe pontos.',
    comoTitulo: 'Como funciona',
    como: [
      'Partilhe o seu link com uma amiga que queira anunciar.',
      'Ela cria o perfil a partir do seu link.',
      `Quando a equipa aprovar o perfil dela, recebe ${PONTOS_POR_INDICACAO} pontos.`,
    ],
    seuLink: 'O seu link',
    copiar: 'Copiar',
    copiado: 'Copiado',
    pontos: 'Os seus pontos',
    pontosNota: 'Em breve vai poder usar os pontos em vantagens da OneSugar.',
    porAprovar: 'O seu link de indicação fica disponível assim que o seu perfil for aprovado.',
    voltar: 'Voltar ao painel',
  },
  en: {
    titulo: 'Referrals',
    sub: 'Refer friends who want to advertise on OneSugar and earn points.',
    comoTitulo: 'How it works',
    como: [
      'Share your link with a friend who wants to advertise.',
      'She creates her profile from your link.',
      `Once the team approves her profile, you get ${PONTOS_POR_INDICACAO} points.`,
    ],
    seuLink: 'Your link',
    copiar: 'Copy',
    copiado: 'Copied',
    pontos: 'Your points',
    pontosNota: 'Soon you will be able to use your points on OneSugar perks.',
    porAprovar: 'Your referral link becomes available as soon as your profile is approved.',
    voltar: 'Back to dashboard',
  },
} as const;

export default async function IndicacoesPage() {
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  const [perfil] = await db
    .select({ id: companionsTable.id, aprovado: companionsTable.verified })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, userId))
    .limit(1);
  if (!perfil) redirect(localizeHref('/companions/register', locale));

  const [codigo, pontos] = await Promise.all([
    perfil.aprovado ? codigoDaAnunciante(perfil.id) : Promise.resolve(null),
    pontosDaAnunciante(perfil.id),
  ]);

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
        <Gift className="h-7 w-7 text-rose-500" />
        {t.titulo}
      </h1>
      <p className="mt-1 text-muted-foreground">{t.sub}</p>

      <section className="mt-6 rounded-2xl border border-rose-500/40 bg-gradient-to-br from-rose-500/10 to-transparent p-5 text-center">
        <p className="text-sm text-muted-foreground">{t.pontos}</p>
        <p className="text-4xl font-bold">{pontos}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t.pontosNota}</p>
      </section>

      <section className="mt-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-2 font-semibold">{t.seuLink}</h2>
        {codigo ? (
          <CopiarLink link={linkIndicacao(codigo)} copiar={t.copiar} copiado={t.copiado} />
        ) : (
          <p className="text-sm text-muted-foreground">{t.porAprovar}</p>
        )}
      </section>

      <section className="mt-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-2 font-semibold">{t.comoTitulo}</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {t.como.map((passo) => (
            <li key={passo}>{passo}</li>
          ))}
        </ol>
      </section>

      <LocaleLink locale={locale} href="/profile" className="mt-6 inline-block text-sm font-semibold text-rose-500 hover:underline">
        {t.voltar}
      </LocaleLink>
    </div>
  );
}
