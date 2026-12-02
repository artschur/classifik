import { CheckCircle2, Star } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import type { EstadoSugarDoDia } from '@/db/queries/sugar-do-dia';
import { PRECO_SUGAR_DO_DIA_EUROS } from '@/lib/sugar-do-dia';

const TEXT = {
  pt: {
    titulo: 'Sugar do Dia',
    comprar: 'Ativar Sugar do Dia',
    // Sem nada reservado
    disponivel: 'Próximo destaque disponível',
    disponivelEm: (d: number) => (d === 1 ? 'Próxima disponibilidade: daqui a cerca de 1 dia' : `Próxima disponibilidade: daqui a cerca de ${d} dias`),
    chamada: 'Seja o centro das atenções!',
    chamadaTexto: (preco: number) =>
      `Destaque o seu anúncio no topo da página inicial da OneSugar durante 24 horas, por apenas ${preco} €.`,
    // Na fila
    reservado: 'Reserva confirmada',
    reservadoTitulo: 'O seu momento de brilhar está a chegar!',
    naFila: (n: number) => (n === 1 ? 'Tem 1 destaque reservado na fila.' : `Tem ${n} destaques reservados na fila.`),
    previsao: 'Previsão de início',
    previsaoDias: (d: number) =>
      d <= 0 ? 'Ainda hoje.' : d === 1 ? 'Dentro de aproximadamente 1 dia.' : `Dentro de aproximadamente ${d} dias.`,
    // Em destaque
    ativo: 'Destaque ativo',
    ativoTitulo: 'Hoje, o destaque é seu!',
    ativoTexto: 'O seu anúncio está em destaque no topo da página inicial.',
    terminaEm: 'Termina em',
    // Comum
    espera: (hora: string) => `Poderá reservar um novo destaque a partir de ${hora}.`,
    porAprovar: 'Fica disponível assim que o perfil for aprovado.',
    pausado: 'Enquanto o anúncio estiver pausado, a sua vez fica guardada: aparece quando voltar ao ar.',
    avisoOk: 'Pagamento recebido. O seu destaque entra na fila dentro de instantes.',
    avisoEspera: 'Só pode comprar outro destaque 24 horas depois da última compra.',
    avisoPorAprovar: 'O Sugar do Dia fica disponível depois de o perfil ser aprovado.',
    regra: 'Pagamento único, sem renovação automática. Quem compra primeiro aparece primeiro, por ordem de compra.',
  },
  en: {
    titulo: 'Sugar of the Day',
    comprar: 'Get Sugar of the Day',
    disponivel: 'Next feature available',
    disponivelEm: (d: number) => (d === 1 ? 'Next availability: in about 1 day' : `Next availability: in about ${d} days`),
    chamada: 'Be the centre of attention!',
    chamadaTexto: (preco: number) =>
      `Feature your listing at the top of the OneSugar home page for 24 hours, for only €${preco}.`,
    reservado: 'Booking confirmed',
    reservadoTitulo: 'Your moment to shine is coming!',
    naFila: (n: number) => (n === 1 ? 'You have 1 feature booked in the queue.' : `You have ${n} features booked in the queue.`),
    previsao: 'Expected start',
    previsaoDias: (d: number) => (d <= 0 ? 'Later today.' : d === 1 ? 'In about 1 day.' : `In about ${d} days.`),
    ativo: 'Feature live',
    ativoTitulo: 'Today, the spotlight is yours!',
    ativoTexto: 'Your listing is featured at the top of the home page.',
    terminaEm: 'Ends',
    espera: (hora: string) => `You can book a new feature from ${hora}.`,
    porAprovar: 'Available as soon as your profile is approved.',
    pausado: 'While your listing is paused, your turn is kept: you appear once it is live again.',
    avisoOk: 'Payment received. Your feature joins the queue in a moment.',
    avisoEspera: 'You can only buy another feature 24 hours after your last purchase.',
    avisoPorAprovar: 'Sugar of the Day becomes available once your profile is approved.',
    regra: 'One-off payment, no automatic renewal. First come, first served, in order of purchase.',
  },
} as const;

function hora(data: Date, locale: Locale) {
  return data.toLocaleString(locale === 'en' ? 'en-GB' : 'pt-PT', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Lisbon',
  });
}

/** Endereço da compra (rota da API, fora do /en: o idioma vai na query). */
export function linkCompraSugarDoDia(locale: Locale) {
  return `/api/sugar-do-dia${locale === 'en' ? '?lang=en' : ''}`;
}

