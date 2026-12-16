/**
 * Dicas OneSugar: a área de dicas do painel da anunciante (/profile/dicas).
 *
 * O conteúdo vive no blog (blog.onesugar.pt) e é gerido no WordPress, sem
 * mexer no código:
 * - Dica pública: artigo publicado com uma das etiquetas de tema abaixo
 *   (dicas-comecar, dicas-seguranca, dicas-atendimento, dicas-bem-estar).
 *   O resumo é a meta description do Yoast (ou o excerto, se não houver);
 *   o link abre o artigo no blog.
 * - Dica exclusiva (planos Plus e VIP): artigo PRIVADO com uma dessas
 *   etiquetas. Só se lê aqui, dentro do painel, em /profile/dicas/[slug].
 *   Para ler os privados, o site precisa de um utilizador do WordPress com
 *   uma senha de aplicação, nas variáveis WP_DICAS_USER e
 *   WP_DICAS_APP_PASSWORD. Sem elas, a secção dos exclusivos mostra
 *   "Em breve" e o resto da página funciona na mesma.
 *
 * Tirar uma etiqueta no WordPress tira a dica do painel. As públicas ficam
 * em cache por 1 hora (por isso as páginas não usam force-dynamic: com ele,
 * o Next ignora o revalidate e pedia o WordPress em todas as visitas). Os
 * exclusivos são pedidos a cada visita, porque levam credenciais.
 * Um artigo com etiquetas de mais de um tema aparece em todos eles.
 */
import sanitizeHtml from 'sanitize-html';
import type { Locale } from '@/lib/i18n';

export const BLOG_URL = 'https://blog.onesugar.pt';

export type TemaDica = 'comecar' | 'seguranca' | 'atendimento' | 'bem-estar';

/** Ordem em que os temas aparecem na página. */
export const TEMAS: TemaDica[] = ['comecar', 'seguranca', 'atendimento', 'bem-estar'];

/** Etiqueta do WordPress de cada tema. */
export const ETIQUETA_DO_TEMA: Record<TemaDica, string> = {
  comecar: 'dicas-comecar',
  seguranca: 'dicas-seguranca',
  atendimento: 'dicas-atendimento',
  'bem-estar': 'dicas-bem-estar',
};

export const NOME_TEMA: Record<Locale, Record<TemaDica, { titulo: string; texto: string }>> = {
  pt: {
    comecar: {
      titulo: 'Começar e crescer',
      texto: 'Os primeiros passos, quanto pode ganhar e como fazer o seu anúncio destacar-se.',
    },
    seguranca: {
      titulo: 'Segurança',
      texto: 'Como se proteger antes, durante e depois de cada encontro, e online.',
    },
    atendimento: {
      titulo: 'Qualidade do atendimento',
      texto: 'O que faz um cliente voltar e recomendar.',
    },
    'bem-estar': {
      titulo: 'Bem-estar',
      texto: 'Limites, relações e cuidar de si.',
    },
  },
  en: {
    comecar: {
      titulo: 'Getting started and growing',
      texto: 'First steps, how much you can earn and how to make your listing stand out.',
    },
    seguranca: {
      titulo: 'Safety',
      texto: 'How to protect yourself before, during and after each meeting, and online.',
    },
    atendimento: {
      titulo: 'Quality of service',
      texto: 'What makes a client come back and recommend you.',
    },
    'bem-estar': {
      titulo: 'Wellbeing',
      texto: 'Boundaries, relationships and looking after yourself.',
    },
  },
};

/**
 * Tipo da dica, também enviado ao GA4 no evento dica_clique:
 * blog = artigo público do blog, site = página do site, exclusivo = só Plus e VIP.
 */
export type TipoDica = 'blog' | 'site' | 'exclusivo';

export type Dica = {
  tema: TemaDica;
  tipo: TipoDica;
  titulo: string;
  resumo: string;
  /** Endereço externo (blog), interno do site ou da dica exclusiva no painel. */
  href: string;
};

/**
 * Páginas do site que entram em "Começar e crescer". Não estão no WordPress,
 * por isso ficam aqui.
 */
export const DICAS_DO_SITE: Record<Locale, Dica[]> = {
  pt: [
    {
      tema: 'comecar',
      tipo: 'site',
      titulo: 'Quanto ganha uma acompanhante',
      resumo: 'Simule os seus ganhos por mês com base no preço, nos encontros por semana e no plano.',
      href: '/quanto-ganha-acompanhante',
    },
    {
      tema: 'comecar',
      tipo: 'site',
      titulo: 'Guia para anunciantes',
      resumo: 'O registo passo a passo, a verificação, as fotos de cada plano, a Sugar do Dia, as indicações e as viagens.',
      href: '/ajuda-anunciantes',
    },
  ],
  en: [
    {
      tema: 'comecar',
      tipo: 'site',
      titulo: 'How much an escort earns',
      resumo: 'Estimate your monthly earnings from your price, meetings per week and plan.',
      href: '/quanto-ganha-acompanhante',
    },
    {
      tema: 'comecar',
      tipo: 'site',
      titulo: 'Guide for advertisers',
      resumo: 'Sign-up step by step, verification, photos per plan, Sugar of the Day, referrals and travel.',
      href: '/ajuda-anunciantes',
    },
  ],
};

