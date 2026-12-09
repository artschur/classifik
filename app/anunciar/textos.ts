import type { Locale } from '@/lib/i18n';

/**
 * Textos da página /anunciar, nas duas línguas.
 *
 * Tudo o que aqui se diz sobre o registo corresponde ao que o site faz hoje
 * (verificação opcional, pausar e apagar no painel, limites de fotos). Se o
 * fluxo mudar, mudar aqui também. Os valores dos planos ficam de fora de
 * propósito: só aparecem no painel, depois de o perfil ser aprovado. O que
 * explica a verificação em detalhe está no próprio passo do registo
 * (components/registo/verificacao-passo.tsx).
 */
export type TextosAnunciar = {
  meta: { title: string; description: string };
  migalha: { inicio: string; pagina: string };
  hero: { eyebrow: string; h1: string; lead: string; chips: string[]; verComo: string };
  form: {
    titulo: string;
    sub: string;
    telefone: string;
    telefoneAjuda: string;
    marketing: string;
    aceito: string;
    privacidade: string;
    botao: string;
    jaTem: string;
    entrar: string;
    semCartao: string;
    erroTelefone: string;
    erroAceitar: string;
  };
  passos: {
    h2: string;
    rotulos: string[];
    itens: { titulo: string; texto: string }[];
    depois: { titulo: string; texto: string };
  };
  /** O que ter à mão: uma linha de etiquetas logo abaixo do título. */
  precisa: { titulo: string; itens: string[] };
  porque: { h2: string; sub: string; itens: { titulo: string; texto: string }[] };
  planos: {
    h2: string;
    sub: string;
    gratis: { nome: string; preco: string; itens: string[] };
    destaque: { nome: string; itens: string[] };
    /** Sugar do Dia: destaque pago de 24 horas, à parte dos planos. */
    sugar: { nome: string; itens: string[] };
  };
  seo: {
    h2: string;
    paragrafos: string[];
    final: { antes: string; calculadora: string; meio: string; guia: string; depois: string };
  };
  faq: { h2: string; sub: string; itens: { q: string; a: string }[] };
  final: { h2: string; botao: string };
  links: { titulo: string; texto: string; href: string; externo?: boolean }[];
  fixo: { botao: string };
};

const WHATSAPP_APOIO = 'https://wa.me/351913895353';