/** Botão dourado da compra; pulsa quando há um destaque que ela pode comprar já. */
export function BotaoSugarDoDia({ texto, pulsar, locale }: { texto: string; pulsar: boolean; locale: Locale }) {
  return (
    <a
      href={linkCompraSugarDoDia(locale)}
      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 font-bold text-neutral-900 shadow-md transition hover:from-amber-300 hover:to-amber-400 ${
        pulsar ? 'os-pulso-dourado' : ''
      }`}
    >
      <Star className="h-4 w-4 fill-neutral-900" />
      {texto}
    </a>
  );
}

function Estado({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
      <CheckCircle2 className="h-4 w-4" />
      {children}
    </p>
  );
}

/**
 * Cartão da Sugar do Dia no painel, com os três estados: sem nada reservado
 * (com a próxima disponibilidade), reserva na fila (com a previsão) e destaque
 * ativo (com a hora do fim). Estados a verde, botão dourado.
 */
export function CartaoSugarDoDia({
  estado,
  aprovado,
  pausado,
  aviso,
  locale,
}: {
  estado: EstadoSugarDoDia | null;
  aprovado: boolean;
  pausado: boolean;
  /** Vem do regresso do pagamento ou da rota de compra (?sugar=...). */
  aviso?: string;
  locale: Locale;
}) {
  const t = TEXT[locale];
  const textoAviso =
    aviso === 'ok' ? t.avisoOk : aviso === 'espera' ? t.avisoEspera : aviso === 'por-aprovar' ? t.avisoPorAprovar : null;
  const podeComprar = aprovado && estado !== null && !estado.podeComprarApartirDe;
  const pulsar = podeComprar && Boolean(estado?.oportunidade);

  let corpo: React.ReactNode;
  if (estado?.emDestaqueAte) {
    corpo = (
      <>
        <Estado>{t.ativo}</Estado>
        <p className="mt-2 font-bold">{t.ativoTitulo}</p>
        <p className="text-sm">{t.ativoTexto}</p>
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">{t.terminaEm}</p>
          <p className="text-lg font-bold">{hora(estado.emDestaqueAte, locale)}</p>
        </div>
      </>
    );
  } else if (estado && estado.naFila > 0) {
    corpo = (
      <>
        <Estado>{t.reservado}</Estado>
        <p className="mt-2 font-bold">{t.reservadoTitulo}</p>
        <p className="text-sm">{t.naFila(estado.naFila)}</p>
        {estado.diasAteAparecer !== null && (
          <div className="mt-3 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">{t.previsao}</p>
            <p className="font-bold">{t.previsaoDias(estado.diasAteAparecer)}</p>
          </div>
        )}
        {pausado && <p className="mt-2 text-xs text-muted-foreground">{t.pausado}</p>}
      </>
    );
  } else {
    corpo = (
      <>
        {estado &&
          (estado.oportunidade || estado.proximaDisponibilidadeDias === 0 ? (
            <Estado>{t.disponivel}</Estado>
          ) : (
            <p className="mt-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              {t.disponivelEm(estado.proximaDisponibilidadeDias)}
            </p>
          ))}
        <p className="mt-2 font-bold">{t.chamada}</p>
        <p className="text-sm">{t.chamadaTexto(PRECO_SUGAR_DO_DIA_EUROS)}</p>
      </>
    );
  }

  return (
    <section
      id="sugar-do-dia"
      className="scroll-mt-24 rounded-2xl border border-amber-500/60 bg-gradient-to-br from-amber-500/15 via-emerald-500/5 to-transparent p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Star className="h-5 w-5 text-amber-500" />
          {t.titulo}
        </h2>
        <span className="text-lg font-bold text-amber-600 dark:text-amber-400">{PRECO_SUGAR_DO_DIA_EUROS} €</span>
      </div>

      {textoAviso && <p className="mt-3 rounded-lg bg-background/70 px-3 py-2 text-sm font-medium">{textoAviso}</p>}

      {corpo}

      <div className="mt-4 space-y-2">
        {!aprovado ? (
          <p className="text-sm text-muted-foreground">{t.porAprovar}</p>
        ) : podeComprar ? (
          <BotaoSugarDoDia texto={t.comprar} pulsar={pulsar} locale={locale} />
        ) : null}
        {estado?.podeComprarApartirDe && (
          <p className="text-xs text-muted-foreground">{t.espera(hora(estado.podeComprarApartirDe, locale))}</p>
        )}
        <p className="text-xs text-muted-foreground">{t.regra}</p>
      </div>
    </section>
  );
}

const TEXT_AVISO = {
  pt: {
    titulo: 'Não perca esta oportunidade!',
    texto:
      'Temos uma nova disponibilidade no Sugar do Dia. Garanta o seu destaque e dê mais visibilidade ao seu anúncio durante 24 horas.',
    botao: 'Aproveitar oportunidade',
  },
  en: {
    titulo: 'Do not miss this opportunity!',
    texto: 'A Sugar of the Day spot has just opened up. Secure your feature and give your listing more visibility for 24 hours.',
    botao: 'Take the opportunity',
  },
} as const;

/**
 * Aviso no topo do painel quando há lugar na Sugar do Dia (ninguém na fila e
 * o destaque atual a acabar) e ela pode comprar. Desaparece sozinho quando
 * alguém reserva, porque deixa de haver oportunidade.
 */
export function AvisoOportunidadeSugar({ locale }: { locale: Locale }) {
  const t = TEXT_AVISO[locale];
  return (
    <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-500/60 bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="flex items-center gap-2 font-bold">
          <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
          {t.titulo}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{t.texto}</p>
      </div>
      <div className="shrink-0 sm:w-64">
        <BotaoSugarDoDia texto={t.botao} pulsar locale={locale} />
      </div>
    </section>
  );
}
