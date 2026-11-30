import type { Locale } from '@/lib/i18n';

/**
 * Textos da página /anunciar, nas duas línguas.
 *
 * Seguem o registo novo em 3 etapas (criar conta, criar anúncio, finalizar)
 * e as indicações da Katia de 30/11: 2 fotografias no perfil gratuito,
 * maioridade obrigatória, verificação de identidade opcional (só para o selo)
 * e planos disponíveis com ou sem selo. As instruções da verificação ficam
 * dentro do registo, não aqui. Se o registo mudar, mudar aqui também.
 * Os valores dos planos ficam de fora de propósito: só aparecem no registo.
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
    termos: string;
    e: string;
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
    tagVerificacao: string;
    depois: { titulo: string; texto: string };
    /** Uma linha sobre segurança e privacidade, no lugar do antigo bloco da verificação. */
    privacidade: string;
  };
  /** O que ter à mão: uma linha de etiquetas logo abaixo do título. */
  precisa: { titulo: string; itens: string[] };
  porque: { h2: string; sub: string; itens: { titulo: string; texto: string }[] };
  planos: {
    h2: string;
    sub: string;
    gratis: { nome: string; preco: string; itens: string[] };
    destaque: { nome: string; itens: string[] };
  };
  seo: {
    h2: string;
    paragrafos: string[];
    final: { antes: string; calculadora: string; meio: string; guia: string; depois: string };
  };
  faq: { h2: string; sub: string; itens: { q: string; a: string }[] };
  final: { h2: string; botao: string };
  links: { titulo: string; texto: string; href: string }[];
  fixo: { botao: string };
};

