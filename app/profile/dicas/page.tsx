import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { getUserPlan } from '@/db/queries/plan';
import { temExtrasDoPlano } from '@/lib/beneficios-planos';
import { TEMAS, dicasExclusivas, dicasPublicas, type TemaDica } from '@/lib/dicas';
import { getLocale } from '@/lib/locale.server';
import { PaginaDicas, type AbaDicas } from '@/components/painel/dicas';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Dicas OneSugar', robots: { index: false, follow: false } };

/**
 * Dicas OneSugar: dicas por tema para as anunciantes, vindas do blog
 * (lib/dicas.ts). As exclusivas são dos planos Plus e VIP, como o atalho
 * "Conteúdos exclusivos" do painel.
 */
export default async function DicasPage({ searchParams }: { searchParams: Promise<{ tema?: string }> }) {
  const locale = await getLocale();
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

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
