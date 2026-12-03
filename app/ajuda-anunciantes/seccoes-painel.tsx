import { CalendarClock, CreditCard, Gift, LayoutDashboard, Star } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import { FOTOS_POR_PLANO, VIDEOS_POR_PLANO } from '@/lib/limites-fotos';
import { SectionTitle, CheckList, Callout, Divider } from './ui';

/**
 * Secções do guia sobre o painel, os planos, a Sugar do Dia, as viagens e as
 * indicações, nas duas línguas (a página portuguesa e a inglesa usam esta).
 *
 * Tem de dizer o que o site faz: planos em lib/planos.ts e lib/limites-fotos.ts,
 * cobrança em db/queries/subscriptions.ts, Sugar do Dia em
 * db/queries/sugar-do-dia.ts, viagens em db/queries/viagens-sql.ts. Os preços
 * ficam de fora de propósito, como na página Anunciar: aparecem no painel.
 */
const TEXT = {
  pt: {
    painel: {
      titulo: 'O teu painel',
      intro: 'Depois de criares o perfil, o painel é o teu ponto de partida. Lá encontras:',
      itens: [
        'O estado do anúncio (no ar, pausado ou em revisão) e o selo de verificação',
        'O teu plano, os benefícios e a data em que renova ou termina',
        'As estatísticas: visualizações, contactos (cliques no WhatsApp e no Instagram), taxa de contacto e avaliação média',
        'Atalhos para editar o anúncio, as fotos, a verificação, a disponibilidade e as viagens',
        'A Sugar do Dia, as promoções e as indicações',
        'Pausar ou apagar o anúncio',
      ],
    },
    planos: {
      titulo: 'Planos e pagamentos',
      intro: 'Criar e publicar o perfil é gratuito. Os planos dão mais visibilidade, mais fotos e, no Plus e no VIP, vídeos, e escolhem-se no painel depois de o perfil ser aprovado (o selo de verificação não é obrigatório).',
      fotos: 'fotos',
      videos: (n: number) => (n === 0 ? 'sem vídeos' : n === 1 ? '1 vídeo' : `${n} vídeos`),
      nomes: { free: 'Gratuito', classic: 'Clássico', plus: 'Plus', vip: 'VIP' },
      regras: [
        'Os planos duram 7, 15 ou 30 dias e renovam-se sozinhos no fim de cada período, até cancelares no painel.',
        'Cancelar vale no fim do período já pago.',
        'Subir de plano cobra logo a diferença; descer ou encurtar a duração vale na renovação seguinte.',
        'Se o plano acabar ou desceres de plano, as fotos e os vídeos acima do novo limite ficam guardados mas não aparecem no perfil. Voltam a aparecer com um plano que os permita.',
        'Se a equipa puser o anúncio em revisão ou o pausar, a cobrança das renovações fica suspensa até o anúncio voltar ao ar.',
      ],
      pausa: 'Pausar o anúncio não pausa o plano: os dias continuam a contar e a renovação mantém-se. Se não quiseres renovar, cancela no painel.',
    },
    sugar: {
      titulo: 'Sugar do Dia',
      itens: [
        'Sê o centro das atenções: destaca o teu anúncio no topo da página inicial durante 24 horas.',
        'É um pagamento único, feito no painel, sem renovação automática.',
        'As compras entram numa fila por ordem de pagamento. No painel vês quantos destaques tens na fila e uma estimativa em dias.',
        'Se, na tua vez, o anúncio estiver pausado ou em revisão, passas a vez e ficas à frente quando voltares. Se saíres do ar a meio do dia, as horas que faltam ficam guardadas.',
        'Depois de uma compra, esperas 24 horas para poder comprar outra.',
      ],
    },
    viagens: {
      titulo: 'Viagens e disponibilidade',
      viagensTitulo: 'Viagens',
      viagens: [
        'Disponível nos planos Plus e VIP. No painel, indicas o destino e as datas. Tens uma viagem de cada vez, que podes alterar ou cancelar.',
        'Dentro de Portugal: durante as datas, o teu anúncio aparece também no distrito de destino, e continua no teu.',
        'Fora de Portugal: o anúncio continua visível, com "Em viagem até" a data de regresso.',
      ],
      dispTitulo: 'Disponibilidade',
      disp: [
        'Indicas os dias e as horas em que atendes (pode passar da meia-noite, ou ser o dia inteiro).',
        'Não aparecem no perfil: servem para os clientes te encontrarem com o filtro "Disponível agora".',
      ],
    },
    indicacoes: {
      titulo: 'Indicações e promoções',
      itens: [
        'Todas as anunciantes, incluindo as do plano gratuito, têm no painel um link de indicação só seu. Partilha-o com amigas que queiram anunciar.',
        'Quando uma amiga que se registou pelo teu link tem o perfil aprovado e paga um plano, ganhas 24 horas no Sugar do Dia.',
        'Reservas o teu Sugar do Dia quando quiseres, em "As minhas recompensas": entra na fila pela ordem normal.',
        'Na página de promoções, só para quem tem sessão iniciada, aparecem as campanhas e os descontos que estiverem a decorrer.',
      ],
    },
  },
  en: {
    painel: {
      titulo: 'Your dashboard',
      intro: 'Once your profile is created, the dashboard is your starting point. There you will find:',
      itens: [
        'Your listing status (live, paused or under review) and your verification badge',
        'Your plan, its benefits and the date it renews or ends',
        'Your stats: views, contacts (WhatsApp and Instagram clicks), contact rate and average rating',
        'Shortcuts to edit your listing, photos, verification, availability and travel',
        'Sugar of the Day, promotions and referrals',
        'Pausing or deleting your listing',
      ],
    },
    planos: {
      titulo: 'Plans and payments',
      intro: 'Creating and publishing your profile is free. Plans give you more visibility, more photos and, on Plus and VIP, videos, and you choose them in your dashboard once your profile is approved (the verified badge is not required).',
      fotos: 'photos',
      videos: (n: number) => (n === 0 ? 'no videos' : n === 1 ? '1 video' : `${n} videos`),
      nomes: { free: 'Free', classic: 'Classic', plus: 'Plus', vip: 'VIP' },
      regras: [
        'Plans last 7, 15 or 30 days and renew automatically at the end of each period until you cancel in your dashboard.',
        'Cancelling takes effect at the end of the period already paid for.',
        'Moving to a higher plan charges the difference straight away; moving down or to a shorter length takes effect at the next renewal.',
        'If your plan ends or you move down, photos and videos above the new limit are kept but not shown on your profile. They show again with a plan that allows them.',
        'If the team puts your listing under review or pauses it, renewal billing is on hold until your listing is live again.',
      ],
      pausa: 'Pausing your listing does not pause your plan: the days keep running and it still renews. If you do not want to renew, cancel in your dashboard.',
    },
    sugar: {
      titulo: 'Sugar of the Day',
      itens: [
        'Be the centre of attention: feature your listing at the top of the home page for 24 hours.',
        'It is a one-off payment, made in your dashboard, with no automatic renewal.',
        'Purchases join a queue in order of payment. Your dashboard shows how many features you have in the queue and an estimate in days.',
        'If your listing is paused or under review when your turn comes, you skip it and move to the front once you are back. If you go offline during the day, the remaining hours are kept.',
        'After a purchase, you wait 24 hours before you can buy another.',
      ],
    },
    viagens: {
      titulo: 'Travel and availability',
      viagensTitulo: 'Travel',
      viagens: [
        'Available on the Plus and VIP plans. In your dashboard, enter your destination and dates. You can have one trip at a time, which you can change or cancel.',
        'Within Portugal: during those dates, your listing also shows in the destination district, and stays in yours.',
        'Outside Portugal: your listing stays visible, with "Travelling until" your return date.',
      ],
      dispTitulo: 'Availability',
      disp: [
        'Enter the days and hours you work (it can go past midnight, or be all day).',
        'They are not shown on your profile: they let clients find you with the "Available now" filter.',
      ],
    },
    indicacoes: {
      titulo: 'Referrals and promotions',
      itens: [
        'Every advertiser, including those on the free plan, has a referral link in her dashboard that is hers alone. Share it with friends who want to advertise.',
        'When a friend who signed up through your link has her profile approved and pays for a plan, you get 24 hours of Sugar of the Day.',
        'Book your Sugar of the Day whenever you like, under "My rewards": it joins the queue in the usual order.',
        'The promotions page, for signed-in users, shows the campaigns and discounts that are running.',
      ],
    },
  },
} as const;