const pt: TextosAnunciar = {
  meta: {
    title: 'Anunciar como Acompanhante em Portugal, Grátis',
    description:
      'Anuncie como acompanhante na OneSugar: perfil grátis, sem comissões e contacto direto dos clientes. Registo em 3 passos e verificação de identidade opcional.',
  },
  migalha: { inicio: 'Início', pagina: 'Anunciar' },
  hero: {
    eyebrow: 'Para mulheres, homens e trans',
    h1: 'Anuncie como acompanhante em Portugal',
    lead:
      'Crie o seu anúncio grátis, receba contactos diretos dos clientes e fique com 100% do que ganha. Sem agência e sem comissões.',
    chips: ['Grátis para criar', 'Só maiores de 18', 'Dados protegidos'],
    verComo: 'Ver como funciona o registo',
  },  form: {
    titulo: 'Comece o seu anúncio',
    sub: 'Deixe o número que os clientes vão usar. A seguir cria a conta e continua o registo.',
    telefone: 'Telemóvel profissional',
    telefoneAjuda: 'Aparece no seu perfil. Pode mudar depois.',
    marketing: 'Aceito receber informações sobre o meu registo e promoções.',
    aceito: 'Tenho 18 anos ou mais e concordo com os',
    termos: 'Termos de uso',
    e: 'e a',
    privacidade: 'Política de Privacidade',
    botao: 'Criar o meu anúncio grátis',
    jaTem: 'Já tem conta?',
    entrar: 'Entrar',
    semCartao: 'Grátis e sem cartão.',
    erroTelefone: 'Introduza um número de telemóvel válido.',
    erroAceitar: 'Para continuar, confirme que tem 18 anos ou mais e aceite os Termos e a Política de Privacidade.',
  },  passos: {
    h2: 'Como funciona o registo, passo a passo',
    rotulos: ['Passo 1', 'Passo 2', 'Passo 3'],
    itens: [
      { titulo: 'Crie a sua conta', texto: 'Registe-se com o seu e-mail e palavra-passe.' },
      { titulo: 'Crie o seu anúncio', texto: 'Preencha as informações do seu perfil e adicione as suas melhores fotografias.' },
      {
        titulo: 'Finalize o registo',
        texto:
          'Confirme que tem 18 anos ou mais e aceite os termos. A verificação é opcional: obtenha o selo de perfil verificado e transmita mais confiança aos seus visitantes.',
      },
    ],
    tagVerificacao: 'Selo opcional',
    depois: {
      titulo: 'Aprovação do seu perfil',
      texto:
        'A nossa equipa irá analisar o seu perfil. Após a aprovação, receberá uma confirmação por e-mail e o seu anúncio ficará visível na nossa plataforma.',
    },
    privacidade:
      'Os dados que envia para a verificação ficam só com a equipa da OneSugar: nunca aparecem no perfil e são apagados com a conta.',
  },
  precisa: {
    titulo: 'Tenha à mão:',
    itens: ['Número de telemóvel', 'Fotografias nítidas', 'Descrição'],
  },
  porque: {
    h2: 'Porquê anunciar na OneSugar',
    sub: 'Uma plataforma que valoriza a qualidade, a privacidade, a segurança e a autonomia dos seus anunciantes.',
    itens: [
      { titulo: 'Sem intermediários nem comissões', texto: 'Total autonomia na gestão dos seus contactos.' },
      {
        titulo: 'Visibilidade do seu perfil',
        texto: 'O seu anúncio fica disponível no distrito selecionado após aprovação, na página onde os clientes chegam pelo Google.',
      },
      { titulo: 'Controlo do seu anúncio', texto: 'Edite, pause ou elimine o seu anúncio quando quiser.' },
      { titulo: 'Mulheres, homens e trans', texto: 'Cada perfil é apresentado na sua respetiva categoria.' },
    ],
  },
  planos: {
    h2: 'Conheça os nossos planos',
    sub: 'Crie o seu perfil gratuitamente e escolha o plano que melhor se adapta às suas necessidades durante o registo.',
    gratis: {
      nome: 'Perfil gratuito',
      preco: '0 €',
      itens: ['Publicação após aprovação', 'Até 2 fotografias', 'Contacto direto', 'Selo de verificação opcional'],
    },
    destaque: {
      nome: 'Planos Clássico, Plus e VIP',
      itens: [
        'Maior visibilidade',
        'Prioridade nas pesquisas, conforme o plano',
        'Recursos e benefícios exclusivos',
        'Opções de 7, 15 e 30 dias',
      ],
    },
  },
  seo: {
    h2: 'Onde anunciar como acompanhante em Portugal',
    paragrafos: [
      'Na hora de escolher onde anunciar, vale olhar para quatro coisas: se a plataforma verifica os perfis, se fica com parte do que ganha, se o contacto com os clientes é direto e o que acontece com os seus dados.',
      'Na OneSugar, todos os perfis passam por uma revisão da equipa antes de irem para o ar, e quem quiser pode verificar a identidade para receber o selo de perfil verificado. Não há comissões nem intermediários: o cliente encontra o anúncio na página do distrito e fala consigo pelo número do perfil. Os dados da verificação ficam só com a equipa e saem do sistema quando apaga a conta.',
    ],
    final: {
      antes: 'Quer saber quanto pode ganhar antes de começar? Use a ',
      calculadora: 'calculadora de ganhos',
      meio: '. Para dicas sobre fotografias, descrição e aprovação, veja o ',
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
        a: 'Criar e publicar o perfil é grátis e não pede cartão. Os planos Clássico, Plus e VIP são opcionais e escolhe-os durante o registo, onde vê os valores e as durações de 7, 15 e 30 dias.',
      },
      {
        q: 'A OneSugar é uma agência?',
        a: 'Não. A OneSugar é uma plataforma de anúncios: não marca encontros nem fica com nenhuma percentagem. Os clientes falam consigo diretamente, pelo número do seu perfil.',
      },
      {
        q: 'A verificação de identidade é obrigatória?',
        a: 'Não. A verificação é opcional e dá ao perfil o selo de perfil verificado, que transmite mais confiança a quem procura. Obrigatório é confirmar que tem 18 anos ou mais, no último passo do registo. As instruções da verificação aparecem nesse mesmo passo, e pode fazê-la mais tarde, a partir do seu painel.',
      },
      {
        q: 'Quem vê os dados que envio para a verificação?',
        a: 'Só a equipa de verificação da OneSugar. Nunca aparecem no perfil, não são partilhados com ninguém e são apagados se apagar a conta.',
      },
      {
        q: 'Posso escolher um plano sem o selo de verificado?',
        a: 'Sim. Todos os planos podem ser escolhidos com ou sem o selo de perfil verificado.',
      },
      {
        q: 'Quanto tempo demora a aprovação do perfil?',
        a: 'Normalmente de alguns minutos a algumas horas. Em horário de apoio (8h às 18h) é mais rápido. Recebe um e-mail quando o perfil for aprovado.',
      },
      {
        q: 'Homens e pessoas trans podem anunciar?',
        a: 'Sim. No registo escolhe a categoria (Mulheres, Homens ou Trans) e o perfil aparece no filtro correspondente da página do seu distrito.',
      },
      {
        q: 'Preciso de fotografias profissionais?',
        a: 'Não. Bastam fotografias nítidas e com boa luz. Não são permitidas fotografias vulgares, explícitas ou com marcas de água de outras plataformas. O perfil gratuito tem até 2 fotografias.',
      },
      {
        q: 'Posso pausar ou apagar o anúncio?',
        a: 'Sim, no seu painel. Ao pausar, o perfil deixa de aparecer no site até o reativar. Ao apagar a conta, o perfil, as fotografias e os dados da verificação são removidos de vez.',
      },
    ],
  },
  final: {
    h2: 'Comece hoje o seu anúncio',
    botao: 'Criar o meu anúncio grátis',
  },
  links: [
    { titulo: 'Guia para anunciantes', texto: 'O passo a passo completo, das fotografias à aprovação.', href: '/ajuda-anunciantes' },
    { titulo: 'Calculadora de ganhos', texto: 'Quanto pode ganhar, conforme o preço e os dias.', href: '/quanto-ganha-acompanhante' },
  ],
  fixo: { botao: 'Criar anúncio grátis' },
};

