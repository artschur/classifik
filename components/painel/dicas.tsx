import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Gem,
  HeartHandshake,
  Leaf,
  Lightbulb,
  Lock,
  Rocket,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { LocaleLink } from '@/components/locale-link';
import type { Locale } from '@/lib/i18n';
import { NOME_TEMA, TEMAS, type Dica, type TemaDica } from '@/lib/dicas';

/** Aba aberta: um dos temas ou a lista dos exclusivos. */
export type AbaDicas = TemaDica | 'exclusivos';

const TEXT = {
  pt: {
    voltar: 'Voltar ao painel',
    titulo: 'Dicas OneSugar',
    sub: 'Conteúdos escolhidos para quem anuncia: primeiros passos, segurança, atendimento e bem-estar.',
    temas: 'Temas',
    exclusivos: 'Exclusivos Plus e VIP',
    exclusivosBloqueado: 'Vídeos, entrevistas e materiais só para anunciantes dos planos Plus e VIP.',
    exclusivosEmBreve: 'Vídeos, entrevistas e materiais só para anunciantes. Os primeiros chegam em breve.',
    exclusivosDisponiveis: (n: number) => (n === 1 ? '1 conteúdo só para anunciantes.' : `${n} conteúdos só para anunciantes.`),
    verPlanos: 'Ver planos',
    verExclusivos: 'Ver exclusivos',
    emBreve: 'Em breve',
    temaEmBreve: 'Novas dicas deste tema chegam em breve.',
    tipo: { blog: 'Artigo do blog', site: 'No site', exclusivo: 'Exclusivo' },
    notaIdioma: null,
  },
  en: {
    voltar: 'Back to dashboard',
    titulo: 'OneSugar tips',
    sub: 'Content picked for advertisers: first steps, safety, quality of service and wellbeing.',
    temas: 'Topics',
    exclusivos: 'Plus and VIP exclusives',
    exclusivosBloqueado: 'Videos, interviews and materials only for advertisers on the Plus and VIP plans.',
    exclusivosEmBreve: 'Videos, interviews and materials just for advertisers. The first ones are coming soon.',
    exclusivosDisponiveis: (n: number) => (n === 1 ? '1 item just for advertisers.' : `${n} items just for advertisers.`),
    verPlanos: 'See plans',
    verExclusivos: 'See exclusives',
    emBreve: 'Coming soon',
    temaEmBreve: 'New tips on this topic are coming soon.',
    tipo: { blog: 'Blog article', site: 'On the site', exclusivo: 'Exclusive' },
    notaIdioma: 'Blog articles are in Portuguese.',
  },
} as const;

const ICONE_TEMA: Record<TemaDica, LucideIcon> = {
  comecar: Rocket,
  seguranca: ShieldCheck,
  atendimento: HeartHandshake,
  'bem-estar': Leaf,
};

const CARTAO = 'rounded-2xl border border-border bg-card';

/**
 * Cartão compacto de uma dica: tipo, título e resumo em 2 linhas. O link
 * inteiro é clicável e leva data-dica-tema e data-dica-tipo, que o
 * components/cta-click-tracker.tsx usa para medir o clique no GA4
 * (evento dica_clique).
 */
function CartaoDica({ dica, locale }: { dica: Dica; locale: Locale }) {
  const t = TEXT[locale];
  const classe = `${CARTAO} group flex h-full flex-col p-3.5 transition-colors hover:border-rose-500/50`;
  const Seta = dica.tipo === 'blog' ? ExternalLink : ArrowRight;
  const corpo = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-semibold uppercase tracking-wide ${
            dica.tipo === 'exclusivo' ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {t.tipo[dica.tipo]}
        </span>
        <Seta className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-rose-500" />
      </span>
      <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug group-hover:text-rose-600 dark:group-hover:text-rose-400">
        {dica.titulo}
      </h3>
      {dica.resumo && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{dica.resumo}</p>}
    </>
  );
  if (dica.tipo === 'blog') {
    return (
      <a
        href={dica.href}
        target="_blank"
        rel="noopener"
        title={dica.resumo}
        className={classe}
        data-dica-tema={dica.tema}
        data-dica-tipo={dica.tipo}
      >
        {corpo}
      </a>
    );
  }
  return (
    <LocaleLink
      locale={locale}
      href={dica.href}
      title={dica.resumo}
      className={classe}
      data-dica-tema={dica.tema}
      data-dica-tipo={dica.tipo}
    >
      {corpo}
    </LocaleLink>
  );
}

