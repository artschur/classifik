import { Star } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import type { EstadoSugarDoDia } from '@/db/queries/sugar-do-dia';
import { PRECO_SUGAR_DO_DIA_EUROS } from '@/lib/sugar-do-dia';

const TEXT = {
  pt: {
    titulo: 'Sugar do Dia',
    texto: 'Destaque o seu anúncio no topo da página inicial durante 24 horas.',
    comprar: 'Ativar Sugar do Dia',
    emDestaque: (hora: string) => `O seu anúncio está em destaque até ${hora}.`,
    naFila: (n: number) => (n === 1 ? 'Tem 1 destaque na fila.' : `Tem ${n} destaques na fila.`),
    estimativa: (dias: number) =>
      dias <= 0 ? 'Deve aparecer ainda hoje.' : dias === 1 ? 'Deve aparecer daqui a cerca de 1 dia.' : `Deve aparecer daqui a cerca de ${dias} dias.`,
    espera: (hora: string) => `Pode comprar outro destaque a partir de ${hora}.`,
    porAprovar: 'Fica disponível assim que o perfil for aprovado.',
    pausado: 'Enquanto o anúncio estiver pausado, a sua vez fica guardada: aparece quando voltar ao ar.',
    avisoOk: 'Pagamento recebido. O seu destaque entra na fila dentro de instantes.',
    avisoEspera: 'Só pode comprar outro destaque 24 horas depois da última compra.',
    avisoPorAprovar: 'A Sugar do Dia fica disponível depois de o perfil ser aprovado.',
    regra: 'Pagamento único. Quem compra primeiro aparece primeiro, por ordem de compra.',
  },
  en: {
    titulo: 'Sugar of the Day',
    texto: 'Feature your listing at the top of the home page for 24 hours.',
    comprar: 'Get Sugar of the Day',
    emDestaque: (hora: string) => `Your listing is featured until ${hora}.`,
    naFila: (n: number) => (n === 1 ? 'You have 1 feature in the queue.' : `You have ${n} features in the queue.`),
    estimativa: (dias: number) =>
      dias <= 0 ? 'It should appear later today.' : dias === 1 ? 'It should appear in about 1 day.' : `It should appear in about ${dias} days.`,
    espera: (hora: string) => `You can buy another feature from ${hora}.`,
    porAprovar: 'Available as soon as your profile is approved.',
    pausado: 'While your listing is paused, your turn is kept: you appear once it is live again.',
    avisoOk: 'Payment received. Your feature joins the queue in a moment.',
    avisoEspera: 'You can only buy another feature 24 hours after your last purchase.',
    avisoPorAprovar: 'Sugar of the Day becomes available once your profile is approved.',
    regra: 'One-off payment. First come, first served, in order of purchase.',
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

  return (
    <section
      id="sugar-do-dia"
      className="scroll-mt-24 rounded-2xl border border-amber-500/50 bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-transparent p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
          {t.titulo}
        </h2>
        <span className="rounded-full bg-amber-500/20 px-3 py-1 text-sm font-bold text-amber-700 dark:text-amber-300">
          {PRECO_SUGAR_DO_DIA_EUROS} €
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{t.texto}</p>

      {textoAviso && (
        <p className="mt-3 rounded-lg bg-background/70 px-3 py-2 text-sm font-medium">{textoAviso}</p>
      )}

      {estado && (
        <div className="mt-3 space-y-1 text-sm">
          {estado.emDestaqueAte && <p className="font-semibold">{t.emDestaque(hora(estado.emDestaqueAte, locale))}</p>}
          {estado.naFila > 0 && (
            <p>
              {t.naFila(estado.naFila)}{' '}
              {estado.diasAteAparecer !== null && !estado.emDestaqueAte && t.estimativa(estado.diasAteAparecer)}
            </p>
          )}
          {estado.naFila > 0 && pausado && <p className="text-muted-foreground">{t.pausado}</p>}
          {estado.podeComprarApartirDe && (
            <p className="text-muted-foreground">{t.espera(hora(estado.podeComprarApartirDe, locale))}</p>
          )}
        </div>
      )}

      <div className="mt-4">
        {!aprovado ? (
          <p className="text-sm text-muted-foreground">{t.porAprovar}</p>
        ) : podeComprar ? (
          // Rota da API (fora do /en): o idioma vai na query.
          <a
            href={`/api/sugar-do-dia${locale === 'en' ? '?lang=en' : ''}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2.5 font-bold text-white shadow-md transition hover:from-amber-400 hover:to-amber-500"
          >
            <Star className="h-4 w-4 fill-white" />
            {t.comprar}
          </a>
        ) : null}
        <p className="mt-2 text-xs text-muted-foreground">{t.regra}</p>
      </div>
    </section>
  );
}
