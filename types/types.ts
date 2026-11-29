import { Characteristic, City, Companion } from "../db/schema";

export interface Media {
  publicUrl: string;
  type?: "image" | "video";
  /**
   * Enquadramento não destrutivo, guardado por foto. O ponto focal é em
   * percentagem (50/50 é o centro, que era o comportamento fixo do
   * object-cover) e o zoom também (100 é sem ampliação). Ficam opcionais para
   * o código que ainda passa apenas o URL continuar a funcionar.
   */
  focalX?: number;
  focalY?: number;
  zoom?: number;
  /** Identifica a foto para quem pode alterá-la (a própria sugar ou o admin). */
  storagePath?: string;
  /**
   * Foto enviada numa edição e ainda por aprovar. Só é preenchido na fila de
   * verificação: nas leituras públicas estas fotos nem chegam a ser lidas.
   */
  pendingApproval?: boolean;
}

export type CompanionPreview = Pick<Companion, "id" | "name" | "age"> & {
  price: number | string | null;
  city: string;
  images: (string | Media)[];
  planType?: string | null;
};

/** Um documento (ou vídeo) de verificação, como o admin o vê no cartão do /verify. */
export type DocumentoCartao = {
  id: number;
  document_type: string;
  storage_path: string;
  verified: boolean | null;
  status: string;
  verification_date: Date | string | null;
  notes: string | null;
  created_at: Date | string | null;
  /** Endereço assinado e temporário (o bucket é privado). Null se o ficheiro já não existir. */
  url: string | null;
};

export type CompanionFiltered = Pick<
  Companion,
  "id" | "name" | "shortDescription" | "price" | "age" | "verified"
> & {
  weight: string | null;
  height: string | null;
  eyeColor?: string | null;
  hairColor: string | null;
  silicone: boolean | null;
  tattoos: boolean | null;
  ethinicity: string | null;
  piercings: boolean | null;
  smoker: boolean | null;
  images: (string | Media)[];
  planType?: string | null;
  verificationVideoUrl?: string | null;
  /**
   * Os documentos do perfil, já com os endereços assinados. Só no /verify: vêm
   * junto com os cartões, num único pedido, em vez de um pedido por cartão.
   */
  documentos?: DocumentoCartao[];
  /** Selo "Verificada": documento visto pelo admin. Só nas listagens. */
  identityVerified?: boolean;
  /** Género gravado ('Feminino', 'Masculino', 'Trans'). Só nas listagens. */
  gender?: string | null;
  /** Nome do distrito na base ("Lisboa"). Só nas listagens. */
  city?: string | null;
  /**
   * Viagem de hoje: { fim: "aaaa-mm-dd", destino (null = fora de Portugal),
   * slug do destino }. Só nas listagens.
   */
  viagem?: { fim: string; destino: string | null; slug: string | null } | null;
  /** Descrição curta em inglês, para os cartões em /en. Só nas listagens. */
  shortDescriptionEn?: string | null;
  /** Áudio que está no perfil público. Só na fila de verificação. */
  currentAudioUrl?: string | null;
  /** Áudio novo à espera de aprovação. Só na fila de verificação. */
  pendingAudioUrl?: string | null;
  phone?: string;
  /**
   * Distingue, na fila de verificação, uma edição de um perfil que já está no
   * ar de um registo novo que nunca foi aprovado. Recusar os dois tem
   * consequências opostas: a edição é descartada, o registo é apagado.
   */
  isPendingEdit?: boolean;
  /** O que ela mudou face ao que está publicado, para o admin comparar. */
  pendingChanges?: PendingChange[];
  /**
   * Perfil que já esteve aprovado e que o admin devolveu à fila. Recusar
   * aqui apaga algo que esteve publicado, por isso o botão diz o que faz.
   */
  wasSentToReview?: boolean;
  /** Só na fila: estado do vídeo e do documento (db/queries/verificacao.ts). */
  verificacao?: "verificada" | "em-analise" | "parcial" | "recusada" | "por-enviar";
  /** Só na fila: vídeo e documento à espera. Aí não se aprova sem selo. */
  verificacaoCompletaPendente?: boolean;
  /** Só na fila: há vídeo ou documento por rever. */
  temDocumentosPendentes?: boolean;
  /** Só na fila: motivo da última recusa de documentos. */
  motivoRecusaDocumentos?: string | null;
  /** Só na fila: nenhuma característica preenchida (passo 5). */
  semCaracteristicas?: boolean;
  /** Só na fila: quando entrou (criação do perfil ou reenvio). */
  submittedAt?: Date | null;
  /** Só na fila: motivo da recusa anterior, se ela corrigiu e reenviou. */
  recusaAnterior?: string | null;
  /** Só na fila e no admin: por que via foi dado o selo. */
  identityVerifiedMethod?: string | null;
  /** Só na fila: está no ar e entrou só para rever vídeo e documento. */
  isDocsReview?: boolean;
  /**
   * Só na fila: importada que ela reivindicou e que continua na pausa posta
   * pela equipa. Aprovar põe-na no ar.
   */
  reivindicadaPorPublicar?: boolean;
};