type PostWp = {
  id: number;
  slug: string;
  link: string;
  title: { rendered: string };
  excerpt?: { rendered: string };
  /** Meta description do Yoast: é o resumo preferido, porque o excerto automático pode apanhar a caixa do autor. */
  yoast_head_json?: { description?: string };
  content?: { rendered: string };
  tags: number[];
  date: string;
};

const TEMPO_LIMITE_MS = 5000;

/** Credenciais para ler os artigos privados, ou null se não estiverem configuradas. */
function autorizacaoPrivados(): string | null {
  const user = process.env.WP_DICAS_USER;
  const senha = process.env.WP_DICAS_APP_PASSWORD;
  if (!user || !senha) return null;
  return `Basic ${Buffer.from(`${user}:${senha.replace(/\s+/g, '')}`).toString('base64')}`;
}

/** Os exclusivos podem ser lidos neste ambiente? */
export function exclusivosConfigurados(): boolean {
  return autorizacaoPrivados() !== null;
}

const ENTIDADES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  ndash: '–',
  mdash: '\u2014',
  laquo: '«',
  raquo: '»',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

/** Texto simples a partir do HTML do WordPress (títulos e excertos). */
export function textoSimples(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, nome: string) => ENTIDADES[nome.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .replace(/\s*\[(…|\.\.\.)\]\s*$/, '…')
    .trim();
}

/** Corta o resumo numa palavra inteira, para os cartões terem tamanhos parecidos. */
export function resumoCurto(texto: string, max = 190): string {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max);
  const espaco = corte.lastIndexOf(' ');
  return `${corte.slice(0, espaco > 120 ? espaco : max).replace(/[\s,.;:–]+$/, '')}…`;
}

