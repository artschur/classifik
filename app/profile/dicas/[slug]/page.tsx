import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Gem } from 'lucide-react';
import { getUserPlan } from '@/db/queries/plan';
import { temExtrasDoPlano } from '@/lib/beneficios-planos';
import { NOME_TEMA, dicaExclusiva } from '@/lib/dicas';
import { localizeHref } from '@/lib/i18n';
import { getLocale } from '@/lib/locale.server';
import { LocaleLink } from '@/components/locale-link';

export const metadata: Metadata = { title: 'Dicas OneSugar', robots: { index: false, follow: false } };

const TEXT = {
  pt: { voltar: 'Voltar às dicas', exclusivo: 'Exclusivo Plus e VIP' },
  en: { voltar: 'Back to tips', exclusivo: 'Plus and VIP exclusive' },
} as const;

/**
 * Dica exclusiva (artigo privado do blog), só para os planos Plus e VIP.
 * Quem não tem o plano volta para a secção dos exclusivos, que explica como
 * ter acesso. Não usa force-dynamic: o auth() já torna a página dinâmica.
 */
export default async function DicaExclusivaPage({ params }: { params: Promise<{ slug: string }> }) {
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId, sessionClaims, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  // Clientes e planos sem exclusivos voltam à página das dicas, que explica
  // o que fazer em cada caso.
  const plano = await getUserPlan(userId);
  if (sessionClaims?.metadata?.isCompanion === false || !temExtrasDoPlano(plano)) {
    redirect(`${localizeHref('/profile/dicas', locale)}#exclusivos`);
  }

  const { slug } = await params;
  const dica = await dicaExclusiva(slug);
  if (!dica) notFound();

  return (
    <article className="container mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <LocaleLink
        locale={locale}
        href="/profile/dicas"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.voltar}
      </LocaleLink>
      <p className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-amber-600 dark:text-amber-400">
        <Gem className="h-4 w-4" />
        {t.exclusivo} · {NOME_TEMA[locale][dica.tema].titulo}
      </p>
      <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{dica.titulo}</h1>
      {/* HTML do nosso WordPress, já limpo em lib/dicas.ts (htmlSeguro). */}
      <div
        className="mt-6 text-base leading-relaxed text-foreground/90 [&_a]:text-rose-600 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-rose-500/40 [&_blockquote]:pl-4 [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold [&_iframe]:aspect-video [&_iframe]:h-auto [&_iframe]:w-full [&_iframe]:rounded-xl [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_li]:mb-1 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: dica.html }}
      />
    </article>
  );
}