const pt: TextosAnunciar = {
  meta: {
    title: 'Anunciar como Acompanhante em Portugal, Grátis',
    description:
      'Anuncie como acompanhante na OneSugar: perfil grátis, sem comissões e contacto direto dos clientes. Veja o registo passo a passo e como funciona a verificação.',
  },
  migalha: { inicio: 'Início', pagina: 'Anunciar' },
  hero: {
    eyebrow: 'Para mulheres, homens e trans',
    h1: 'Anuncie como acompanhante em Portugal',
    lead:
      'Crie o seu anúncio grátis, receba contactos diretos dos clientes e fique com 100% do que ganha. Sem agência e sem comissões.',
    chips: ['Grátis para criar', 'Só maiores de 18', 'Dados protegidos'],
    verComo: 'Ver como funciona o registo',
  },
  form: {
    titulo: 'Comece o seu anúncio',
    sub: 'Deixe o número que os clientes vão usar. A seguir cria a conta e continua o registo.',
    telefone: 'Telemóvel profissional',
    telefoneAjuda: 'Aparece no seu perfil. Pode mudar depois.',
    marketing: 'Aceito receber informações sobre o meu registo e promoções.',
    aceito: 'Li e aceito a',
    privacidade: 'Política de Privacidade',
    botao: 'Criar o meu anúncio grátis',
    jaTem: 'Já tem conta?',
    entrar: 'Entrar',
    semCartao: 'Grátis e sem cartão.',
    erroTelefone: 'Introduza um número de telemóvel válido.',
    erroAceitar: 'Para continuar, aceite a Política de Privacidade.',
  },
  passos: {
    h2: 'Como funciona o registo, passo a passo',
    rotulos: ['Passo 1', 'Passo 2', 'Passo 3', 'Passo 4', 'Passo 5'],
    itens: [
      { titulo: 'Crie a sua conta', texto: 'Registe-se com o seu e-mail e palavra-passe.' },
      { titulo: 'Informações', texto: 'Preencha as informações do seu perfil.' },
      { titulo: 'Localização', texto: 'Indique o distrito e a zona onde atende.' },
      { titulo: 'Fotografias', texto: 'Adicione as suas melhores fotografias.' },
      {
        titulo: 'Verificação (opcional)',
        texto: 'Obtenha o selo de perfil verificado e transmita mais confiança aos seus visitantes.',
      },
    ],
    depois: {
      titulo: 'Aprovação do seu perfil',
      texto:
        'A nossa equipa irá analisar o seu perfil. Após a aprovação, receberá uma confirmação por e-mail e o seu anúncio ficará visível na nossa plataforma.',
    },
  },
  precisa: {
    titulo: 'Tenha à mão:',
    itens: ['Número de telemóvel', 'Fotos nítidas', 'Descrição'],
  },
  porque: {
    h2: 'Porquê anunciar na OneSugar',
    sub: 'Na OneSugar gere o seu anúncio com total autonomia, sem intermediários nem comissões. No seu painel já encontra as promoções, a Sugar do Dia, as indicações e dicas para ganhar visibilidade, e estamos a preparar mais campanhas e benefícios exclusivos. Queremos crescer consigo e ouvir as suas sugestões para melhorar a cada dia. Estamos apenas a começar: faça parte desta evolução.',
    itens: [
      { titulo: 'Sem intermediários nem comissões', texto: 'Total autonomia na gestão dos seus contactos.' },
      {
        titulo: 'Visibilidade do seu perfil',
        texto: 'Após a aprovação, o seu anúncio aparece na página do seu distrito, onde os clientes chegam a partir do Google.',
      },
      { titulo: 'Controlo do seu anúncio', texto: 'Edite, pause ou elimine o seu anúncio quando quiser.' },
      { titulo: 'Mulheres, homens e trans', texto: 'Cada perfil é apresentado na sua respetiva categoria.' },
    ],
  },
  planos: {
    h2: 'Conheça os nossos planos',
    sub: 'Crie o seu perfil gratuitamente e, após a aprovação, poderá continuar com o perfil gratuito ou escolher o plano que melhor se adapta às suas necessidades.',
    gratis: {
      nome: 'Perfil gratuito',
      preco: '0 €',
      itens: ['Até 2 fotografias', 'Contacto direto', 'Selo de verificação opcional'],
    },
    destaque: {
      nome: 'Planos pagos: VIP, Plus e Clássico',
      itens: [
        'Maior destaque e visibilidade',
        'Posicionamento privilegiado nas pesquisas, conforme o plano',
        'Acesso a recursos e benefícios exclusivos',
        'Opções de 7, 15 ou 30 dias',
      ],
    },
    sugar: {
      nome: 'Sugar do Dia',
      itens: ['Destaque especial durante 24 horas', 'Maior visibilidade na plataforma'],
    },
  },
  seo: {
    h2: 'Onde anunciar como acompanhante em Portugal',
    paragrafos: [
      'Na hora de escolher onde anunciar, vale olhar para quatro coisas: se a plataforma verifica os perfis, se fica com parte do que ganha, se o contacto com os clientes é direto e o que acontece com os seus dados.',
      'Na OneSugar, todos os perfis passam por uma revisão da equipa antes de irem para o ar, e a verificação de identidade dá o selo de perfil verificado. Não há comissões nem intermediários: o cliente encontra o anúncio na página do distrito e fala consigo pelo número do perfil. O documento e o vídeo ficam só com a equipa e saem do sistema quando apaga a conta.',
    ],
    final: {
      antes: 'Quer saber quanto pode ganhar antes de começar? Use a ',
      calculadora: 'calculadora de ganhos',
      meio: '. Para dicas sobre fotos, descrição e aprovação, veja o ',
      guia: 'guia para anunciantes',
      depois: '.',
    },
  },
  faq: {
    h2: 'Perguntas frequentes',
    sub: 'O que mais nos perguntam antes de criar o anúncio.',
    itens: [
      {
        q: 'Quanto custa anunciar na OneSugar?',
        a: 'Criar e publicar o perfil é grátis e não pede cartão. Os planos (Clássico, Plus e VIP) são opcionais: os valores aparecem no seu painel depois de o perfil ser aprovado.',
      },
      {
        q: 'A OneSugar é uma agência?',
        a: 'Não. A OneSugar é uma plataforma de anúncios: não marca encontros nem fica com nenhuma percentagem. Os clientes falam consigo diretamente, pelo número do seu perfil.',
      },
      {
        q: 'A verificação de identidade é obrigatória?',
        a: 'Não. Obrigatória é só a confirmação de que tem 18 anos ou mais, feita no registo. A verificação de identidade (vídeo e documento) é opcional e dá ao anúncio o selo de perfil verificado: confirma que é uma pessoa real e que as fotos são suas, e impede que perfis falsos usem as suas fotos. Se não enviar documento, a equipa pode pedi-lo para comprovar a maioridade; sem essa prova, o anúncio não é aprovado ou pode ser suspenso.',
      },
      {
        q: 'Quem vê o meu documento e o vídeo de verificação?',
        a: 'Só a equipa de verificação. Não aparecem no perfil, não são partilhados com ninguém e são apagados se apagar a conta.',
      },
      {
        q: 'Posso deixar a verificação para depois?',
        a: 'Sim. A verificação é opcional: no passo da verificação pode escolher "Verificar mais tarde". O perfil pode ir para o ar sem o selo de verificado e faz a verificação quando quiser, a partir do seu painel.',
      },
      {
        q: 'Posso escolher um plano sem o selo de verificado?',
        a: 'Sim. Todos os planos (Clássico, Plus e VIP) estão disponíveis com ou sem o selo de verificação. O selo é opcional e pode pedi-lo quando quiser, a partir do painel.',
      },
      {
        q: 'Quanto tempo demora a aprovação do perfil?',
        a: 'Normalmente de alguns minutos a algumas horas. Em horário de apoio (8h às 18h) é mais rápido. Recebe um e-mail quando o perfil for aprovado.',
      },
      {
        q: 'Homens e pessoas trans podem anunciar?',
        a: 'Sim. No registo escolhe o género (feminino, masculino ou trans) e o perfil aparece no filtro correspondente da página do seu distrito.',
      },
      {
        q: 'Preciso de fotografias profissionais?',
        a: 'Não. Bastam fotos nítidas, com boa luz e sem marcas de água, texto ou contactos por cima. No perfil gratuito pode ter até 2 fotos; com um plano, até 5 fotos (Clássico), 10 fotos e 1 vídeo (Plus) ou 15 fotos e 3 vídeos (VIP).',
      },
      {
        q: 'O que é a Sugar do Dia?',
        a: 'É um destaque de 24 horas no topo da página inicial. Compra-se no painel, com pagamento único e sem renovação, e entra numa fila por ordem de pagamento. No painel vê quantos destaques tem na fila e uma estimativa de quando chega a sua vez.',
      },
      {
        q: 'Posso indicar amigas?',
        a: 'Sim. Todas as anunciantes, incluindo as do perfil gratuito, têm no painel um link de indicação só seu. Quando uma amiga que se registou pelo seu link tem o perfil aprovado e paga um plano, ganha 24 horas de Sugar do Dia.',
      },
      {
        q: 'Posso pausar ou apagar o anúncio?',
        a: 'Sim, no seu painel. Ao pausar, o perfil deixa de aparecer no site até o reativar. Ao apagar a conta, o perfil, as fotos, o vídeo e o documento são removidos de vez.',
      },
    ],
  },
  final: {
    h2: 'Comece hoje o seu anúncio',
    botao: 'Criar o meu anúncio grátis',
  },
  links: [
    { titulo: 'Guia para anunciantes', texto: 'O passo a passo completo, das fotos à aprovação.', href: '/ajuda-anunciantes' },
    { titulo: 'Calculadora de ganhos', texto: 'Quanto pode ganhar, conforme o preço e os dias.', href: '/quanto-ganha-acompanhante' },
    { titulo: 'Apoio por WhatsApp', texto: 'Das 8h às 18h, para qualquer dúvida.', href: WHATSAPP_APOIO, externo: true },
  ],
  fixo: { botao: 'Criar anúncio grátis' },
};

