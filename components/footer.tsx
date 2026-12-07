import Image from "next/image"
import { SquarePlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LocaleLink } from "@/components/locale-link"
import { getLocale } from "@/lib/locale.server"
import { nomeDistrito } from "@/lib/districts"

/**
 * Distritos no rodapé: uma ligação de todas as páginas do site para cada
 * página de distrito. Ajuda o Google a tratá-las como as páginas principais
 * (e a mostrá-las como sitelinks). Primeiro os de maior procura, depois os
 * restantes por ordem alfabética.
 */
const DISTRITOS_RODAPE = [
  "lisboa", "porto", "faro", "setubal", "braga", "coimbra", "leiria", "aveiro", "madeira",
  "beja", "braganca", "castelo-branco", "evora", "guarda", "portalegre", "santarem",
  "viana-do-castelo", "vila-real", "viseu",
] as const

// Termos, Privacidade e Cookies ainda só existem em português: no rodapé
// inglês o nome vem em inglês, com a indicação do idioma da página.
const FOOTER_TEXT = {
  pt: {
    links: [
      { label: "Ajuda para Anunciantes", href: "/ajuda-anunciantes" },
      { label: "Termos e Condições", href: "/termos-e-condicoes" },
      { label: "Política de Privacidade", href: "/politica-de-privacidade" },
      { label: "Política de Cookies", href: "/politica-de-cookies" },
      { label: "Sobre", href: "/sobre" },
    ],
    about: "Sobre a",
    name: "Nome",
    address: "Endereço",
    phone: "Telefone",
    city: "Lisboa, Portugal",
    createAd: "CRIAR ANÚNCIO",
    rights: "Todos os direitos reservados.",
    districts: "Acompanhantes por distrito",
  },
  en: {
    links: [
      { label: "Help for advertisers", href: "/ajuda-anunciantes" },
      // As três páginas legais já têm versão inglesa em /en.
      { label: "Terms and Conditions", href: "/termos-e-condicoes" },
      { label: "Privacy Policy", href: "/politica-de-privacidade" },
      { label: "Cookie Policy", href: "/politica-de-cookies" },
      { label: "About", href: "/sobre" },
    ],
    about: "About",
    name: "Name",
    address: "Address",
    phone: "Phone",
    city: "Lisbon, Portugal",
    createAd: "CREATE A LISTING",
    rights: "All rights reserved.",
    districts: "Escorts by district",
  },
} as const

export default async function Footer() {
  const locale = await getLocale()
  const t = FOOTER_TEXT[locale]
  const navigationLinks = t.links

  return (
    <footer className="border-t border-neutral-200 bg-neutral-100 text-neutral-900 py-10 px-6 md:px-12 lg:px-20 dark:border-transparent dark:bg-neutral-900 dark:text-neutral-100">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Left section - About OneSugar */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Image
                src="/sugar-logo.svg"
                width={32}
                height={32}
                alt="OneSugar logo"
                className="dark:invert"
              />
              <h3 className="text-lg font-normal">
                {t.about} <span className="font-bold">OneSugar</span>
              </h3>
            </div>
            <div className="text-neutral-600 dark:text-neutral-400 text-sm leading-relaxed space-y-3">
              <p>a sweet hotter than usual</p>
              <p>
                <strong>{t.name}:</strong> OneSugar
              </p>
              <p>
                <strong>{t.address}:</strong> {t.city}
              </p>
              <p>
                <strong>{t.phone}:</strong> +351 913 895 353

              </p>
            </div>
          </div>

          {/* Center section - Navigation Links */}
          <div className="flex flex-col items-start md:items-center">
            <nav className="flex flex-col gap-3">
              {navigationLinks.map((link) => (
                <LocaleLink
                  locale={locale}
                  key={link.href}
                  href={link.href}
                  className="text-neutral-800 hover:text-rose-600 dark:text-neutral-100 dark:hover:text-white font-medium transition-colors"
                >
                  {link.label}
                </LocaleLink>
              ))}
              <Button
                variant="outline"
                className="mt-4 border-neutral-300 bg-transparent text-neutral-900 hover:bg-neutral-200 dark:border-neutral-600 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:hover:text-white gap-2"
                asChild
              >
                <LocaleLink locale={locale} href="/anunciar">
                  <SquarePlus className="h-4 w-4 text-violet-500" />
                  {t.createAd}
                </LocaleLink>
              </Button>
            </nav>
          </div>

          {/* Right section - Classifik Attribution */}
          <div className="flex flex-col items-start md:items-end">
            <div className="space-y-4">
              <p className="text-neutral-500 text-xs">
                &copy; {new Date().getFullYear()} OneSugar. {t.rights}
              </p>
            </div>
          </div>
        </div>

        {/* Distritos */}
        <nav
          aria-label={t.districts}
          className="mt-10 border-t border-neutral-200 pt-6 dark:border-neutral-800"
        >
          <p className="mb-3 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {t.districts}
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {DISTRITOS_RODAPE.map((slug) => (
              <li key={slug}>
                <LocaleLink
                  locale={locale}
                  href={`/location/${slug}`}
                  className="text-neutral-600 hover:text-rose-600 dark:text-neutral-400 dark:hover:text-white transition-colors"
                >
                  {nomeDistrito(slug, locale)}
                </LocaleLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