export type PendingChange = {
  label: string;
  before: string;
  after: string;
};

export type FilterTypesCompanions = {
  hairColor?: string | null;
  search?: string;
  page?: string;
  price?: string;
  age?: string;
  sort?: string;
  silicone?: boolean;
  tattoos?: boolean;
  height?: string;
  weight?: string;
  smoker?: string;
  eyeColor?: string;
  /**
   * Género pedido. O tipo é tolerante às maiúsculas porque o selector do
   * filtro grava em minúsculas e a construção da consulta compara sempre em
   * minúsculas; exigir uma das duas formas aqui só criava conversões pelo
   * caminho.
   *
   * `todos` é o pedido explícito de não filtrar. É preciso um valor para
   * isso: sem parâmetro no endereço, a página de distrito abre em feminino,
   * por isso apagar o parâmetro deixaria a opção "Todos" sem efeito. A
   * construção da consulta não reconhece `todos` como género e não filtra.
   */
  gender?:
  | "Masculino"
  | "Feminino"
  | "Trans"
  | "masculino"
  | "feminino"
  | "trans"
  | "todos";
  /** "agora": só quem está disponível neste momento (dias e horas que definiu). */
  disponivel?: string;
};

export type CompanionById = Omit<
  Companion,
  | "id"
  | "created_at"
  | "updated_at"
  | "availability"
  | "reviews_summary"
  | "city_id"
  | "neighborhood_id"
  | "stripe_customer_id"
  // Interessa só à fila de verificação; a página do perfil não o lê.
  | "sent_to_review_at"
  // Estado do registo e auditoria do selo: só o admin e a própria os vêem,
  // por isso ficam fora da leitura pública (que vai para cache).
  | "submitted_at"
  | "rejected_at"
  | "rejection_reason"
  | "terms_accepted_at"
  | "identity_verified_at"
  | "identity_verified_by"
  | "identity_verified_method"
  // Controlo interno da tradução: a página só precisa dos textos e do estado.
  | "translation_source"
  | "translated_at"
  // Código do link de indicação: só a própria o vê, no painel.
  | "codigo_indicacao"
> & {
  // Add characteristics fields with exact names from select query
  weight: Characteristic["weight"];
  height: Characteristic["height"];
  ethnicity: Characteristic["ethnicity"];
  eyeColor: Characteristic["eye_color"];
  hairColor: Characteristic["hair_color"];
  hair_length: Characteristic["hair_length"];
  shoe_size: Characteristic["shoe_size"];
  silicone: Characteristic["silicone"];
  tattoos: Characteristic["tattoos"];
  piercings: Characteristic["piercings"];
  smoker: Characteristic["smoker"];
  images: string[];
};

export interface Review {
  id: number;
  companion_id: number;
  user_id: string;
  comment: string;
  created_at: Date;
  updated_at: Date;
}

export type CitySummary = Pick<City, "slug" | "city">;

export type Region = {
  name: string;
  cities: CitySummary[];
};

export const regions: Region[] = [
  {
    name: "Lisboa",
    cities: [
      { slug: "lisboa", city: "Lisboa" },
      { slug: "oeiras", city: "Oeiras" },
      { slug: "cascais", city: "Cascais" },
      { slug: "estoril", city: "Estoril" },
      { slug: "sintra", city: "Sintra" },
      { slug: "amadora", city: "Amadora" },
      { slug: "odivelas", city: "Odivelas" },
      { slug: "almada", city: "Almada" },
      { slug: "montijo", city: "Montijo" },
      { slug: "mafra", city: "Mafra" },
    ],
  },
  {
    name: "Porto",
    cities: [
      { slug: "porto", city: "Porto" },
      { slug: "vila-de-gaia", city: "Vila de Gaia" },
      { slug: "matosinhos", city: "Matosinhos" },
      { slug: "maia", city: "Maia" },
      { slug: "povoa-de-varzim", city: "Póvoa de Varzim" },
      { slug: "vila-do-conde", city: "Vila do Conde" },
    ],
  },
  {
    name: "Algarve",
    cities: [
      { slug: "faro", city: "Faro" },
      { slug: "albufeira", city: "Albufeira" },
      { slug: "portimao", city: "Portimão" },
      { slug: "vilamoura", city: "Vilamoura" },
      { slug: "tavira", city: "Tavira" },
      { slug: "lagos", city: "Lagos" },
    ],
  },
  {
    name: "Madeira",
    cities: [{ slug: "madeira", city: "Madeira" }],
  },
];