const PLANOS = ['free', 'classic', 'plus', 'vip'] as const;

export function SeccoesPainel({ locale, inicio }: { locale: Locale; inicio: number }) {
  const t = TEXT[locale];
  const n = (i: number) => String(inicio + i).padStart(2, '0');

  return (
    <>
      <section>
        <SectionTitle id="painel" eyebrow={n(0)} title={t.painel.titulo} icon={<LayoutDashboard className="h-4 w-4" />} />
        <p className="text-sm text-muted-foreground mb-4">{t.painel.intro}</p>
        <CheckList ok items={[...t.painel.itens]} />
      </section>

      <Divider />

      <section>
        <SectionTitle id="planos" eyebrow={n(1)} title={t.planos.titulo} icon={<CreditCard className="h-4 w-4" />} />
        <p className="text-sm text-muted-foreground mb-5">{t.planos.intro}</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {PLANOS.map((p) => (
            <div
              key={p}
              className={`rounded-xl border px-4 py-4 text-center ${
                p === 'free' ? 'border-border bg-card' : 'border-emerald-500/30 bg-emerald-500/5'
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t.planos.nomes[p]}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{FOTOS_POR_PLANO[p]}</p>
              <p className="text-xs text-muted-foreground">{t.planos.fotos}</p>
              <p className="text-xs text-muted-foreground">{t.planos.videos(VIDEOS_POR_PLANO[p])}</p>
            </div>
          ))}
        </div>
        <CheckList ok items={[...t.planos.regras]} />
        <div className="mt-5">
          <Callout>{t.planos.pausa}</Callout>
        </div>
      </section>

      <Divider />

      <section>
        <SectionTitle id="sugar-do-dia" eyebrow={n(2)} title={t.sugar.titulo} icon={<Star className="h-4 w-4" />} />
        <CheckList ok items={[...t.sugar.itens]} />
      </section>

      <Divider />

      <section>
        <SectionTitle id="viagens" eyebrow={n(3)} title={t.viagens.titulo} icon={<CalendarClock className="h-4 w-4" />} />
        <p className="text-sm font-semibold text-foreground mb-3">{t.viagens.viagensTitulo}</p>
        <CheckList ok items={[...t.viagens.viagens]} />
        <p className="text-sm font-semibold text-foreground mt-6 mb-3">{t.viagens.dispTitulo}</p>
        <CheckList ok items={[...t.viagens.disp]} />
      </section>

      <Divider />

      <section>
        <SectionTitle id="indicacoes" eyebrow={n(4)} title={t.indicacoes.titulo} icon={<Gift className="h-4 w-4" />} />
        <CheckList ok items={[...t.indicacoes.itens]} />
      </section>
    </>
  );
}