const en: TextosAnunciar = {
  meta: {
    title: 'Advertise as an Escort in Portugal for Free',
    description:
      'Advertise as a companion on OneSugar: free profile, no commission and direct contact with clients. Sign up in 3 steps, with optional identity verification.',
  },
  migalha: { inicio: 'Home', pagina: 'Advertise' },
  hero: {
    eyebrow: 'For women, men and trans',
    h1: 'Advertise as a companion in Portugal',
    lead:
      'Create your listing for free, get direct contact from clients and keep 100% of what you earn. No agency and no commission.',
    chips: ['Free to create', '18+ only', 'Your data protected'],
    verComo: 'See how sign up works',
  },  form: {
    titulo: 'Start your listing',
    sub: 'Enter the number clients will use. Next, you create your account and carry on with sign up.',
    telefone: 'Work phone number',
    telefoneAjuda: 'Shown on your profile. You can change it later.',
    marketing: 'I agree to receive updates about my sign up and promotions.',
    aceito: 'I am 18 or older and I agree to the',
    termos: 'Terms of Use',
    e: 'and the',
    privacidade: 'Privacy Policy',
    botao: 'Create my free listing',
    jaTem: 'Already have an account?',
    entrar: 'Log in',
    semCartao: 'Free, no card needed.',
    erroTelefone: 'Please enter a valid phone number.',
    erroAceitar: 'To continue, confirm you are 18 or older and accept the Terms and the Privacy Policy.',
  },  passos: {
    h2: 'How sign up works, step by step',
    rotulos: ['Step 1', 'Step 2', 'Step 3'],
    itens: [
      { titulo: 'Create your account', texto: 'Sign up with your email and a password.' },
      { titulo: 'Create your listing', texto: 'Fill in your profile details and add your best photos.' },
      {
        titulo: 'Finish sign up',
        texto:
          'Confirm you are 18 or older and accept the terms. Verification is optional: get the verified profile badge and give clients more confidence.',
      },
    ],
    tagVerificacao: 'Optional badge',
    depois: {
      titulo: 'Profile approval',
      texto:
        'Our team will review your profile. Once it is approved, you get a confirmation by email and your listing goes live on our platform.',
    },
    privacidade:
      'What you send for verification stays with the OneSugar team only: it never shows on your profile and is deleted with your account.',
  },
  precisa: {
    titulo: 'Have ready:',
    itens: ['Phone number', 'Clear photos', 'Description'],
  },
  porque: {
    h2: 'Why advertise on OneSugar',
    sub: 'A platform that values quality, privacy, safety and the independence of its advertisers.',
    itens: [
      { titulo: 'No middlemen, no commission', texto: 'You are fully in charge of your contacts.' },
      {
        titulo: 'Your profile, visible',
        texto: 'Once approved, your listing shows in the district you chose, on the page clients reach from Google.',
      },
      { titulo: 'You control your listing', texto: 'Edit, pause or delete your listing whenever you like.' },
      { titulo: 'Women, men and trans', texto: 'Every profile shows in its own category.' },
    ],
  },
  planos: {
    h2: 'Our plans',
    sub: 'Create your profile for free and choose the plan that best suits you during sign up.',
    gratis: {
      nome: 'Free profile',
      preco: '€0',
      itens: ['Published after approval', 'Up to 2 photos', 'Direct contact', 'Optional verified badge'],
    },
    destaque: {
      nome: 'Classic, Plus and VIP plans',
      itens: ['More visibility', 'Priority in searches, by plan', 'Exclusive features and perks', '7, 15 and 30 day options'],
    },
  },
  seo: {
    h2: 'Where to advertise as a companion in Portugal',
    paragrafos: [
      'When choosing where to advertise, look at four things: whether the platform verifies profiles, whether it takes a cut of what you earn, whether clients contact you directly and what happens to your data.',
      'On OneSugar, every profile is reviewed by our team before it goes live, and anyone who wants to can verify their identity to get the verified profile badge. There is no commission and no middleman: clients find your listing on your district page and contact you on your profile number. Your verification details stay with our team only and are removed when you delete your account.',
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
        a: 'Creating and publishing your profile is free and needs no card. The Classic, Plus and VIP plans are optional and you choose them during sign up, where you see the prices and the 7, 15 and 30 day options.',
      },
      {
        q: 'Is OneSugar an agency?',
        a: 'No. OneSugar is a listings platform: we do not arrange bookings or take any percentage. Clients contact you directly on your profile number.',
      },
      {
        q: 'Is identity verification mandatory?',
        a: 'No. Verification is optional and gives your profile the verified badge, which gives clients more confidence. What is mandatory is confirming you are 18 or older, at the last step of sign up. The verification instructions are on that same step, and you can also verify later from your dashboard.',
      },
      {
        q: 'Who sees what I send for verification?',
        a: 'Only the OneSugar verification team. It never appears on your profile, is never shared and is deleted if you delete your account.',
      },
      {
        q: 'Can I choose a plan without the verified badge?',
        a: 'Yes. Every plan can be chosen with or without the verified profile badge.',
      },
      {
        q: 'How long does profile approval take?',
        a: 'Usually from a few minutes to a few hours, and faster during support hours (8am to 6pm). You get an email once your profile is approved.',
      },
      {
        q: 'Can men and trans people advertise?',
        a: 'Yes. At sign up you choose your category (Women, Men or Trans) and your profile shows under the matching filter on your district page.',
      },
      {
        q: 'Do I need professional photos?',
        a: 'No. Clear, well lit photos are enough. Vulgar or explicit photos, or photos with watermarks from other platforms, are not allowed. The free profile has up to 2 photos.',
      },
      {
        q: 'Can I pause or delete my listing?',
        a: 'Yes, from your dashboard. Pausing hides your profile until you reactivate it. Deleting your account permanently removes your profile, photos and verification details.',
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
  ],
  fixo: { botao: 'Create free listing' },
};

export const TEXTOS: Record<Locale, TextosAnunciar> = { pt, en };
