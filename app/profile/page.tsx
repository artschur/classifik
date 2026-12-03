import { Suspense } from 'react';
import { temExtrasDoPlano } from '@/lib/beneficios-planos';
import { auth } from '@clerk/nextjs/server';
import { Ban, Heart, Mic } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { getLocale } from '@/lib/locale.server';
import { ManageAdActions } from '@/components/manage-ad-actions';
import { EstadoRegisto } from '@/components/registo/estado-registo';
import { resumoPainel } from '@/db/queries/painel';
import { EstatisticasPainel } from '@/components/painel/estatisticas-painel';
import { AvisoOportunidadeSugar, CartaoSugarDoDia } from '@/components/painel/cartao-sugar-do-dia';
import { estadoSugarDoDia } from '@/db/queries/sugar-do-dia';
import {
  Atalhos,
  CartaoComunidade,
  CartaoDicas,
  CartaoNossosPlanos,
  CartaoPerfil,
  CartaoPlano,
  CartaoPromocoes,
} from '@/components/painel/cartoes';

const TEXT = {
  pt: {
    semSessao: 'Inicie sessão para ver o seu painel.',
    titulo: 'Painel da anunciante',
    ola: (nome: string) => `Bem-vinda, ${nome}!`,
    intro: 'Aqui gere o seu anúncio, acompanha os resultados e aproveita os benefícios da OneSugar.',
    semPerfilTitulo: 'Ainda não criou o seu anúncio',
    semPerfilTexto: 'Crie o seu perfil gratuitamente: depois de aprovado, aparece no seu distrito.',
    criarPerfil: 'Criar o meu anúncio',
    gestao: 'Gestão do anúncio',
    audio: 'Gravar áudio',
    bloqueios: 'Clientes bloqueados',
  },
  en: {
    semSessao: 'Sign in to see your dashboard.',
    titulo: 'Advertiser dashboard',
    ola: (nome: string) => `Welcome, ${nome}!`,
    intro: 'Manage your listing, follow your results and make the most of OneSugar perks.',
    semPerfilTitulo: 'You have not created your listing yet',
    semPerfilTexto: 'Create your profile for free: once approved, it appears in your district.',
    criarPerfil: 'Create my listing',
    gestao: 'Listing management',
    audio: 'Record audio',
    bloqueios: 'Blocked clients',
  },
} as const;

const DIAS_VALIDOS = [7, 30, 90];

function diasRestantes(ate: Date | null): number {
  if (!ate) return 0;
  return Math.max(0, Math.ceil((ate.getTime() - Date.now()) / 86_400_000));
}

/**
 * Painel da anunciante: perfil, plano, estatísticas e atalhos, com os planos,
 * as promoções, a comunidade e as dicas à volta, para haver mais motivos para
 * entrar do que editar o anúncio.
 */
export default async function PainelAnunciante({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; sugar?: string }>;
}) {
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId } = await auth();
  if (!userId) {
    return <div className="container mx-auto px-4 py-8">{t.semSessao}</div>;
  }

  const params = await searchParams;
  const pedidos = Number(params.days);
  const days = DIAS_VALIDOS.includes(pedidos) ? pedidos : 7;
  const resumo = await resumoPainel(userId);

  if (!resumo) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-2xl font-bold">{t.semPerfilTitulo}</h1>
        <p className="mt-2 text-muted-foreground">{t.semPerfilTexto}</p>
        <LocaleLink
          locale={locale}
          href="/companions/register"
          className="mt-6 inline-flex rounded-lg bg-rose-600 px-5 py-2.5 font-semibold text-white hover:bg-rose-500"
        >
          {t.criarPerfil}
        </LocaleLink>
      </div>
    );
  }

  const sugarDoDia = await estadoSugarDoDia(resumo.id).catch((error) => {
    console.error('Estado da Sugar do Dia indisponível:', error);
    return null;
  });
  const vip = resumo.plano === 'vip';
  const acao =
    'inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted';

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8">
      <EstadoRegisto clerkId={userId} contexto="painel" centrado={false} />

      {/* Lugar livre na Sugar do Dia e ela pode comprar já. */}
      {sugarDoDia?.oportunidade &&
        !sugarDoDia.podeComprarApartirDe &&
        resumo.aprovado &&
        resumo.estado !== 'recusado' && <AvisoOportunidadeSugar locale={locale} />}

      <header className="mb-6">
        <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{t.titulo}</p>
        <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
          {t.ola(resumo.nome)}
          <Heart className="h-6 w-6 text-rose-500" />
        </h1>
        <p className="mt-1 text-muted-foreground">{t.intro}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <CartaoPerfil resumo={resumo} locale={locale} />
            <CartaoPlano resumo={resumo} locale={locale} />
          </div>

          <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-card" />}>
            <EstatisticasPainel
              companionId={resumo.id}
              days={days}
              locale={locale}
              avaliacaoMedia={resumo.avaliacaoMedia}
              avaliacoes={resumo.avaliacoes}
            />
          </Suspense>

          <Atalhos resumo={resumo} locale={locale} />

          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold text-muted-foreground">{t.gestao}</h2>
            <div className="flex flex-wrap gap-2">
              {vip && (
                <>
                  <LocaleLink locale={locale} href="/companions/register/audio" className={acao}>
                    <Mic className="h-4 w-4" />
                    {t.audio}
                  </LocaleLink>
                  <LocaleLink locale={locale} href="/block" className={acao}>
                    <Ban className="h-4 w-4" />
                    {t.bloqueios}
                  </LocaleLink>
                </>
              )}
              <ManageAdActions initialPaused={resumo.pausado} diasPlano={diasRestantes(resumo.planoAte)} />
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <CartaoSugarDoDia
            estado={sugarDoDia}
            aprovado={resumo.aprovado && resumo.estado !== 'recusado'}
            pausado={resumo.pausado}
            aviso={params.sugar}
            locale={locale}
          />
          <CartaoPromocoes locale={locale} />
          <CartaoNossosPlanos locale={locale} />
        </aside>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <CartaoComunidade acesso={temExtrasDoPlano(resumo.plano)} locale={locale} />
        <CartaoDicas locale={locale} />
      </div>
    </div>
  );
}
