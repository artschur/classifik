import {
  BadgeCheck,
  Calculator,
  CalendarClock,
  Camera,
  CheckCircle2,
  Crown,
  Gem,
  Gift,
  Lightbulb,
  Lock,
  MapPin,
  Megaphone,
  Pencil,
  Plane,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import type { Locale } from '@/lib/i18n';
import { NOME_PLANO, beneficiosPlano, planoDoPainel, temExtrasDoPlano } from '@/lib/beneficios-planos';
import { FOTOS_POR_PLANO, VIDEOS_POR_PLANO, limiteEmTexto } from '@/lib/limites-fotos';
import type { ResumoPainel } from '@/db/queries/painel';

const TEXT = {
  pt: {
    meuPerfil: 'Meu perfil',
    verificada: 'Verificada',
    naoVerificada: 'Não verificada',
    estado: {
      ativo: 'Anúncio no ar',
      pausado: 'Anúncio pausado',
      revisao: 'Em revisão pela equipa',
      recusado: 'Recusado: precisa de correção',
    },
    editarPerfil: 'Editar perfil',
    verPerfil: 'Ver anúncio',
    meuPlano: 'Meu plano',
    renovaA: 'Renova a',
    terminaA: 'Termina a',
    gerirPlano: 'Gerir plano',
    verPlanos: 'Ver planos',
    gratisTitulo: 'O seu plano é gratuito',
    gratisTexto:
      'Dê mais destaque ao seu anúncio! Descubra os nossos planos e aproveite mais visibilidade, prioridade nas pesquisas e benefícios exclusivos.',
    audio: 'áudio de apresentação',
    soPlanosPagos: 'Plus e VIP',
    planosDepoisAprovacao: 'Os planos ficam disponíveis assim que o perfil for aprovado.',
    atalhos: {
      anuncio: ['Meu anúncio', 'Edite a descrição, o preço e os contactos.', 'Gerir'],
      fotos: ['Fotos e vídeos', 'Adicione, ordene e enquadre as suas fotos.', 'Gerir'],
      verificacaoFeita: ['Verificação', 'O seu perfil tem o selo de verificada.', 'Concluída'],
      verificacaoPorFazer: ['Verificação', 'Obtenha o selo e transmita mais confiança.', 'Verificar'],
      disponibilidade: ['Disponibilidade', 'Os dias e as horas em que atende.', 'Configurar'],
      viagens: ['Viagens', 'Diga onde vai estar e quando.', 'Configurar'],
      calculadora: ['Calculadora', 'Calcule quanto pode ganhar.', 'Abrir'],
      indicacoes: ['Indicações', 'Indique amigas e ganhe Sugar do Dia.', 'Ver'],
      conteudos: ['Conteúdos exclusivos', 'Materiais e dicas só para anunciantes.', 'Ver'],
    },
    promocoesTitulo: 'Promoções OneSugar',
    promocoesTexto: 'Campanhas ativas, descontos e vantagens exclusivas.',
    verPromocoes: 'Ver promoções',
    planosTitulo: 'Nossos planos',
    planosTexto: 'Conheça os planos Clássico, Plus e VIP e escolha o ideal para si.',
    comunidadeTitulo: 'Comunidade OneSugar',
    comunidadeTexto:
      'Um grupo no Telegram para as anunciantes conversarem, trocarem experiências e saberem das novidades.',
    comunidadeBloqueada: 'Para entrar na comunidade é preciso ter o plano Plus ou VIP.',
    emBreve: 'Em breve',
    dicasTitulo: 'Dicas OneSugar',
    dicasTexto: 'Aumente a visibilidade do seu anúncio e consiga mais contactos.',
    verDicas: 'Ver dicas',
  },
  en: {
    meuPerfil: 'My profile',
    verificada: 'Verified',
    naoVerificada: 'Not verified',
    estado: {
      ativo: 'Listing live',
      pausado: 'Listing paused',
      revisao: 'Under review by the team',
      recusado: 'Declined: needs changes',
    },
    editarPerfil: 'Edit profile',
    verPerfil: 'View listing',
    meuPlano: 'My plan',
    renovaA: 'Renews on',
    terminaA: 'Ends on',
    gerirPlano: 'Manage plan',
    verPlanos: 'See plans',
    gratisTitulo: 'Your plan is free',
    gratisTexto:
      'Give your listing more prominence! Discover our plans and enjoy more visibility, priority in search and exclusive perks.',
    audio: 'audio introduction',
    soPlanosPagos: 'Plus and VIP',
    planosDepoisAprovacao: 'Plans become available as soon as your profile is approved.',
    atalhos: {
      anuncio: ['My listing', 'Edit your description, rate and contacts.', 'Manage'],
      fotos: ['Photos and videos', 'Add, reorder and frame your photos.', 'Manage'],
      verificacaoFeita: ['Verification', 'Your profile has the verified badge.', 'Done'],
      verificacaoPorFazer: ['Verification', 'Get the badge and build more trust.', 'Verify'],
      disponibilidade: ['Availability', 'The days and hours you work.', 'Set up'],
      viagens: ['Travel', 'Tell clients where you will be and when.', 'Set up'],
      calculadora: ['Calculator', 'Work out how much you could earn.', 'Open'],
      indicacoes: ['Referrals', 'Refer friends and earn Sugar of the Day.', 'View'],
      conteudos: ['Exclusive content', 'Materials and tips just for advertisers.', 'See'],
    },
    promocoesTitulo: 'OneSugar promotions',
    promocoesTexto: 'Active campaigns, discounts and exclusive perks.',
    verPromocoes: 'See promotions',
    planosTitulo: 'Our plans',
    planosTexto: 'Compare the Classic, Plus and VIP plans and choose the right one for you.',
    comunidadeTitulo: 'OneSugar community',
    comunidadeTexto: 'A Telegram group where advertisers chat, share experiences and hear the news first.',
    comunidadeBloqueada: 'You need the Plus or VIP plan to join the community.',
    emBreve: 'Coming soon',
    dicasTitulo: 'OneSugar tips',
    dicasTexto: 'Boost your listing visibility and get more contacts.',
    verDicas: 'See tips',
  },
} as const;

const CARTAO = 'rounded-2xl border border-border bg-card p-4 sm:p-5';
const BOTAO =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500';
const BOTAO_SECUNDARIO =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/50 px-3 py-1.5 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400';

function formatarData(data: Date, locale: Locale) {
  return data.toLocaleDateString(locale === 'en' ? 'en-GB' : 'pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Europe/Lisbon',
  });
}

