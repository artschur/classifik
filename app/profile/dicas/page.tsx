import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { getUserPlan } from '@/db/queries/plan';
import { temExtrasDoPlano } from '@/lib/beneficios-planos';
import { TEMAS, dicasExclusivas, dicasPublicas, type TemaDica } from '@/lib/dicas';
import { getLocale } from '@/lib/locale.server';
import { PaginaDicas, type AbaDicas } from '@/components/painel/dicas';
import { LocaleLink } from '@/components/locale-link';

export const metadata: Metadata = { title: 'Dicas OneSugar', robots: { index: false, follow: false } };

const SO_ANUNCIANTES = {
  pt: {
    titulo: 'Esta área é para anunciantes',
    texto: 'As Dicas OneSugar são para quem tem anúncio na plataforma.',
    botao: 'Ver perfis',
  },
  en: {
    titulo: 'This area is for advertisers',
    texto: 'OneSugar tips are for people with a listing on the platform.',
    botao: 'See profiles',
  },
} as const;

/**
 * Dicas OneSugar: dicas por tema para as anunciantes, vindas do blog
 * (lib/dicas.ts). As exclusivas são dos planos Plus e VIP, como o atalho
 * "Conteúdos exclusivos" do painel. Não usa force-dynamic: o auth() já a
 * torna dinâmica, e o force-dynamic desligava a cache de 1 hora do blog.
 */
export default async function DicasPage({ searchParams }: { searchParams: Promise<{ tema?: string }> }) {
  const locale = await getLocale();
  const { userId, sessionClaims, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  // Contas de cliente: a mesma mensagem do painel.
  if (sessionClaims?.metadata?.isCompanion === false) {
    const t = SO_ANUNCIANTES[locale];
    return (
      <div className="container mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-2xl font-bold">{t.titulo}</h1>
        <p className="mt-2 text-muted-foreground">{t.texto}</p>
        <LocaleLink
          locale={locale}
          href="/location"
          className="mt-6 inline-flex rounded-lg bg-rose-600 px-5 py-2.5 font-semibold text-white hover:bg-rose-500"
        >
          {t.botao}
        </LocaleLink>
      </div>
    );
  }

  // Um tema de cada vez, escolhido nas abas (?tema=). Sem tema, ou com um
  // tema desconhecido, abre o primeiro.
  const { tema } = await searchParams;
  const aba: AbaDicas =
    tema === 'exclusivos' || TEMAS.includes(tema as TemaDica) ? (tema as AbaDicas) : TEMAS[0];

  const plano = await getUserPlan(userId);
  const acessoExclusivos = temExtrasDoPlano(plano);
  const [publicas, exclusivas] = await Promise.all([
    dicasPublicas(locale),
    acessoExclusivos ? dicasExclusivas() : Promise.resolve([]),
  ]);

  return (
    <PaginaDicas
      publicas={publicas}
      exclusivas={exclusivas}
      acessoExclusivos={acessoExclusivos}
      aba={aba}
      locale={locale}
    />
  );
}
