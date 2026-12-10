import type { Metadata, Viewport } from 'next';
import {
  BRAND_ALTERNATE_NAMES,
  BRAND_NAME,
  BRAND_OFFICIAL_PROFILES,
  ORGANIZATION_ID,
} from '@/lib/brand';
import { Geist, Geist_Mono } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Analytics } from '@vercel/analytics/react';
import Script from 'next/script';
import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import { clerkPt } from '@/lib/clerk-pt';
import Footer from '@/components/footer';
import { Toaster } from '@/components/ui/toaster';
import Navbar from '@/components/header';
import { RDLeadSync } from '@/components/rd-lead-sync';
import { ThemeProvider } from '@/components/theme-provider';
import { TwoStepModal } from '@/components/two-step-modal';
import { CtaClickTracker } from '@/components/cta-click-tracker';
import { LocaleProvider } from '@/components/locale-provider';
import { getLocale } from '@/lib/locale.server';
import { cookies } from 'next/headers';
import { COOKIE_MAIORIDADE } from '@/lib/maioridade';
import { HTML_LANG, OG_LOCALE } from '@/lib/i18n';

const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? 'G-30XJX7BT9D';

// O GA4 só carrega no site oficial. Os previews da Vercel (um por PR) estavam
// a enviar visitas de teste para a mesma propriedade e apareciam no GA4 como
// domínios e páginas do site.
const LOAD_GA = process.env.VERCEL_ENV === 'production';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
});

const baseMetadata: Metadata = {
  metadataBase: new URL('https://www.onesugar.pt'),
  title: {
    default: 'OneSugar | Acompanhantes em Portugal',
    // A marca entra só por aqui. Os títulos das páginas não a repetem, senão
    // o resultado fica "Página | OneSugar | OneSugar".
    template: '%s | OneSugar',
  },
  description:
    'A sua escolha segura para acompanhantes premium em Portugal. Privacidade garantida e perfis revistos pela equipa. Encontre a discrição que merece na Onesugar.',
  // CANONICAL: não é definido aqui de propósito. O metadata do layout raiz é
  // herdado por todas as rotas, e um canonical neste ponto fazia com que
  // qualquer página sem canonical próprio (institucionais, contos) se
  // declarasse duplicada da homepage. Cada página indexável define o seu
  // próprio alternates.canonical; a homepage define o dela em app/page.tsx.
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'OneSugar | Acompanhantes em Portugal',
    description: 'A sua escolha segura para acompanhantes premium em Portugal.',
    url: 'https://www.onesugar.pt',
    siteName: 'OneSugar',
    locale: 'pt_PT',
    type: 'website',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'OneSugar, acompanhantes premium em Portugal',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OneSugar | Acompanhantes em Portugal',
    description: 'A sua escolha segura para acompanhantes premium em Portugal.',
    images: ['/images/og-image.jpg'],
  },
};

// Valores por omissão em inglês para as páginas /en/. Cada página define os
// seus próprios título, descrição, canonical e hreflang; isto só cobre o que
// uma página não definir.
const EN_DEFAULTS = {
  title: 'OneSugar | Verified Escorts in Portugal',
  description:
    'Verified escorts and companions in Lisbon, Porto, the Algarve and across Portugal. Every profile reviewed by our team, with full discretion.',
  ogDescription: 'Verified escorts and companions across Portugal.',
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  if (locale !== 'en') return baseMetadata;
  return {
    ...baseMetadata,
    title: { default: EN_DEFAULTS.title, template: '%s | OneSugar' },
    description: EN_DEFAULTS.description,
    openGraph: {
      ...baseMetadata.openGraph,
      title: EN_DEFAULTS.title,
      description: EN_DEFAULTS.ogDescription,
      url: 'https://www.onesugar.pt/en',
      locale: OG_LOCALE.en,
      images: [
        {
          url: '/images/og-image.jpg',
          width: 1200,
          height: 630,
          alt: 'OneSugar, verified escorts in Portugal',
        },
      ],
    },
    twitter: {
      ...baseMetadata.twitter,
      title: EN_DEFAULTS.title,
      description: EN_DEFAULTS.ogDescription,
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#000000',
  colorScheme: 'dark',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  // A confirmação de maioridade lê-se aqui, no servidor, para o aviso nem
  // chegar a ser desenhado a quem já a deu (ver app/actions/maioridade.ts).
  const idadeConfirmada = (await cookies()).get(COOKIE_MAIORIDADE)?.value === '1';
  return (
    <html
      lang={HTML_LANG[locale]}
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://vacjsnuttfzgcdaaqjxd.supabase.co" />
        <link rel="preconnect" href="https://images.ctfassets.net" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.google-analytics.com" />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />
        <link rel="dns-prefetch" href="https://www.youtube-nocookie.com" />
        {/* Sem pré-carregamento de imagem aqui: o layout vale para todas as
            páginas, e o /onesugar-mobile.jpeg (952 KB) da home antiga era
            descarregado com prioridade máxima em todas elas no telemóvel,
            mesmo sem ser usado. Cada página dá prioridade à sua própria
            imagem principal (priority no next/image). */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              '@id': ORGANIZATION_ID,
              name: BRAND_NAME,
              alternateName: BRAND_ALTERNATE_NAMES,
              url: 'https://www.onesugar.pt',
              ...(BRAND_OFFICIAL_PROFILES.length
                ? { sameAs: BRAND_OFFICIAL_PROFILES }
                : {}),
              logo: 'https://www.onesugar.pt/logo.png',
              description:
                'A sua escolha segura para acompanhantes premium em Portugal.',
              address: [
                {
                  '@type': 'PostalAddress',
                  addressLocality: 'Lisboa',
                  addressCountry: 'PT',
                },
                {
                  '@type': 'PostalAddress',
                  addressLocality: 'Porto',
                  addressCountry: 'PT',
                },
              ],
              contactPoint: {
                '@type': 'ContactPoint',
                telephone: '+351 913 895 353',
                contactType: 'customer service',
              },
            }),
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col">
        {/* As janelas do Clerk (entrar, registar, menu da conta) em português
            de Portugal; em /en ficam no inglês de origem. */}
        <ClerkProvider localization={locale === 'en' ? undefined : clerkPt}>
          {/* afterInteractive em vez de lazyOnload: com lazyOnload o GA4 só
              carregava com a página ociosa, e quem saía depressa (comum em
              quem chega da pesquisa) não era contado. */}
          {LOAD_GA && (
            <>
              <Script
                src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
                strategy="afterInteractive"
              />
              <Script id="google-analytics" strategy="afterInteractive">
                {`
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  window.gtag = gtag;
                  gtag('js', new Date());
                  gtag('config', '${GA_MEASUREMENT_ID}');
                `}
              </Script>
            </>
          )}
          <CtaClickTracker />

          <LocaleProvider locale={locale}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <Navbar />
            {/* Não desenha nada: garante que quem acaba de criar conta entra
                no RD Station, seja qual for a página por onde chegou. */}
            <RDLeadSync />
            <main className="flex-grow">{children}</main>
            <Footer />
            <Toaster />
            <TwoStepModal idadeConfirmada={idadeConfirmada} />
          </ThemeProvider>
          </LocaleProvider>

          <Analytics />
          <SpeedInsights />
        </ClerkProvider>
      </body>
    </html>
  );
}
