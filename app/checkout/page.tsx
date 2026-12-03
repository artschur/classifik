import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { isUserACompanion } from '@/db/queries/companions';
import { acessoAPlanos } from '@/db/queries/verificacao';
import { isAdmin } from '@/components/header';
import { ProductCard } from './productCard';
import { LocaleLink } from '@/components/locale-link';
import { getLocale } from '@/lib/locale.server';
import { localizeHref, type Locale } from '@/lib/i18n';
import { PLANOS, type DiasPlano, type PlanoPago } from '@/lib/planos';
import { FOTOS_POR_PLANO, VIDEOS_POR_PLANO } from '@/lib/limites-fotos';
import { hasActiveAd } from '@/db/queries/kv';
import { resumoPainel } from '@/db/queries/painel';
import { NOME_PLANO, planoDoPainel } from '@/lib/beneficios-planos';

/** Uma duração de um plano, como o cartão a mostra. */
export interface OpcaoProduto {
  dias: DiasPlano;
  precoId: string;
  /** Já formatado: "15 €". */
  preco: string;
  /** Em euros, para o begin_checkout do GA4. */
  valor: number;
}

export interface Product {
  plano: PlanoPago;
  name: string;
  description: string;
  benefits: string[];
  opcoes: OpcaoProduto[];
}

type TextoPlano = Omit<Product, 'opcoes'>;

/** As três durações de um plano, com os preços do catálogo (lib/planos.ts). */
function comOpcoes(texto: TextoPlano): Product {
  return {
    ...texto,
    opcoes: PLANOS[texto.plano].map((o) => ({
      dias: o.dias,
      precoId: o.precoId,
      preco: `${o.valor} €`,
      valor: o.valor,
    })),
  };
}

const products: TextoPlano[] = [
  {
    plano: 'classic',
    name: 'Clássico',
    description:
      'Presença estratégica com recursos essenciais para se destacar.',
    benefits: [
      'Destaque na listagem do distrito escolhida',
      'Exibição antes dos anúncios gratuitos',
      'Aparece no carrossel da página de localização do distrito',
      'Selo "CLÁSSICO" no perfil',
      `Até ${FOTOS_POR_PLANO.classic} fotos`,
    ],
  },
  {
    plano: 'plus',
    name: 'Plus',
    description:
      'Mais visibilidade e prioridade para o seu perfil.',
    benefits: [
      'Posição de maior destaque no distrito escolhida',
      'Prioridade nas buscas (acima de anúncios Clássico)',
      'Listagem acima dos perfis do plano Clássico',
      'Selo "PLUS" visível no seu perfil',
      `Até ${FOTOS_POR_PLANO.plus} fotos e ${VIDEOS_POR_PLANO.plus} vídeo`,
      'Suporte com atendimento prioritário',
      'Anúncio principal com mais chances de visualização',
      'Viagens: o seu anúncio aparece também no distrito para onde viaja',
      'Acesso à Comunidade e aos Conteúdos exclusivos OneSugar (em breve)',
    ],
  },
  {
    plano: 'vip',
    name: 'VIP',
    description:
      'Máximo destaque e prioridade total para o seu perfil.',
    benefits: [
      'Destaque absoluto no seu distrito',
      'Prioridade máxima nos resultados de busca',
      `Até ${FOTOS_POR_PLANO.vip} fotos e ${VIDEOS_POR_PLANO.vip} vídeos`,
      'Posição preferencial na seção de visitas por distrito',
      'Listado antes de todos os perfis do site',
      'Aparece no carrossel da página de localização da distrito',
      'Visibilidade superior aos planos Clássico e Plus',
      'Selo "VIP" exclusivo no seu perfil',
      'Possibilidade de gravar um áudio de apresentação',
      'Suporte premium com atendimento prioritário',
      'Acesso completo à lista de bloqueios/clientes indesejados',
      'Máxima exposição na plataforma',
      'Viagens: o seu anúncio aparece também no distrito para onde viaja',
      'Acesso à Comunidade e aos Conteúdos exclusivos OneSugar (em breve)',
    ],
  },
];

