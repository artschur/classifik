import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_HEADER, PATH_HEADER, hasEnglish, localizeHref, stripLocale } from "./lib/i18n";

import { distritoConhecido } from "./lib/districts";
import { COOKIE_INDICACAO, DURACAO_COOKIE_INDICACAO_S, FORMATO_CODIGO } from "./lib/indicacoes";

// Define protected routes
const isPublicRoute = createRouteMatcher([
  "/",
  "/sitemap.xml",
  "/robots.txt",
  "/location",
  "/location/(.*)",
  "/companions",
  "/companions/(.*)",
  "/blog",
  "/blog/(.*)",
  // O /checkout fica deliberadamente fora desta lista: a tabela de preços é
  // informação para quem anuncia, não para quem procura acompanhante. O
  // portão que conta está na própria página, porque aqui qualquer sessão
  // autenticada passaria, incluindo a de um cliente.
  "/politica-de-cookies",
  "/politica-de-privacidade",
  "/termos-e-condicoes",
  "/sobre",
  "/contos",
  "/contos/(.*)",
  "/ajuda-anunciantes",
  "/anunciar",
  "/quanto-ganha-acompanhante",
  // Convite para reclamar um perfil: quem o abre ainda pode não ter conta, e
  // a página explica antes de pedir para entrar.
  "/convite/(.*)",
]);

/**
 * Áreas que pedem sessão. Sem sessão, só estas levam ao ecrã de login.
 *
 * Antes, tudo o que não estava na lista pública ia para o login, incluindo
 * endereços que não existem: um link partido ou uma URL antiga respondia com
 * redireccionamento para accounts.onesugar.pt/sign-in em vez de 404, e era
 * isso que o Google via. Agora um endereço desconhecido segue para a página e
 * o Next responde 404.
 *
 * Rota privada nova: acrescentar aqui. As páginas privadas continuam a
 * confirmar a sessão do lado delas.
 */
const isPrivateRoute = createRouteMatcher([
  "/admin(.*)",
  "/api(.*)",
  "/block(.*)",
  "/checkout(.*)",
  "/onboarding(.*)",
  "/profile(.*)",
  "/promocoes(.*)",
  "/success(.*)",
  "/test(.*)",
  "/verify(.*)",
]);

// Define public API routes that should bypass auth
const isPublicApiRoute = createRouteMatcher([
  "/api/stripe", // Stripe webhook needs to be public
  "/api/webhook", // Add other webhook endpoints if needed
]);

/**
 * Versões em inglês: /en/x é reescrito para a mesma página /x, com o idioma
 * num cabeçalho interno que as páginas lêem. Páginas sem versão inglesa
 * redireccionam para o português. O cabeçalho é sempre definido aqui, por
 * isso um valor enviado de fora nunca chega às páginas.
 */
/**
 * Caminho que não corresponde a nenhuma página: reescrever para ele devolve o
 * 404 do Next com o estado HTTP certo, sem mudar o endereço na barra.
 */
const ROTA_INEXISTENTE = "/_pagina-inexistente";

/**
 * Link de indicação (?ref=CODIGO): guarda o código num cookie, para o perfil
 * criado mais tarde ficar ligado a quem indicou (db/queries/indicacoes.ts).
 * Não substitui um código já guardado: conta a primeira indicação.
 */
function guardarIndicacao(req: NextRequest, res: NextResponse): NextResponse {
  const codigo = req.nextUrl.searchParams.get("ref")?.trim().toUpperCase();
  if (codigo && FORMATO_CODIGO.test(codigo) && !req.cookies.get(COOKIE_INDICACAO)) {
    res.cookies.set(COOKIE_INDICACAO, codigo, {
      maxAge: DURACAO_COOKIE_INDICACAO_S,
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: req.nextUrl.protocol === "https:",
    });
  }
  return res;
}

function withLocale(req: NextRequest) {
  return guardarIndicacao(req, withLocaleSemIndicacao(req));
}

function withLocaleSemIndicacao(req: NextRequest) {
  const { locale, path } = stripLocale(req.nextUrl.pathname);
  const headers = new Headers(req.headers);
  headers.set(LOCALE_HEADER, locale);
  headers.set(PATH_HEADER, path);

  if (locale === "en") {
    // /en/location/<slug> que não é distrito: 404 aqui mesmo. Antes ia para
    // /location/<slug> com um 307 e acabava numa página vazia com estado 200.
    const slug = path.match(/^\/location\/([^/]+)$/)?.[1];
    if (slug && !hasEnglish(path) && !distritoConhecido(slug)) {
      const target = req.nextUrl.clone();
      target.pathname = ROTA_INEXISTENTE;
      return NextResponse.rewrite(target, { request: { headers } });
    }
    if (!hasEnglish(path)) {
      const target = req.nextUrl.clone();
      target.pathname = path;
      return NextResponse.redirect(target, 307);
    }
    const target = req.nextUrl.clone();
    target.pathname = path;
    return NextResponse.rewrite(target, { request: { headers } });
  }
  return NextResponse.next({ request: { headers } });
}

export default clerkMiddleware(async (auth, req) => {
  // As regras de acesso são as mesmas nas duas línguas: /en/checkout pede
  // sessão como /checkout. Por isso as listas abaixo são comparadas com o
  // caminho sem o prefixo /en, e os redireccionamentos mantêm o idioma.
  const { locale, path } = stripLocale(req.nextUrl.pathname);
  const semPrefixo = { nextUrl: { pathname: path } } as NextRequest;
  const naLista = (lista: (r: NextRequest) => boolean) => lista(semPrefixo);
  const irPara = (destino: string) =>
    NextResponse.redirect(new URL(localizeHref(destino, locale), req.url));

  // Allow search engine bots to crawl public routes without redirection
  const userAgent = req.headers.get("user-agent") || "";
  const isBot = /googlebot|bingbot|yandexbot|baiduspider|facebot|facebookexternalhit|twitterbot|rogerbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest\/0\.|pinterestbot|slackbot|vkShare|W3C_Validator/i.test(userAgent);

  if (isPublicApiRoute(req)) {
    return withLocale(req);
  }

  // Bots should only access public routes, if they hit a non-public route we let them proceed to the 404 or Auth check naturally
  if (isBot && naLista(isPublicRoute)) {
    return withLocale(req);
  }

  const { userId, sessionClaims } = await auth();

  if (!userId) {
    if (naLista(isPublicRoute) || !naLista(isPrivateRoute)) {
      return withLocale(req);
    }
    const { redirectToSignIn } = await auth();
    return redirectToSignIn();
  }

  const metadata = sessionClaims?.metadata
  console.log(metadata)

  // if logged in allow to public routes
  if (naLista(isPublicRoute)) {
    return withLocale(req);
  }

  const isCompanion = metadata?.isCompanion;
  const onboardingComplete = metadata?.onboardingComplete;
  const isFirstStepRegistrationComplete = metadata?.isRegistrationComplete;

  if (onboardingComplete === false) {
    if (!path.startsWith("/onboarding")) {
      return irPara("/onboarding");
    }
    return withLocale(req);
  }

  // Só se prende quem ainda não tem perfil. A verificação (vídeo e
  // documento) pode ficar para depois: já não há desvio para lá, e quem não a
  // fez vê avisos no painel, na edição e no próprio anúncio.
  if (isCompanion && isFirstStepRegistrationComplete === false) {
    if (!path.startsWith("/companions/register")) {
      return irPara("/companions/register");
    }
    return withLocale(req);
  }

  return withLocale(req);
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    "/(api|trpc)(.*)",
  ],
};
