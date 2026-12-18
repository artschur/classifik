/**
 * Formato do conteúdo de cada distrito, partilhado pela versão portuguesa
 * (page.tsx) e pela inglesa (en/).
 */
export interface EditorialSection {
  heading?: string;
  paragraphs: string[];
}

export interface NearbyLink {
  city: string;
  slug: string;
}

/** Artigo do blog ligado à página do distrito (só a versão inglesa usa, por agora). */
export interface BlogGuide {
  title: string;
  href: string;
}

export interface CityFAQItem {
  q: string;
  a: string;
}

export interface CityData {
  title: string;
  description: string;
  h1: string;
  intro?: string;
  editorial?: {
    mainHeading: string;
    sections: EditorialSection[];
    nearbyLinks: NearbyLink[];
    /** Guias do blog sobre o distrito, mostrados depois dos distritos vizinhos. */
    guides?: BlogGuide[];
  };
  faq?: CityFAQItem[];
}