// Os mesmos planos, com o texto em inglês. Preços iguais (vêm do catálogo).
const productsEn: TextoPlano[] = [
  {
    plano: 'classic',
    name: 'Classic',
    description:
      'A strategic presence with the essential features to stand out.',
    benefits: [
      'Featured in the listing for your chosen district',
      'Shown before free listings',
      'Appears in the carousel on your district page',
      '"CLASSIC" badge on your profile',
      `Up to ${FOTOS_POR_PLANO.classic} photos`,
    ],
  },
  {
    plano: 'plus',
    name: 'Plus',
    description:
      'More visibility and priority for your profile.',
    benefits: [
      'A more prominent position in your chosen district',
      'Priority in searches (above Classic and free listings)',
      'Listed above Classic plan profiles',
      '"PLUS" badge visible on your profile',
      `Up to ${FOTOS_POR_PLANO.plus} photos and ${VIDEOS_POR_PLANO.plus} video`,
      'Priority support',
      'Your main listing gets a better chance of being seen',
      'Travel: your listing also shows in the district you travel to',
      'Access to the OneSugar community and exclusive content (coming soon)',
    ],
  },
  {
    plano: 'vip',
    name: 'VIP',
    description:
      'Maximum visibility and top priority for your profile.',
    benefits: [
      'Top spot in your district',
      'Highest priority in search results',
      'Preferred position in the visits by district section',
      'Listed before every other profile on the site',
      'Appears in the carousel on your district page',
      'More visibility than the Classic and Plus plans',
      'Exclusive "VIP" badge on your profile',
      `Up to ${FOTOS_POR_PLANO.vip} photos and ${VIDEOS_POR_PLANO.vip} videos`,
      'Option to record an audio introduction',
      'Premium support with dedicated assistance',
      'Full access to the block list for unwanted clients',
      'Maximum exposure on the platform',
      'Travel: your listing also shows in the district you travel to',
      'Access to the OneSugar community and exclusive content (coming soon)',
    ],
  },
];

const PRODUCTS: Record<Locale, Product[]> = {
  pt: products.map(comOpcoes),
  en: productsEn.map(comOpcoes),
};

const TEXT = {
  pt: {
    titulo: 'Selecione seu Anúncio',
    intro:
      'Escolha o seu anúncio. Após o pagamento, seu perfil será visível no topo do seu distrito, atraindo mais clientes.',
    duracoes: 'Escolha 7, 15 ou 30 dias.',
    cancele:
      'O plano renova-se sozinho no fim de cada período; cancele quando quiser no seu painel.',
    revisaoTitulo: 'O seu perfil está em revisão.',
    revisaoTexto: 'Pode escolher um plano assim que a equipa o aprovar.',
    semPerfilTitulo: 'Ainda não tem perfil criado.',
    semPerfilTexto:
      'Um plano serve para destacar o seu anúncio, por isso é preciso ter o anúncio primeiro. Veja aqui os preços à vontade e crie o perfil quando decidir: depois volta e escolhe o plano.',
    semPerfilBotao: 'Criar o meu perfil',
    jaTemTitulo: (plano: string) => `Já tem o plano ${plano} ativo.`,
    renovaA: (data: string) => `Renova a ${data}.`,
    terminaA: (data: string) => `Termina a ${data} e não renova.`,
    jaTemTexto:
      'Para mudar de plano ou de duração, retomar a renovação, cancelar ou atualizar o cartão, use "Gerir plano". Subir de plano cobra logo a diferença; descer de plano ou encurtar a duração vale na renovação seguinte.',
    gerirPlano: 'Gerir plano',
  },
  en: {
    titulo: 'Choose your plan',
    intro:
      'Choose your plan. Once you have paid, your profile will appear at the top of your district, bringing you more clients.',
    duracoes: 'Choose 7, 15 or 30 days.',
    cancele:
      'Your plan renews automatically at the end of each period; cancel anytime from your dashboard.',
    revisaoTitulo: 'Your profile is under review.',
    revisaoTexto: 'You can choose a plan as soon as the team approves it.',
    semPerfilTitulo: 'You have not created a profile yet.',
    semPerfilTexto:
      'A plan makes your listing stand out, so you need the listing first. Feel free to look at the prices here and create your profile when you are ready: then come back and choose your plan.',
    semPerfilBotao: 'Create my profile',
    jaTemTitulo: (plano: string) => `You already have the ${plano} plan.`,
    renovaA: (data: string) => `It renews on ${data}.`,
    terminaA: (data: string) => `It ends on ${data} and will not renew.`,
    jaTemTexto:
      'To change plan or duration, resume renewal, cancel or update your card, use "Manage plan". Upgrading charges the difference straight away; downgrading or a shorter duration applies at the next renewal.',
    gerirPlano: 'Manage plan',
  },
} as const;