async function pedirWp<T>(caminho: string, init: RequestInit & { next?: { revalidate: number } }): Promise<T | null> {
  try {
    const resposta = await fetch(`${BLOG_URL}/wp-json/wp/v2/${caminho}`, {
      ...init,
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
    if (!resposta.ok) {
      console.error(`Dicas: o WordPress respondeu ${resposta.status} a ${caminho}`);
      return null;
    }
    return (await resposta.json()) as T;
  } catch (error) {
    console.error(`Dicas: falha ao pedir ${caminho} ao WordPress:`, error);
    return null;
  }
}

/** Id da etiqueta de cada tema. Temas cuja etiqueta ainda não existe ficam de fora. */
async function etiquetasDosTemas(): Promise<Map<number, TemaDica>> {
  const slugs = TEMAS.map((t) => ETIQUETA_DO_TEMA[t]).join(',');
  const etiquetas = await pedirWp<{ id: number; slug: string }[]>(
    `tags?slug=${slugs}&per_page=20&_fields=id,slug`,
    { next: { revalidate: 3600 } },
  );
  const mapa = new Map<number, TemaDica>();
  for (const etiqueta of etiquetas ?? []) {
    const tema = TEMAS.find((t) => ETIQUETA_DO_TEMA[t] === etiqueta.slug);
    if (tema) mapa.set(etiqueta.id, tema);
  }
  return mapa;
}

/** Resumo do cartão: a meta description do Yoast ou, sem ela, o excerto. */
function resumoDoPost(post: PostWp): string {
  const texto = post.yoast_head_json?.description || post.excerpt?.rendered || '';
  return resumoCurto(textoSimples(texto));
}

/** Temas das etiquetas do artigo, na ordem da página. */
function temasDoPost(post: PostWp, etiquetas: Map<number, TemaDica>): TemaDica[] {
  const doPost = new Set(post.tags.map((id) => etiquetas.get(id)).filter((t): t is TemaDica => !!t));
  return TEMAS.filter((t) => doPost.has(t));
}

/**
 * Dicas públicas (artigos publicados do blog com etiqueta de tema), mais
 * recentes primeiro, e as páginas fixas do site.
 */
export async function dicasPublicas(locale: Locale): Promise<Dica[]> {
  const etiquetas = await etiquetasDosTemas();
  const doBlog: Dica[] = [];
  if (etiquetas.size > 0) {
    const posts = await pedirWp<PostWp[]>(
      `posts?tags=${[...etiquetas.keys()].join(',')}&per_page=100&orderby=date&order=desc&_fields=id,slug,link,title,excerpt,tags,date,yoast_head_json.description`,
      { next: { revalidate: 3600 } },
    );
    for (const post of posts ?? []) {
      for (const tema of temasDoPost(post, etiquetas)) {
        doBlog.push({
          tema,
          tipo: 'blog',
          titulo: textoSimples(post.title.rendered),
          resumo: resumoDoPost(post),
          href: post.link,
        });
      }
    }
  }
  return [...DICAS_DO_SITE[locale], ...doBlog];
}

/** Dicas exclusivas (artigos privados com etiqueta de tema). Vazio sem credenciais. */
export async function dicasExclusivas(): Promise<Dica[]> {
  const autorizacao = autorizacaoPrivados();
  if (!autorizacao) return [];
  const etiquetas = await etiquetasDosTemas();
  if (etiquetas.size === 0) return [];
  const posts = await pedirWp<PostWp[]>(
    `posts?status=private&tags=${[...etiquetas.keys()].join(',')}&per_page=100&orderby=date&order=desc&_fields=id,slug,title,excerpt,tags,date,yoast_head_json.description`,
    { headers: { Authorization: autorizacao }, cache: 'no-store' },
  );
  const dicas: Dica[] = [];
  for (const post of posts ?? []) {
    // Na lista dos exclusivos (sem abas por tema), cada artigo aparece uma
    // vez, com o primeiro tema.
    const [tema] = temasDoPost(post, etiquetas);
    if (!tema) continue;
    dicas.push({
      tema,
      tipo: 'exclusivo',
      titulo: textoSimples(post.title.rendered),
      resumo: resumoDoPost(post),
      href: `/profile/dicas/${post.slug}`,
    });
  }
  return dicas;
}

export type DicaExclusiva = { tema: TemaDica; titulo: string; html: string; data: Date };

/** Uma dica exclusiva completa, ou null se não existir ou não for uma dica. */
export async function dicaExclusiva(slug: string): Promise<DicaExclusiva | null> {
  const autorizacao = autorizacaoPrivados();
  if (!autorizacao || !/^[a-z0-9-]+$/.test(slug)) return null;
  const [etiquetas, posts] = await Promise.all([
    etiquetasDosTemas(),
    pedirWp<PostWp[]>(`posts?status=private&slug=${slug}&_fields=id,slug,title,content,tags,date`, {
      headers: { Authorization: autorizacao },
      cache: 'no-store',
    }),
  ]);
  const post = posts?.[0];
  if (!post) return null;
  const [tema] = temasDoPost(post, etiquetas);
  if (!tema) return null;
  return {
    tema,
    titulo: textoSimples(post.title.rendered),
    html: htmlSeguro(post.content?.rendered ?? ''),
    data: new Date(post.date),
  };
}

/** Vídeos que podem aparecer numa dica exclusiva (têm de estar também no frame-src da CSP). */
const IFRAMES_PERMITIDOS = ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'];

/**
 * Lista do que o HTML de uma dica exclusiva pode ter. Tudo o resto sai:
 * scripts, estilos, formulários, atributos de evento, javascript: e iframes
 * que não sejam de vídeo.
 */
const OPCOES_HTML: sanitizeHtml.IOptions = {
  allowedTags: [
    'p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'blockquote',
    'ul', 'ol', 'li', 'a', 'img', 'figure', 'figcaption', 'hr', 'div', 'span',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'iframe',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading'],
    iframe: ['src', 'title', 'width', 'height', 'allow', 'allowfullscreen', 'referrerpolicy'],
    th: ['colspan', 'rowspan'],
    td: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['https', 'mailto', 'tel'],
  allowProtocolRelative: false,
  allowedIframeHostnames: IFRAMES_PERMITIDOS,
  allowIframeRelativeUrls: false,
  // Um iframe recusado perde o src; sem esta regra ficava uma caixa vazia.
  exclusiveFilter: (frame) => frame.tag === 'iframe' && !frame.attribs.src,
  transformTags: {
    // Links para fora do site abrem em nova aba, sem dar acesso à janela.
    a: (tagName, attribs) => {
      const externo = /^https?:\/\//i.test(attribs.href ?? '') && !/^https:\/\/(www\.)?onesugar\.pt(\/|$)/i.test(attribs.href ?? '');
      return {
        tagName,
        attribs: externo ? { ...attribs, target: '_blank', rel: 'noopener noreferrer' } : attribs,
      };
    },
  },
};

/**
 * O HTML vem do nosso WordPress, escrito pela equipa, mas é mostrado dentro
 * de uma área com sessão: passa pelo sanitize-html com a lista acima.
 */
export function htmlSeguro(html: string): string {
  return sanitizeHtml(html, OPCOES_HTML);
}