function GrelhaDicas({ dicas, locale }: { dicas: Dica[]; locale: Locale }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {dicas.map((dica) => (
        <li key={`${dica.tema}:${dica.href}`}>
          <CartaoDica dica={dica} locale={locale} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Faixa curta dos exclusivos, logo abaixo das abas: convite para os planos
 * (Gratuito e Clássico), "Em breve" ou o atalho para a lista (Plus e VIP).
 */
function FaixaExclusivos({
  acesso,
  total,
  aberta,
  locale,
}: {
  acesso: boolean;
  total: number;
  aberta: boolean;
  locale: Locale;
}) {
  const t = TEXT[locale];
  const botao =
    'inline-flex w-fit shrink-0 items-center gap-1 self-start rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors sm:self-auto';
  let texto: string = t.exclusivosEmBreve;
  let acao: ReactNode = <span className={`${botao} border border-border font-normal text-muted-foreground`}>{t.emBreve}</span>;
  if (!acesso) {
    texto = t.exclusivosBloqueado;
    acao = (
      <LocaleLink locale={locale} href="/checkout" className={`${botao} bg-rose-600 text-white hover:bg-rose-500`}>
        <Lock className="h-3.5 w-3.5" />
        {t.verPlanos}
      </LocaleLink>
    );
  } else if (total > 0) {
    texto = t.exclusivosDisponiveis(total);
    acao = aberta ? null : (
      <LocaleLink
        locale={locale}
        href="/profile/dicas?tema=exclusivos"
        scroll={false}
        className={`${botao} bg-amber-500 text-black hover:bg-amber-400`}
        data-dica-aba="exclusivos"
      >
        {t.verExclusivos}
      </LocaleLink>
    );
  }
  return (
    <div
      id="exclusivos"
      className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/10 to-transparent p-3.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="flex items-start gap-2 text-sm">
        <Gem className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <span>
          <span className="font-semibold">{t.exclusivos}.</span>{' '}
          <span className="text-muted-foreground">{texto}</span>
        </span>
      </p>
      {acao}
    </div>
  );
}

/**
 * Página Dicas OneSugar do painel, um tema de cada vez (abas no topo, com o
 * tema no endereço: ?tema=seguranca). Só desenha: os dados chegam de
 * app/profile/dicas/page.tsx (lib/dicas.ts).
 */
export function PaginaDicas({
  publicas,
  exclusivas,
  acessoExclusivos,
  aba,
  locale,
}: {
  publicas: Dica[];
  exclusivas: Dica[];
  /** Plano Plus ou VIP. */
  acessoExclusivos: boolean;
  aba: AbaDicas;
  locale: Locale;
}) {
  const t = TEXT[locale];
  const verExclusivos = aba === 'exclusivos' && acessoExclusivos && exclusivas.length > 0;
  const tema: TemaDica = aba === 'exclusivos' ? TEMAS[0] : aba;
  const dicas = verExclusivos ? exclusivas : publicas.filter((d) => d.tema === tema);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <LocaleLink
        locale={locale}
        href="/profile"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.voltar}
      </LocaleLink>

      <header className="mt-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
          <Lightbulb className="h-7 w-7 text-amber-500" />
          {t.titulo}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">{t.sub}</p>
        {t.notaIdioma && <p className="mt-1 text-xs text-muted-foreground">{t.notaIdioma}</p>}
      </header>

      {/* Abas: no telemóvel ficam numa linha só, com deslize lateral. */}
      <nav
        aria-label={t.temas}
        className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {TEMAS.map((item) => {
          const Icone = ICONE_TEMA[item];
          const ativa = !verExclusivos && item === tema;
          const total = publicas.filter((d) => d.tema === item).length;
          return (
            <LocaleLink
              key={item}
              locale={locale}
              href={`/profile/dicas?tema=${item}`}
              scroll={false}
              aria-current={ativa ? 'page' : undefined}
              data-dica-aba={item}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                ativa
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : 'border-border hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-400'
              }`}
            >
              <Icone className={`h-4 w-4 ${ativa ? 'text-white' : 'text-rose-500'}`} />
              {NOME_TEMA[locale][item].titulo}
              <span className={`text-xs ${ativa ? 'text-white/80' : 'text-muted-foreground'}`}>{total}</span>
            </LocaleLink>
          );
        })}
      </nav>

      <FaixaExclusivos
        acesso={acessoExclusivos}
        total={exclusivas.length}
        aberta={verExclusivos}
        locale={locale}
      />

      <section className="mt-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          {verExclusivos ? (
            <>
              <Gem className="h-5 w-5 text-amber-500" />
              {t.exclusivos}
            </>
          ) : (
            <>
              {(() => {
                const Icone = ICONE_TEMA[tema];
                return <Icone className="h-5 w-5 text-rose-500" />;
              })()}
              {NOME_TEMA[locale][tema].titulo}
            </>
          )}
        </h2>
        {!verExclusivos && <p className="mb-3 mt-0.5 text-sm text-muted-foreground">{NOME_TEMA[locale][tema].texto}</p>}
        {dicas.length > 0 ? (
          <div className={verExclusivos ? 'mt-3' : ''}>
            <GrelhaDicas dicas={dicas} locale={locale} />
          </div>
        ) : (
          <p className={`${CARTAO} p-4 text-sm text-muted-foreground`}>{t.temaEmBreve}</p>
        )}
      </section>
    </div>
  );
}