export default async function CheckoutPage() {
  // A tabela de preços é informação de quem anuncia: quem procura
  // acompanhante não tem motivo para a ver. Daí a página ter deixado de ser
  // pública e fechar-se a quem escolheu "Sou Cliente".
  //
  // O teste é contra `false` e não a favor de `true` de propósito. Exigir a
  // marca de anunciante fechava a porta a contas legítimas que não a têm:
  // perfis criados antes desse passo existir, e contas com plano e cliente
  // Stripe nos metadados cujo perfil foi entretanto apagado. Bloquear apenas
  // quem se declarou cliente cumpre o mesmo objectivo sem esse risco.
  //
  // A verificação fica aqui e não só no proxy porque o proxy deixa passar
  // qualquer sessão autenticada nas rotas protegidas, sem distinguir cliente
  // de anunciante.
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId, sessionClaims } = await auth();
  if (sessionClaims?.metadata?.isCompanion === false) {
    redirect(localizeHref('/location', locale));
  }

  // Os preços ficam à vista mesmo sem perfil: é informação que ela precisa
  // para decidir se vale a pena investir o tempo do registo. O que não pode
  // acontecer é assinar sem ter anúncio, e isso é travado no botão e nas
  // rotas que iniciam o pagamento.
  const hasProfile = userId ? await isUserACompanion(userId) : false;
  // Os planos são para perfis já aprovados. Enquanto o perfil está em
  // revisão, os preços continuam à vista com um aviso.
  const acesso = userId && hasProfile && !isAdmin(userId) ? await acessoAPlanos(userId) : null;
  // Quem já tem plano não passa pelo pagamento outra vez: o /api/checkout
  // manda-a para o painel. Sem este aviso, carregar em "Escolher" parecia
  // ativar o plano sem pagar. As mudanças de plano fazem-se no portal.
  const temPlano = userId && hasProfile ? await hasActiveAd(userId) : false;
  const resumo = temPlano && userId ? await resumoPainel(userId) : null;
  const nomePlano = resumo ? NOME_PLANO[locale][planoDoPainel(resumo.plano)] : '';
  const dataPlano = resumo?.planoAte
    ? resumo.planoAte.toLocaleDateString(locale === 'en' ? 'en-GB' : 'pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Europe/Lisbon',
      })
    : null;

  return (
    <div className="container mx-auto py-10">
      <h1 className="text-2xl font-bold mb-6">{t.titulo}</h1>
      <p className="mb-4">{t.intro}</p>
      <div className="flex flex-col items-start justify-start my-6 p-6 border border-neutral-800 rounded-lg bg-card">
        <h2 className="text-neutral-100 text-xl">{t.duracoes}</h2>
        <p className="text-lg text-neutral-400">{t.cancele}</p>
      </div>
      {temPlano && (
        <div className="my-6 rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
          <p className="mb-1 font-medium">
            {t.jaTemTitulo(nomePlano)} {dataPlano && (resumo?.planoTermina ? t.terminaA(dataPlano) : t.renovaA(dataPlano))}
          </p>
          <p className="mb-3 text-base text-muted-foreground">{t.jaTemTexto}</p>
          <a
            href={`/api/portal${locale === 'en' ? '?lang=en' : ''}`}
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {t.gerirPlano}
          </a>
        </div>
      )}
      {acesso === 'em-revisao' && (
        <div className="my-6 p-4 border border-amber-300 bg-amber-50 rounded-lg dark:border-amber-900 dark:bg-amber-950/40">
          <p className="font-medium mb-1">{t.revisaoTitulo}</p>
          <p className="text-base text-muted-foreground">{t.revisaoTexto}</p>
        </div>
      )}
      {!hasProfile && (
        <div className="my-6 p-4 border border-amber-300 bg-amber-50 rounded-lg dark:border-amber-900 dark:bg-amber-950/40">
          <p className="font-medium mb-1">{t.semPerfilTitulo}</p>
          <p className="text-base text-muted-foreground mb-3">{t.semPerfilTexto}</p>
          <LocaleLink
            locale={locale}
            href="/anunciar"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 py-2 px-4"
          >
            {t.semPerfilBotao}
          </LocaleLink>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PRODUCTS[locale].map((product) => (
          <ProductCard
            key={product.plano}
            product={product}
            hasProfile={hasProfile}
            temPlano={temPlano}
          />
        ))}
      </div>
    </div>
  );
}