const en: TextosAnunciar = {
  meta: {
    title: 'Advertise as an Escort in Portugal for Free',
    description:
      'Advertise as a companion on OneSugar: free profile, no commission and direct contact with clients. See how sign up and verification work, step by step.',
  },
  migalha: { inicio: 'Home', pagina: 'Advertise' },
  hero: {
    eyebrow: 'For women, men and trans',
    h1: 'Advertise as a companion in Portugal',
    lead:
      'Create your listing for free, get direct contact from clients and keep 100% of what you earn. No agency and no commission.',
    chips: ['Free to create', '18+ only', 'Your data protected'],
    verComo: 'See how sign up works',
  },
  form: {
    titulo: 'Start your listing',
    sub: 'Enter the number clients will use. Next, you create your account and carry on with sign up.',
    telefone: 'Work phone number',
    telefoneAjuda: 'Shown on your profile. You can change it later.',
    marketing: 'I agree to receive updates about my sign up and promotions.',
    aceito: 'I have read and accept the',
    privacidade: 'Privacy Policy',
    botao: 'Create my free listing',
    jaTem: 'Already have an account?',
    entrar: 'Log in',
    semCartao: 'Free, no card needed.',
    erroTelefone: 'Please enter a valid phone number.',
    erroAceitar: 'To continue, please accept the Privacy Policy.',
  },
  passos: {
    h2: 'How sign up works, step by step',
    rotulos: ['Step 1', 'Step 2', 'Step 3', 'Step 4', 'Step 5'],
    itens: [
      { titulo: 'Create your account', texto: 'Sign up with your email and a password.' },
      { titulo: 'Details', texto: 'Fill in your profile details.' },
      { titulo: 'Location', texto: 'Choose the district and area where you work.' },
      { titulo: 'Photos', texto: 'Add your best photos.' },
      {
        titulo: 'Verification (optional)',
        texto: 'Get the verified profile badge and give your visitors more trust.',
      },
    ],
    depois: {
      titulo: 'Your profile approval',
      texto:
        'Our team will review your profile. Once it is approved, you will get a confirmation by email and your listing will be visible on our platform.',
    },
  },
  precisa: {
    titulo: 'Have ready:',
    itens: ['Phone number', 'Clear photos', 'Description'],
  },
  porque: {
    h2: 'Why advertise on OneSugar',
    sub: 'On OneSugar you manage your listing on your own terms, with no middlemen and no commission. Your dashboard already has promotions, Sugar of the Day, referrals and tips to get more visibility, and we are preparing more campaigns and exclusive perks. We want to grow with you and hear your suggestions so we keep getting better. We are only getting started: be part of it.',
    itens: [
      { titulo: 'No middlemen, no commission', texto: 'You are fully in charge of your contacts.' },
      {
        titulo: 'Visibility for your profile',
        texto: 'Once approved, your listing shows on your district page, where clients arrive from Google.',
      },
      { titulo: 'Control of your listing', texto: 'Edit, pause or delete your listing whenever you like.' },
      { titulo: 'Women, men and trans', texto: 'Every profile is shown in its own category.' },
    ],
  },
  planos: {
    h2: 'Our plans',
    sub: 'Create your profile for free and, once it is approved, you can stay on the free profile or choose the plan that best suits your needs.',
    gratis: {
      nome: 'Free profile',
      preco: '€0',
      itens: ['Up to 2 photos', 'Direct contact', 'Optional verified badge'],
    },
    destaque: {
      nome: 'Paid plans: VIP, Plus and Classic',
      itens: [
        'More prominence and visibility',
        'Better placement in search, depending on the plan',
        'Access to exclusive features and benefits',
        '7, 15 or 30 day options',
      ],
    },
    sugar: {
      nome: 'Sugar of the Day',
      itens: ['Special feature for 24 hours', 'More visibility on the platform'],
    },
  },
  seo: {
    h2: 'Where to advertise as a companion in Portugal',
    paragrafos: [
      'When choosing where to advertise, look at four things: whether the platform verifies profiles, whether it takes a cut of what you earn, whether clients contact you directly and what happens to your data.',
      'On OneSugar, every profile is reviewed by our team before it goes live, and identity verification gives it the verified badge. There is no commission and no middleman: clients find your listing on your district page and contact you on your profile number. Your ID and video stay with our team only and are removed when you delete your account.',
    ],
    final: {
      antes: 'Want to know how much you could earn first? Try the ',
      calculadora: 'earnings calculator',
      meio: '. For tips on photos, description and approval, see the ',
      guia: 'advertiser guide',
      depois: '.',
    },
  },
  faq: {
    h2: 'Frequently asked questions',
    sub: 'What people ask us most before creating a listing.',
    itens: [
      {
        q: 'How much does it cost to advertise on OneSugar?',
        a: 'Creating and publishing your profile is free and needs no card. Plans (Classic, Plus and VIP) are optional: prices show in your dashboard once your profile is approved.',
      },
      {
        q: 'Is OneSugar an agency?',
        a: 'No. OneSugar is a listings platform: we do not arrange bookings or take any percentage. Clients contact you directly on your profile number.',
      },
      {
        q: 'Is identity verification mandatory?',
        a: 'No. The only mandatory step is confirming you are 18 or older, at sign up. Identity verification (video and ID) is optional and gives your listing the verified badge: it confirms you are a real person and that the photos are yours, and it protects you from fake profiles using your photos. If you do not send an ID, our team may ask for one to confirm you are an adult; without that proof, the listing is not approved or may be suspended.',
      },
      {
        q: 'Who sees my ID and verification video?',
        a: 'Only our verification team. They never appear on your profile, are never shared and are deleted if you delete your account.',
      },
      {
        q: 'Can I verify later?',
        a: 'Yes. Verification is optional: at the verification step you can choose "Verify later". Your profile can go live without the verified badge and you can verify later from your dashboard.',
      },
      {
        q: 'Can I choose a plan without the verified badge?',
        a: 'Yes. Every plan (Classic, Plus and VIP) is available with or without the verified badge. The badge is optional and you can request it whenever you like, from your dashboard.',
      },
      {
        q: 'How long does profile approval take?',
        a: 'Usually from a few minutes to a few hours, and faster during support hours (8am to 6pm). You get an email once your profile is approved.',
      },
      {
        q: 'Can men and trans people advertise?',
        a: 'Yes. At sign up you choose your gender (female, male or trans) and your profile shows under the matching filter on your district page.',
      },
      {
        q: 'Do I need professional photos?',
        a: 'No. Clear, well lit photos without watermarks, text or contact details on top are enough. The free profile allows up to 2 photos; with a plan, up to 5 photos (Classic), 10 photos and 1 video (Plus) or 15 photos and 3 videos (VIP).',
      },
      {
        q: 'What is Sugar of the Day?',
        a: 'It is a 24 hour feature at the top of the home page. You buy it in your dashboard, as a one-off payment with no renewal, and it joins a queue in order of payment. Your dashboard shows how many features you have in the queue and an estimate of when your turn comes.',
      },
      {
        q: 'Can I refer friends?',
        a: 'Yes. Every advertiser, including those on the free profile, has a referral link in her dashboard that is hers alone. When a friend who signed up through your link has her profile approved and pays for a plan, you get 24 hours of Sugar of the Day.',
      },
      {
        q: 'Can I pause or delete my listing?',
        a: 'Yes, from your dashboard. Pausing hides your profile until you reactivate it. Deleting your account permanently removes your profile, photos, video and ID.',
      },
    ],
  },
  final: {
    h2: 'Start your listing today',
    botao: 'Create my free listing',
  },
  links: [
    { titulo: 'Advertiser guide', texto: 'The full walkthrough, from photos to approval.', href: '/ajuda-anunciantes' },
    { titulo: 'Earnings calculator', texto: 'How much you could earn, by rate and days.', href: '/quanto-ganha-acompanhante' },
    { titulo: 'WhatsApp support', texto: '8am to 6pm, for any question.', href: WHATSAPP_APOIO, externo: true },
  ],
  fixo: { botao: 'Create free listing' },
};

export const TEXTOS: Record<Locale, TextosAnunciar> = { pt, en };
export { WHATSAPP_APOIO };
