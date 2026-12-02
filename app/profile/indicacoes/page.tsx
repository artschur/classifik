import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { Gift, Star } from 'lucide-react';
import { db } from '@/db';
import { companionsTable } from '@/db/schema';
import { codigoDaAnunciante, recompensasDaAnunciante } from '@/db/queries/indicacoes';
import { emEsperaParaComprar } from '@/db/queries/sugar-do-dia';
import { getLocale } from '@/lib/locale.server';
import { localizeHref } from '@/lib/i18n';
import { linkIndicacao } from '@/lib/indicacoes';
import { LocaleLink } from '@/components/locale-link';
import { CopiarLink } from './copiar-link';
import { BotaoReservar } from './botao-reservar';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Indicações', robots: { index: false, follow: false } };

const TEXT = {
  pt: {
    titulo: 'Indicações OneSugar',
    sub: 'Indique uma amiga que queira anunciar e ganhe 24 horas no Sugar do Dia.',
    recompensaTitulo: 'A sua recompensa',
    recompensaNome: '24 horas no Sugar do Dia',
    recompensaTexto: 'O seu anúncio no topo da página inicial durante 24 horas, por cada indicação confirmada.',
    seuLink: 'O seu convite',
    copiar: 'Copiar',
    copiado: 'Copiado',
    porAprovar: 'O seu link de indicação fica disponível assim que o seu perfil for aprovado.',
    comoTitulo: 'Como funciona',
    como: [
      'Partilhe o seu link com uma amiga que queira anunciar.',
      'A sua amiga cria o perfil a partir do seu link e contrata um plano.',
      'Depois da aprovação do perfil dela e da confirmação do pagamento, recebe 24 horas no Sugar do Dia.',
      'Reserve o seu Sugar do Dia quando quiser: entra na fila por ordem de reserva.',
    ],
    recompensasTitulo: 'As minhas recompensas',
    confirmadas: 'Indicações confirmadas',
    porUtilizar: 'Sugar do Dia por utilizar',
    utilizadas: 'Sugar do Dia já utilizados',
    reservar: 'Reservar o meu Sugar do Dia',
    reservado: 'Sugar do Dia reservado',
    reservadoTexto: 'Entrou na fila. Acompanhe a previsão no cartão do Sugar do Dia, no painel.',
    erro: 'Não foi possível reservar',
    espera: 'Pode reservar outro destaque 24 horas depois do último.',
    voltar: 'Voltar ao painel',
  },
  en: {
    titulo: 'OneSugar referrals',
    sub: 'Refer a friend who wants to advertise and earn 24 hours of Sugar of the Day.',
    recompensaTitulo: 'Your reward',
    recompensaNome: '24 hours of Sugar of the Day',
    recompensaTexto: 'Your listing at the top of the home page for 24 hours, for each confirmed referral.',
    seuLink: 'Your invite',
    copiar: 'Copy',
    copiado: 'Copied',
    porAprovar: 'Your referral link becomes available as soon as your profile is approved.',
    comoTitulo: 'How it works',
    como: [
      'Share your link with a friend who wants to advertise.',
      'Your friend creates her profile from your link and takes out a plan.',
      'Once her profile is approved and her payment is confirmed, you get 24 hours of Sugar of the Day.',
      'Book your Sugar of the Day whenever you like: it joins the queue in booking order.',
    ],
    recompensasTitulo: 'My rewards',
    confirmadas: 'Confirmed referrals',
    porUtilizar: 'Sugar of the Day to use',
    utilizadas: 'Sugar of the Day used',
    reservar: 'Book my Sugar of the Day',
    reservado: 'Sugar of the Day booked',
    reservadoTexto: 'It has joined the queue. Follow the estimate on the Sugar of the Day card in your dashboard.',
    erro: 'Could not book',
    espera: 'You can book another feature 24 hours after the last one.',
    voltar: 'Back to dashboard',
  },
} as const;

const CARTAO = 'rounded-2xl border border-border bg-card p-5';

/**
 * Indicações: cada anunciante aprovada tem um link. Quando a amiga indicada
 * paga um plano, a indicação fica confirmada e vale 24 horas no Sugar do Dia,
 * que se reservam aqui e entram na fila como uma compra.
 */
export default async function IndicacoesPage() {
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  const [perfil] = await db
    .select({ id: companionsTable.id, aprovado: companionsTable.verified, recusado: companionsTable.rejected_at })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, userId))
    .limit(1);
  if (!perfil) redirect(localizeHref('/companions/register', locale));

  const aprovado = perfil.aprovado && !perfil.recusado;
  const [codigo, recompensas, emEspera] = await Promise.all([
    aprovado ? codigoDaAnunciante(perfil.id) : Promise.resolve(null),
    recompensasDaAnunciante(perfil.id),
    emEsperaParaComprar(perfil.id),
  ]);

  const linhas = [
    { rotulo: t.confirmadas, valor: recompensas.confirmadas, verde: false },
    { rotulo: t.porUtilizar, valor: recompensas.porUtilizar, verde: recompensas.porUtilizar > 0 },
    { rotulo: t.utilizadas, valor: recompensas.utilizadas, verde: false },
  ];

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
        <Gift className="h-7 w-7 text-rose-500" />
        {t.titulo}
      </h1>
      <p className="mt-1 text-muted-foreground">{t.sub}</p>

      <section className="mt-6 rounded-2xl border border-amber-500/50 bg-gradient-to-br from-amber-500/10 to-transparent p-5">
        <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">{t.recompensaTitulo}</p>
        <div className="mt-2 flex gap-3">
          <Star className="mt-0.5 h-6 w-6 shrink-0 fill-amber-400 text-amber-500" />
          <div>
            <p className="font-semibold">{t.recompensaNome}</p>
            <p className="text-sm text-muted-foreground">{t.recompensaTexto}</p>
          </div>
        </div>
      </section>

      <section className={`mt-4 ${CARTAO}`}>
        <h2 className="mb-2 font-semibold">{t.seuLink}</h2>
        {codigo ? (
          <CopiarLink link={linkIndicacao(codigo)} copiar={t.copiar} copiado={t.copiado} />
        ) : (
          <p className="text-sm text-muted-foreground">{t.porAprovar}</p>
        )}
      </section>

      <section className={`mt-4 ${CARTAO}`}>
        <h2 className="mb-2 font-semibold">{t.comoTitulo}</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {t.como.map((passo) => (
            <li key={passo}>{passo}</li>
          ))}
        </ol>
      </section>

      <section className={`mt-4 ${CARTAO}`}>
        <h2 className="mb-2 flex items-center gap-2 font-semibold">
          <Gift className="h-5 w-5 text-amber-500" />
          {t.recompensasTitulo}
        </h2>
        <ul className="divide-y divide-border">
          {linhas.map((l) => (
            <li key={l.rotulo} className="flex items-center justify-between py-2.5 text-sm">
              <span>{l.rotulo}</span>
              <span className={`text-lg font-bold ${l.verde ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>{l.valor}</span>
            </li>
          ))}
        </ul>
        {recompensas.porUtilizar > 0 && (
          <div className="mt-3 space-y-2">
            <BotaoReservar
              texto={t.reservar}
              feito={t.reservado}
              feitoTexto={t.reservadoTexto}
              erro={t.erro}
              desativado={!aprovado || emEspera}
            />
            {emEspera && <p className="text-xs text-muted-foreground">{t.espera}</p>}
          </div>
        )}
      </section>

      <LocaleLink locale={locale} href="/profile" className="mt-6 inline-block text-sm font-semibold text-rose-500 hover:underline">
        {t.voltar}
      </LocaleLink>
    </div>
  );
}
