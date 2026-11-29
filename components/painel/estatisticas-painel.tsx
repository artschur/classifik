import { BarChart3, Eye, MessageCircle, Percent, Star } from 'lucide-react';
import { getSelfAnalytics } from '@/db/queries/analytics';
import { AnalyticsChart } from '@/components/analytics-chart';
import { AnalyticsTimeframe } from '@/components/timeframe-selection-analytics';
import type { Locale } from '@/lib/i18n';

const TEXT = {
  pt: {
    titulo: 'Estatísticas do meu anúncio',
    visualizacoes: 'Visualizações',
    contactos: 'Contactos',
    contactosNota: 'WhatsApp e Instagram',
    taxa: 'Taxa de contacto',
    avaliacao: 'Avaliação média',
    semAvaliacoes: 'Sem avaliações',
    avaliacoes: (n: number) => (n === 1 ? '1 avaliação' : `${n} avaliações`),
  },
  en: {
    titulo: 'My listing stats',
    visualizacoes: 'Views',
    contactos: 'Contacts',
    contactosNota: 'WhatsApp and Instagram',
    taxa: 'Contact rate',
    avaliacao: 'Average rating',
    semAvaliacoes: 'No reviews yet',
    avaliacoes: (n: number) => (n === 1 ? '1 review' : `${n} reviews`),
  },
} as const;

/**
 * As estatísticas de sempre (getSelfAnalytics), arrumadas para o painel:
 * visualizações, contactos (WhatsApp e Instagram somados), a taxa de contacto
 * e a avaliação média, com o gráfico diário por baixo.
 */
export async function EstatisticasPainel({
  companionId,
  days,
  locale,
  avaliacaoMedia,
  avaliacoes,
}: {
  companionId: number;
  days: number;
  locale: Locale;
  avaliacaoMedia: number | null;
  avaliacoes: number;
}) {
  const t = TEXT[locale];
  const dados = await getSelfAnalytics({ days, companionId });
  const visualizacoes = Number(dados.perfil.total) || 0;
  const contactos = (Number(dados.whatsapp.total) || 0) + (Number(dados.instagram.total) || 0);
  const taxa = visualizacoes > 0 ? (contactos / visualizacoes) * 100 : 0;
  const numero = new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'pt-PT');

  const blocos = [
    { icone: Eye, valor: numero.format(visualizacoes), rotulo: t.visualizacoes, nota: null },
    { icone: MessageCircle, valor: numero.format(contactos), rotulo: t.contactos, nota: t.contactosNota },
    { icone: Percent, valor: `${taxa.toFixed(1).replace('.', locale === 'en' ? '.' : ',')}%`, rotulo: t.taxa, nota: null },
    {
      icone: Star,
      valor: avaliacaoMedia === null ? '–' : `${avaliacaoMedia.toFixed(1)}/5`,
      rotulo: t.avaliacao,
      nota: avaliacaoMedia === null ? t.semAvaliacoes : t.avaliacoes(avaliacoes),
    },
  ];

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <BarChart3 className="h-5 w-5 text-rose-500" />
          {t.titulo}
        </h2>
        <div className="[&>div]:mb-0 [&_button]:h-8 [&_button]:px-3 [&_button]:text-xs">
          <AnalyticsTimeframe days={days} />
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {blocos.map(({ icone: Icone, valor, rotulo, nota }) => (
          <li key={rotulo} className="rounded-xl bg-muted/50 p-3 text-center">
            <Icone className="mx-auto h-5 w-5 text-rose-500" />
            <p className="mt-1 text-2xl font-bold">{valor}</p>
            <p className="text-sm">{rotulo}</p>
            {nota && <p className="text-xs text-muted-foreground">{nota}</p>}
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <AnalyticsChart analytics={dados} />
      </div>
    </section>
  );
}