export function CartaoPerfil({ resumo, locale }: { resumo: ResumoPainel; locale: Locale }) {
  const t = TEXT[locale];
  const corEstado =
    resumo.estado === 'ativo'
      ? 'bg-emerald-500'
      : resumo.estado === 'pausado'
        ? 'bg-neutral-400'
        : resumo.estado === 'revisao'
          ? 'bg-amber-500'
          : 'bg-red-500';
  return (
    <section className={`${CARTAO} flex gap-4`}>
      <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:h-36 sm:w-28">
        {resumo.capa ? (
          // eslint-disable-next-line @next/next/no-img-element -- miniatura com o enquadramento dela
          <img
            src={resumo.capa.url}
            alt=""
            className="h-full w-full object-cover"
            style={{
              objectPosition: `${resumo.capa.focalX}% ${resumo.capa.focalY}%`,
              transform: `scale(${resumo.capa.zoom / 100})`,
              transformOrigin: `${resumo.capa.focalX}% ${resumo.capa.focalY}%`,
            }}
          />
        ) : (
          <Camera className="absolute inset-0 m-auto h-6 w-6 text-muted-foreground" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{t.meuPerfil}</h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
              resumo.selo ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'
            }`}
          >
            {resumo.selo ? <BadgeCheck className="h-3.5 w-3.5" /> : null}
            {resumo.selo ? t.verificada : t.naoVerificada}
          </span>
        </div>
        <p className="mt-2 truncate font-medium">{resumo.nome}</p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4" />
          {resumo.cidade}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm">
          <span className={`h-2.5 w-2.5 rounded-full ${corEstado}`} />
          {t.estado[resumo.estado]}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <LocaleLink locale={locale} href="/companions/register" className={BOTAO_SECUNDARIO}>
            <Pencil className="h-4 w-4" />
            {t.editarPerfil}
          </LocaleLink>
          {resumo.estado === 'ativo' && (
            <LocaleLink locale={locale} href={`/companions/${resumo.id}`} className={BOTAO_SECUNDARIO}>
              {t.verPerfil}
            </LocaleLink>
          )}
        </div>
      </div>
    </section>
  );
}

export function CartaoPlano({ resumo, locale }: { resumo: ResumoPainel; locale: Locale }) {
  const t = TEXT[locale];
  const plano = planoDoPainel(resumo.plano);
  const portal = `/api/portal${locale === 'en' ? '?lang=en' : ''}`;

  if (plano === 'free') {
    return (
      <section className={`${CARTAO} border-rose-500/40 bg-gradient-to-br from-rose-500/10 to-transparent`}>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Crown className="h-5 w-5 text-amber-500" />
          {t.gratisTitulo}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.gratisTexto}</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {(['classic', 'plus', 'vip'] as const).map((p) => (
            <li key={p} className="rounded-xl border border-border bg-background/60 p-2.5 text-center">
              <p className="font-semibold">{NOME_PLANO[locale][p]}</p>
              <p className="text-xs text-muted-foreground">{limiteEmTexto(FOTOS_POR_PLANO[p], VIDEOS_POR_PLANO[p], locale)}</p>
              {p === 'vip' && <p className="text-xs text-muted-foreground">+ {t.audio}</p>}
            </li>
          ))}
        </ul>
        <div className="mt-3">
          {resumo.aprovado ? (
            <LocaleLink locale={locale} href="/checkout" className={BOTAO}>
              {t.verPlanos}
            </LocaleLink>
          ) : (
            <p className="text-sm text-muted-foreground">{t.planosDepoisAprovacao}</p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={`${CARTAO} border-amber-500/40 bg-gradient-to-br from-amber-500/10 to-transparent`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{t.meuPlano}</p>
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <Crown className="h-6 w-6 text-amber-500" />
            {NOME_PLANO[locale][plano]}
          </h2>
        </div>
        {resumo.planoAte && (
          <p className="text-right text-xs text-muted-foreground">
            {resumo.planoTermina ? t.terminaA : t.renovaA}
            <br />
            <span className="text-sm font-semibold text-foreground">{formatarData(resumo.planoAte, locale)}</span>
          </p>
        )}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {beneficiosPlano(plano, locale).map((b) => (
          <li key={b} className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            {b}
          </li>
        ))}
      </ul>
      <div className="mt-3">
        {resumo.stripeCustomerId ? (
          <a href={portal} className={BOTAO}>
            {t.gerirPlano}
          </a>
        ) : (
          <LocaleLink locale={locale} href="/checkout" className={BOTAO}>
            {t.verPlanos}
          </LocaleLink>
        )}
      </div>
    </section>
  );
}

type Atalho = {
  icone: LucideIcon;
  textos: readonly [string, string, string];
  href: string | null;
  destaque?: 'verde';
  /** Só nos planos Plus e VIP e ela não os tem: cadeado e convite para os planos. */
  bloqueado?: boolean;
};

export function Atalhos({ resumo, locale }: { resumo: ResumoPainel; locale: Locale }) {
  const t = TEXT[locale];
  const a = t.atalhos;
  // Viagens, Conteúdos exclusivos e Comunidade são dos planos Plus e VIP. O
  // cadeado aparece no Gratuito e no Clássico.
  const bloqueado = !temExtrasDoPlano(resumo.plano);
  const atalhos: Atalho[] = [
    { icone: Pencil, textos: a.anuncio, href: '/companions/register' },
    { icone: Camera, textos: a.fotos, href: '/companions/register?secao=fotos' },
    // Com o selo, a página da verificação manda de volta para o painel: não
    // há nada a abrir.
    resumo.selo
      ? { icone: ShieldCheck, textos: a.verificacaoFeita, href: null, destaque: 'verde' }
      : { icone: ShieldCheck, textos: a.verificacaoPorFazer, href: '/companions/verification' },
    { icone: CalendarClock, textos: a.disponibilidade, href: '/profile/disponibilidade' },
    { icone: Plane, textos: a.viagens, href: '/profile/viagens', bloqueado },
    { icone: Calculator, textos: a.calculadora, href: '/quanto-ganha-acompanhante' },
    { icone: Gift, textos: a.indicacoes, href: '/profile/indicacoes' },
    { icone: Gem, textos: a.conteudos, href: '/profile/dicas#exclusivos', bloqueado },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {atalhos.map(({ icone: Icone, textos: [titulo, texto, botao], href, destaque, bloqueado }) => (
        <li key={titulo} className={`${CARTAO} flex flex-col items-center p-3 text-center sm:p-4`}>
          <span className="relative">
            <Icone className={`h-6 w-6 ${destaque === 'verde' ? 'text-emerald-500' : 'text-rose-500'}`} />
            {bloqueado && <Lock className="absolute -right-3 -top-1 h-3.5 w-3.5 text-muted-foreground" />}
          </span>
          <h3 className="mt-2 text-sm font-semibold">{titulo}</h3>
          <p className="mt-0.5 flex-1 text-xs text-muted-foreground">{texto}</p>
          {bloqueado ? (
            <LocaleLink locale={locale} href="/checkout" className={`${BOTAO_SECUNDARIO} mt-2 w-full`}>
              <Lock className="h-3.5 w-3.5" />
              {t.soPlanosPagos}
            </LocaleLink>
          ) : href ? (
            <LocaleLink locale={locale} href={href} className={`${BOTAO_SECUNDARIO} mt-2 w-full`}>
              {botao}
            </LocaleLink>
          ) : destaque === 'verde' ? (
            <span className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {botao}
            </span>
          ) : (
            <span className="mt-2 w-full rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground">
              {botao}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function CartaoPromocoes({ locale }: { locale: Locale }) {
  const t = TEXT[locale];
  return (
    <section className={CARTAO}>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Megaphone className="h-5 w-5 text-rose-500" />
        {t.promocoesTitulo}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.promocoesTexto}</p>
      <LocaleLink locale={locale} href="/promocoes" className={`${BOTAO} mt-3`}>
        {t.verPromocoes}
      </LocaleLink>
    </section>
  );
}

export function CartaoNossosPlanos({ locale }: { locale: Locale }) {
  const t = TEXT[locale];
  return (
    <section className={CARTAO}>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Crown className="h-5 w-5 text-amber-500" />
        {t.planosTitulo}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.planosTexto}</p>
      <LocaleLink locale={locale} href="/checkout" className={`${BOTAO} mt-3`}>
        {t.verPlanos}
      </LocaleLink>
    </section>
  );
}

/**
 * Comunidade no Telegram, só nos planos Plus e VIP. O grupo ainda não
 * existe: quando existir, o link entra aqui no lugar do "Em breve".
 */
export function CartaoComunidade({ acesso, locale }: { acesso: boolean; locale: Locale }) {
  const t = TEXT[locale];
  return (
    <section className={CARTAO}>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Users className="h-5 w-5 text-rose-500" />
        {t.comunidadeTitulo}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.comunidadeTexto}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground">{t.emBreve}</span>
        {!acesso && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5" />
            {t.comunidadeBloqueada}
          </span>
        )}
      </div>
    </section>
  );
}

/** Leva à página Dicas OneSugar (app/profile/dicas), com as dicas por tema. */
export function CartaoDicas({ locale }: { locale: Locale }) {
  const t = TEXT[locale];
  return (
    <section className={CARTAO}>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Lightbulb className="h-5 w-5 text-amber-500" />
        {t.dicasTitulo}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.dicasTexto}</p>
      <LocaleLink locale={locale} href="/profile/dicas" className={`${BOTAO} mt-3`}>
        {t.verDicas}
      </LocaleLink>
    </section>
  );
}
