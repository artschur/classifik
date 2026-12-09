"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { LocaleLink } from "@/components/locale-link";
import { useLocale } from "@/components/locale-provider";
import { localizeHref } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { City } from "@/db/schema";
import { updateCompanionFromForm } from "@/db/queries/companions";
import { IMaskInput } from "react-imask";
import { isValidPhoneNumber } from "react-phone-number-input";
import { PhoneInput } from "./phoneInput";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { useAuth, useUser } from "@clerk/nextjs";
import { FileUpload } from "@/components/ui/file-upload";
import {
  uploadImage,
  getImagesByAuthId,
  deleteImage,
  updateImagesOrder,
  updateImageFraming,
} from "@/db/queries/images";
import { PhotoSortableGrid, isVideo, type ManagedImage } from "@/components/photoSortableGrid";
import { AvisoQualidadeFotos } from "@/components/registo/aviso-qualidade-fotos";
import { FOTOS_GRATIS, FOTOS_MAXIMO, FOTOS_POR_PLANO, VIDEOS_POR_PLANO, limiteEmTexto } from "@/lib/limites-fotos";
import { ImageFramingDialog } from "@/components/imageFramingDialog";
import { mediaFraming } from "@/lib/image-framing";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { registerCompanionAction } from "@/app/actions/register";
import { medirContaCriada, medirErroPasso, medirPasso, medirPerfilCriado, type PassoRegisto } from "@/lib/ga-registo";
import { saveRegistrationContact } from "@/app/companions/register/action";
import { CompletarPerfilFields } from "@/components/registo/completar-perfil-fields";
import { PassosRegisto } from "@/components/registo/passos-registo";
import {
  CAMPOS_COMPLETAR,
  CAMPOS_INFORMACOES,
  CAMPOS_LOCALIZACAO,
  esquemasRegisto,
  type RegisterCompanionFormValues,
} from "@/lib/registo-schema";

// O tipo vive com os esquemas (lib/registo-schema), que o servidor também usa.
export type { RegisterCompanionFormValues };

/**
 * Registo novo: os três passos que criam o perfil (o 4 e o 5 têm página
 * própria). Edição: os mesmos, mais o resto do perfil, que no registo é o
 * passo 5.
 */
const SECCOES = {
  pt: {
    registo: ["Informações", "Localização", "Fotos"],
    edicao: ["Informações", "Localização", "Fotos", "Sobre si e características"],
  },
  en: {
    registo: ["Details", "Location", "Photos"],
    edicao: ["Details", "Location", "Photos", "About you and features"],
  },
} as const;
const PAGINA_FOTOS = 2;

/** Campos dos passos 1 e 2 que ficam guardados no navegador se ela sair a meio. */
const CAMPOS_RASCUNHO = [
  "name",
  "phoneNumber",
  "description",
  "price",
  "age",
  "gender",
  "city",
  "state",
  "country",
  "neighborhood",
  "meets_at_hotel",
  "meets_at_own_place",
] as const;

const chaveRascunho = (userId: string) => `onesugar:registo-rascunho:${userId}`;

/**
 * Género: o valor gravado fica em português, só muda o que se mostra. Só
 * estes três: são os do filtro do site. "Outro" saiu porque o filtro não o
 * tinha, e o perfil ficava fora de todas as listas (só aparecia em "Todos").
 */
const GENEROS = [
  { value: "Feminino", pt: "Feminino", en: "Female" },
  { value: "Masculino", pt: "Masculino", en: "Male" },
  { value: "Trans", pt: "Trans", en: "Trans" },
] as const;

const TEXT = {
  pt: {
    faltaCampoTitulo: "Falta preencher um campo",
    faltaCampoEtapa: (etapa: string) => `Verifique a etapa "${etapa}" antes de guardar.`,
    faltaCampoGeral: "Verifique os campos assinalados antes de guardar.",
    limiteTitulo: "Limite atingido",
    limiteDescricao: (fotos: number, videos: number) => `O seu plano permite ${limiteEmTexto(fotos, videos, "pt")}.`,
    algunsNaoEnviadosTitulo: "Alguns ficheiros não foram enviados",
    algunsNaoEnviadosDescricao: (fotos: number, videos: number) =>
      `O seu plano permite ${limiteEmTexto(fotos, videos, "pt")}. Os restantes ficheiros não foram enviados.`,
    aEnviar: "Enviando arquivos...",
    falhaRegisto: "Falha no registro",
    algoErrado: "Algo deu errado",
    falhaEnvioArquivos: (n: number) => `Falha ao enviar ${n} arquivos`,
    falhaUpload: "Falha no upload",
    imagensEnviadas: "Ficheiros enviados",
    imagensEnviadasDescricao: (n: number) =>
      n === 1 ? "1 ficheiro enviado com sucesso" : `${n} ficheiros enviados com sucesso`,
    imagensApagadas: "Images deleted",
    imagensApagadasDescricao: (n: number) => `Successfully deleted ${n} images`,
    falhaApagar: "Delete failed",
    algoErradoApagar: "Something went wrong",
    imagemApagada: "Image deleted",
    imagemApagadaDescricao: "Your image has been deleted successfully",
    ordemFalhou: "Não foi possível guardar a ordem",
    tenteNovamente: "Tenta novamente.",
    ordemGuardada: "Ordem guardada",
    ordemGuardadaDescricao: "O teu perfil mostra as fotos por esta ordem.",
    enquadramentoFalhou: "Não foi possível guardar o enquadramento",
    enquadramentoGuardado: "Enquadramento guardado",
    enquadramentoGuardadoDescricao: "A foto original não foi alterada.",
    limiteRegistoDescricao: `O perfil gratuito permite até ${FOTOS_GRATIS} fotos.`,
    semVideosTitulo: "Vídeos só nos planos Plus e VIP",
    semVideosDescricao: `O plano Plus permite ${VIDEOS_POR_PLANO.plus} vídeo e o VIP até ${VIDEOS_POR_PLANO.vip}.`,
    regraRegisto: `Pode adicionar até ${FOTOS_GRATIS} fotos. É precisa pelo menos 1 foto. Os vídeos estão disponíveis nos planos Plus e VIP.`,
    limiteGratisAtingido: `Limite de ${FOTOS_GRATIS} fotos do perfil gratuito atingido. Com um plano pode ter até ${FOTOS_POR_PLANO.classic} fotos (Clássico), ${FOTOS_POR_PLANO.plus} fotos e ${VIDEOS_POR_PLANO.plus} vídeo (Plus) ou ${FOTOS_POR_PLANO.vip} fotos e ${VIDEOS_POR_PLANO.vip} vídeos (VIP).`,
    planoMaior: "Um plano acima permite mais.",
    fotosCurto: "fotos",
    videosCurto: "vídeos",
    fotosEscondidas:
      "O seu plano atual atingiu o limite de conteúdos permitidos. Os restantes conteúdos ficam guardados e poderão voltar a ficar visíveis ao contratar um plano que os permita.",
    verPlanos: "Ver planos",
    planosDepoisAprovacao: "Os planos ficam disponíveis no seu painel depois de o perfil ser aprovado.",
    fotosObrigatorias: "Fotos obrigatórias",
    fotosObrigatoriasDescricao: "Por favor, adicione pelo menos uma foto antes de continuar.",
    falhaGuardar: "Falha ao guardar",
    perfilReenviado: "Perfil reenviado",
    alteracoesEnviadas: "Alterações enviadas",
    perfilAtualizado: "Perfil Atualizado",
    perfilReenviadoDescricao: "A equipa vai voltar a analisar o seu perfil.",
    alteracoesEnviadasDescricao:
      "O seu anúncio continua no ar com a versão aprovada. As alterações, incluindo fotos novas, aparecem assim que forem revistas.",
    perfilAtualizadoDescricao: "Seu perfil foi atualizado com sucesso.",
    falhaAtualizacao: "Falha na atualização",
    saltarEtapa: "Salte para a etapa que quer alterar. Pode guardar a partir de qualquer uma.",
    editarPerfil: "Editar perfil",
    editarDescricao: "Edite os seus detalhes.",
    fotosDescricao: "O seu perfil é criado com a primeira foto e segue logo para a nossa equipa.",
    essencialDescricao: "Só o essencial. O resto do perfil pode completar no fim.",
    nome: "Nome",
    telefone: "Numero de Telefone",
    telefonePlaceholder: "Insira seu numero de telefone",
    descricao: "Descrição",
    descricaoPlaceholder: "Conte um pouco sobre você e o que gosta.",
    preco: "Preço (por hora)",
    precoPlaceholder: "Insira seu preço cobrado",
    idade: "Idade",
    idadePlaceholder: "Selecione sua idade",
    genero: "Gênero",
    generoPlaceholder: "Selecione seu gênero",
    regrasTitulo: "Regras importantes",
    regras: [
      "Maioridade: se optar por não enviar um documento de identificação, a nossa equipa poderá pedi-lo para comprovar a sua maioridade. Se não for possível comprovar a idade, o anúncio não será aprovado ou poderá ser suspenso.",
      "Autenticidade das fotografias: a utilização de fotografias roubadas, identidades falsas ou a tentativa de se fazer passar por outra pessoa resulta no banimento definitivo da plataforma.",
    ],
    declaro: "Declaro que tenho 18 anos ou mais e aceito os",
    termos: "Termos e Condições",
    eA: "e a",
    privacidade: "Política de Privacidade",
    localizacao: "Localização",
    distrito: "Distrito",
    distritoPlaceholder: "Selecione seu distrito",
    concelho: "Concelho",
    concelhoPlaceholder: "Digite seu concelho",
    hotel: "Atende em Hotel",
    hotelPergunta: "Você atende clientes em hotéis?",
    localProprio: "Atende em Local Próprio",
    localProprioPergunta: "Você atende clientes em seu local?",
    aCriarPerfil: "A criar o seu perfil...",
    adicioneFotos: "Adicione fotos para que os clientes a possam conhecer melhor.",
    imagemSelecionada: "imagem selecionada",
    imagensSelecionadas: "imagens selecionadas",
    aApagar: "Deletando...",
    apagarSelecionadas: "Deletar Selecionadas",
    temCerteza: "Você tem certeza?",
    irreversivelVarias: (n: number) =>
      `Essa ação não pode ser desfeita. ${n} ${n === 1 ? "imagem será" : "imagens serão"} permanentemente removidas.`,
    irreversivelUma: "Essa ação não pode ser desfeita. O arquivo será permanentemente removido.",
    cancelar: "Cancelar",
    apagar: "Deletar",
    arrastaFotos: "Arrasta as fotos para mudar a ordem. É a ordem em que aparecem no teu perfil. Nas listagens não há capa fixa: o teu cartão mostra uma foto diferente a cada visita. No ícone de recorte podes escolher que parte da foto fica visível.",
    guardadoAutomatico:
      " Aqui as alterações são guardadas automaticamente, não precisas de carregar em guardar.",
    limiteAtingido: (fotos: number, videos: number) => `Limite atingido: o seu plano permite ${limiteEmTexto(fotos, videos, "pt")}.`,
    anterior: "Anterior",
    proximo: "Próximo",
    aAtualizar: "Atualizando...",
    aContinuar: "A continuar...",
    guardarAlteracoes: "Guardar alterações",
    continuarVerificacao: "Continuar para a verificação",
  },
  en: {
    faltaCampoTitulo: "A field still needs filling in",
    faltaCampoEtapa: (etapa: string) => `Check the "${etapa}" step before saving.`,
    faltaCampoGeral: "Check the highlighted fields before saving.",
    limiteTitulo: "Limit reached",
    limiteDescricao: (fotos: number, videos: number) => `Your plan allows ${limiteEmTexto(fotos, videos, "en")}.`,
    algunsNaoEnviadosTitulo: "Some files were not uploaded",
    algunsNaoEnviadosDescricao: (fotos: number, videos: number) =>
      `Your plan allows ${limiteEmTexto(fotos, videos, "en")}. The other files were not uploaded.`,
    aEnviar: "Uploading files...",
    falhaRegisto: "Sign up failed",
    algoErrado: "Something went wrong",
    falhaEnvioArquivos: (n: number) => `Failed to upload ${n} file${n !== 1 ? "s" : ""}`,
    falhaUpload: "Upload failed",
    imagensEnviadas: "Files uploaded",
    imagensEnviadasDescricao: (n: number) =>
      `${n} file${n !== 1 ? "s" : ""} uploaded successfully`,
    imagensApagadas: "Files deleted",
    imagensApagadasDescricao: (n: number) =>
      `${n} file${n !== 1 ? "s" : ""} deleted successfully`,
    falhaApagar: "Delete failed",
    algoErradoApagar: "Something went wrong",
    imagemApagada: "File deleted",
    imagemApagadaDescricao: "Your file has been deleted.",
    ordemFalhou: "We couldn't save the order",
    tenteNovamente: "Please try again.",
    ordemGuardada: "Order saved",
    ordemGuardadaDescricao: "Your profile shows your photos in this order.",
    enquadramentoFalhou: "We couldn't save the framing",
    enquadramentoGuardado: "Framing saved",
    enquadramentoGuardadoDescricao: "The original photo has not been changed.",
    limiteRegistoDescricao: `The free profile allows up to ${FOTOS_GRATIS} photos.`,
    semVideosTitulo: "Videos only on the Plus and VIP plans",
    semVideosDescricao: `The Plus plan allows ${VIDEOS_POR_PLANO.plus} video and VIP up to ${VIDEOS_POR_PLANO.vip}.`,
    regraRegisto: `You can add up to ${FOTOS_GRATIS} photos. At least 1 photo is required. Videos are available on the Plus and VIP plans.`,
    limiteGratisAtingido: `You have reached the free profile limit of ${FOTOS_GRATIS} photos. With a plan you can have up to ${FOTOS_POR_PLANO.classic} photos (Classic), ${FOTOS_POR_PLANO.plus} photos and ${VIDEOS_POR_PLANO.plus} video (Plus) or ${FOTOS_POR_PLANO.vip} photos and ${VIDEOS_POR_PLANO.vip} videos (VIP).`,
    planoMaior: "A higher plan allows more.",
    fotosCurto: "photos",
    videosCurto: "videos",
    fotosEscondidas:
      "Your current plan has reached its content limit. The rest of your content is kept and can show again when you choose a plan that allows it.",
    verPlanos: "See plans",
    planosDepoisAprovacao: "Plans become available in your dashboard once your profile is approved.",
    fotosObrigatorias: "Photos required",
    fotosObrigatoriasDescricao: "Please add at least one photo before continuing.",
    falhaGuardar: "Saving failed",
    perfilReenviado: "Profile sent again",
    alteracoesEnviadas: "Changes sent",
    perfilAtualizado: "Profile updated",
    perfilReenviadoDescricao: "The team will review your profile again.",
    alteracoesEnviadasDescricao:
      "Your listing stays live with the approved version. Your changes, including new photos, appear as soon as they have been reviewed.",
    perfilAtualizadoDescricao: "Your profile has been updated.",
    falhaAtualizacao: "Update failed",
    saltarEtapa: "Jump to the step you want to change. You can save from any of them.",
    editarPerfil: "Edit profile",
    editarDescricao: "Edit your details.",
    fotosDescricao: "Your profile is created with your first photo and goes straight to our team.",
    essencialDescricao: "Just the essentials. You can complete the rest of your profile at the end.",
    nome: "Name",
    telefone: "Phone number",
    telefonePlaceholder: "Enter your phone number",
    descricao: "Description",
    descricaoPlaceholder: "Tell us a little about yourself and what you enjoy.",
    preco: "Price (per hour)",
    precoPlaceholder: "Enter your rate",
    idade: "Age",
    idadePlaceholder: "Select your age",
    genero: "Gender",
    generoPlaceholder: "Select your gender",
    regrasTitulo: "Important rules",
    regras: [
      "Age: if you choose not to send an identity document, our team may ask for one to confirm you are an adult. If your age cannot be confirmed, the listing will not be approved or may be suspended.",
      "Authentic photos: using stolen photos, a fake identity or trying to pass yourself off as someone else results in a permanent ban from the platform.",
    ],
    declaro: "I confirm that I am 18 or over and I accept the",
    termos: "Terms and Conditions",
    eA: "and the",
    privacidade: "Privacy Policy",
    localizacao: "Location",
    distrito: "District",
    distritoPlaceholder: "Select your district",
    concelho: "Municipality",
    concelhoPlaceholder: "Enter your municipality",
    hotel: "Hotel visits",
    hotelPergunta: "Do you see clients at hotels?",
    localProprio: "Own place",
    localProprioPergunta: "Do you see clients at your own place?",
    aCriarPerfil: "Creating your profile...",
    adicioneFotos: "Add photos so clients can get to know you better.",
    imagemSelecionada: "file selected",
    imagensSelecionadas: "files selected",
    aApagar: "Deleting...",
    apagarSelecionadas: "Delete selected",
    temCerteza: "Are you sure?",
    irreversivelVarias: (n: number) =>
      `This cannot be undone. ${n} ${n === 1 ? "file will be" : "files will be"} permanently removed.`,
    irreversivelUma: "This cannot be undone. The file will be permanently removed.",
    cancelar: "Cancel",
    apagar: "Delete",
    arrastaFotos:
      "Drag the photos to change the order. This is the order they appear in on your profile. In the listings there is no fixed cover: your card shows a different photo on each visit. Use the crop icon to choose which part of the photo is shown.",
    guardadoAutomatico: " Changes here are saved automatically, you don't need to press save.",
    limiteAtingido: (fotos: number, videos: number) => `Limit reached: your plan allows ${limiteEmTexto(fotos, videos, "en")}.`,
    anterior: "Back",
    proximo: "Next",
    aAtualizar: "Saving...",
    aContinuar: "Continuing...",
    guardarAlteracoes: "Save changes",
    continuarVerificacao: "Continue to verification",
  },
} as const;

/** Os passos 1 e 2, para saber se mudaram depois de o perfil ser criado. */
const passosBase = (valores: Partial<RegisterCompanionFormValues>) =>
  JSON.stringify(CAMPOS_RASCUNHO.map((campo) => valores[campo] ?? null));

interface RegisterCompanionFormProps {
  cities: City[];
  companionData?:
  | (RegisterCompanionFormValues & { companionId: number })
  | null
  | undefined;
  /** Fotos que o plano permite (lib/limites-fotos.ts). */
  maxPhotos?: number;
  /** Vídeos que o plano permite (0 no gratuito e no Clássico). */
  maxVideos?: number;
  /**
   * Valores que a utilizadora já introduziu antes de chegar aqui (ex.: na
   * calculadora pública). Só se aplicam a um registo novo — nunca sobrepõem
   * dados de um perfil existente em edição.
   */
  prefill?: { phoneNumber?: string; price?: number };
  /** Perfil aprovado: pode comprar plano (e por isso ter mais fotos). */
  planosDisponiveis?: boolean;
  /** Secção onde a edição abre (os atalhos do painel abrem nas fotos). */
  paginaInicial?: number;
}

export function RegisterCompanionForm({
  cities,
  companionData,
  maxPhotos = FOTOS_GRATIS,
  maxVideos = 0,
  prefill,
  planosDisponiveis = false,
  paginaInicial = 0,
}: RegisterCompanionFormProps) {
  const locale = useLocale();
  const t = TEXT[locale];
  const esquemas = esquemasRegisto(locale);
  const emEdicao = Boolean(companionData);
  const formSections: readonly string[] = emEdicao ? SECCOES[locale].edicao : SECCOES[locale].registo;

  const [currentPage, setCurrentPage] = React.useState(() =>
    Math.min(Math.max(paginaInicial, 0), formSections.length - 1),
  );
  const [uploadStatus, setUploadStatus] = React.useState("");
  const [isRegistering, setIsRegistering] = React.useState(false);
  const [images, setImages] = React.useState<ManagedImage[]>([]);
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [imageToDelete, setImageToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [imageToFrame, setImageToFrame] = useState<ManagedImage | null>(null);
  const [isSavingFraming, setIsSavingFraming] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { getToken } = useAuth();

  const scrollToTop = () => {
    window.scrollTo({ top: 100, behavior: "smooth" });
  };

  // Nome e telemóvel já enviados ao RD com sucesso, para não repetir a chamada
  // sempre que ela sai do campo ou volta atrás e avança outra vez.
  const lastSentContactRef = React.useRef<string | null>(null);

  /**
   * Leva o telemóvel (e o nome, se já estiver escrito) ao RD antes de existir
   * perfil, que é o que permite voltar a falar com quem desiste a meio do
   * registo. Corre quando o telemóvel fica válido, ao passar o passo 1 e, por
   * segurança, na criação do perfil.
   *
   * Só marca como enviado depois de a chamada correr bem. Assim, se uma
   * tentativa falhar, a seguinte repete-a em vez de a dar por feita — e quando
   * correu bem, as seguintes não fazem nada.
   */
  const syncRegistrationContact = () => {
    const { name, phoneNumber } = form.getValues();
    if (!phoneNumber || !isValidPhoneNumber(phoneNumber)) return;

    const contact = `${name ?? ""}|${phoneNumber}`;
    if (lastSentContactRef.current === contact) return;

    void saveRegistrationContact(name ?? "", phoneNumber)
      .then(() => {
        lastSentContactRef.current = contact;
      })
      .catch(() => { });
  };

  const schemaDaPagina = (page: number) => {
    if (page === 0) {
      return emEdicao
        ? esquemas.informacoesSchema
        : esquemas.informacoesSchema.merge(esquemas.termosSchema);
    }
    if (page === 1) return esquemas.localizacaoSchema;
    if (emEdicao && page === 3) return esquemas.completarPerfilSchema;
    return null;
  };

  /** Valida a etapa atual e devolve os campos com erro (só os nomes, para o GA4). */
  const validateCurrentPage = async (): Promise<{ ok: boolean; campos: string[] }> => {
    const schema = schemaDaPagina(currentPage);
    if (!schema) return { ok: true, campos: [] };
    const result = await schema.safeParseAsync(form.getValues());
    if (result.success) return { ok: true, campos: [] };
    return { ok: false, campos: result.error.issues.map((i) => String(i.path[0] ?? "")) };
  };

  // GA4: cada passo do registo novo que ela abre (na edição não conta).
  React.useEffect(() => {
    if (!emEdicao) medirPasso((currentPage + 1) as PassoRegisto);
  }, [currentPage, emEdicao]);

  const handleNextPage = async () => {
    const { ok: isValid, campos } = await validateCurrentPage();
    if (!isValid && !emEdicao) medirErroPasso((currentPage + 1) as PassoRegisto, campos);
    if (isValid) {
      // A primeira etapa é a que tem nome e telemóvel. Só em registo novo:
      // na edição o perfil já existe e o contacto já está sincronizado.
      if (!emEdicao && currentPage === 0) {
        syncRegistrationContact();
      }

      setCurrentPage((prev) => prev + 1);
      scrollToTop();
    } else {
      form.trigger();
    }
  };

  const handlePreviousPage = () => {
    setCurrentPage((prev) => prev - 1);
    scrollToTop();
  };

  /**
   * Na edição o perfil já está todo preenchido, então saltar direto para a
   * etapa que se quer mexer não exige revalidar as anteriores. No cadastro
   * inicial continua a ser passo a passo, porque aí os dados ainda não existem.
   */
  const handleJumpToPage = (page: number) => {
    if (!emEdicao) return;
    setCurrentPage(page);
    scrollToTop();
  };

  /** Em que etapa vive cada campo, para poder levar a anunciante até ao erro. */
  const fieldToPage: Record<string, number> = {
    ...Object.fromEntries(CAMPOS_INFORMACOES.map((f) => [f, 0])),
    aceitouTermos: 0,
    ...Object.fromEntries(CAMPOS_LOCALIZACAO.map((f) => [f, 1])),
    ...(emEdicao ? Object.fromEntries(CAMPOS_COMPLETAR.map((f) => [f, 3])) : {}),
  };

  /**
   * Guardar a partir de qualquer etapa só funciona se um campo inválido noutra
   * etapa não fizer o formulário falhar em silêncio: sem isto, carregar em
   * guardar na aba das fotos não fazia nada visível quando o erro estava, por
   * exemplo, no concelho. Assim o formulário leva-a até ao campo em falta.
   */
  const handleInvalidSubmit = (errors: Record<string, unknown>) => {
    if (!emEdicao) medirErroPasso((currentPage + 1) as PassoRegisto, Object.keys(errors));
    const firstField = Object.keys(errors)[0];
    const page = firstField !== undefined ? fieldToPage[firstField] : undefined;

    if (page !== undefined && page !== currentPage) {
      setCurrentPage(page);
      scrollToTop();
    }

    toast({
      variant: "destructive",
      title: t.faltaCampoTitulo,
      description:
        page !== undefined
          ? t.faltaCampoEtapa(formSections[page])
          : t.faltaCampoGeral,
    });
  };

  const getInitialValues = (): RegisterCompanionFormValues => {
    if (companionData) {
      return {
        ...companionData,
        phoneNumber: companionData.phoneNumber || "",
        neighborhood: companionData.neighborhood || "",
        state: companionData.state || "",
        country: companionData.country || "",
        meets_at_hotel: companionData.meets_at_hotel || false,
        meets_at_own_place: companionData.meets_at_own_place || false,
      };
    }
    // Registo novo: só os passos 1 e 2. O resto (passo 5) começa vazio e não
    // com valores de exemplo, que ficavam gravados como se fossem dela.
    return {
      name: "",
      phoneNumber: prefill?.phoneNumber ?? "",
      description: "",
      price: prefill?.price ?? 0,
      age: 18,
      gender: "",
      aceitouTermos: false,
      neighborhood: "",
      city: 0,
      state: "",
      country: "",
      meets_at_hotel: false,
      meets_at_own_place: false,
      languages: [],
      silicone: false,
      tattoos: false,
      piercings: false,
      smoker: false,
    };
  };

  const form = useForm<RegisterCompanionFormValues>({
    resolver: zodResolver(emEdicao ? esquemas.edicaoPerfilSchema : esquemas.registoNovoSchema),
    defaultValues: getInitialValues(),
    mode: "onBlur",
    reValidateMode: "onChange",
  });
  const { isLoaded, user } = useUser();

  // GA4: conta acabada de criar (o Clerk cria-a fora do site, por isso só se
  // vê quando ela chega aqui pela primeira vez).
  React.useEffect(() => {
    if (!isLoaded || !user || emEdicao) return;
    medirContaCriada(user.id, user.createdAt, user.externalAccounts[0]?.provider ?? "email");
  }, [isLoaded, user, emEdicao]);

  React.useEffect(() => {
    if (companionData && isLoaded && user?.id) {
      getImagesByAuthId(user.id).then(setImages);
    }
  }, [companionData, isLoaded, user?.id]);

  // Rascunho dos passos 1 e 2: se ela fechar o site antes das fotos, o que
  // escreveu volta quando regressar. Fica só neste navegador. A caixa dos 18
  // anos e dos termos fica de fora: tem de ser marcada outra vez.
  React.useEffect(() => {
    if (emEdicao || !isLoaded || !user?.id) return;
    const chave = chaveRascunho(user.id);

    try {
      const guardado = window.localStorage.getItem(chave);
      if (guardado) {
        const rascunho = JSON.parse(guardado) as Partial<RegisterCompanionFormValues>;
        const valores = { ...form.getValues() };
        for (const campo of CAMPOS_RASCUNHO) {
          if (rascunho[campo] !== undefined) {
            (valores as Record<string, unknown>)[campo] = rascunho[campo];
          }
        }
        // O que veio da calculadora é mais recente do que o rascunho.
        if (prefill?.phoneNumber) valores.phoneNumber = prefill.phoneNumber;
        if (prefill?.price) valores.price = prefill.price;
        form.reset(valores);
      }
    } catch {
      // Sem acesso ao armazenamento (janela privada, bloqueio): segue sem rascunho.
    }

    let espera: ReturnType<typeof setTimeout> | undefined;
    const subscricao = form.watch((valores) => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        try {
          const rascunho = Object.fromEntries(
            CAMPOS_RASCUNHO.map((campo) => [campo, valores[campo]]),
          );
          window.localStorage.setItem(chave, JSON.stringify(rascunho));
        } catch {
          // Idem: o rascunho é uma conveniência, não pode partir o registo.
        }
      }, 500);
    });

    return () => {
      clearTimeout(espera);
      subscricao.unsubscribe();
    };
    // O formulário e o prefill não mudam depois de montados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emEdicao, isLoaded, user?.id]);

  const apagarRascunho = () => {
    if (!user?.id) return;
    try {
      window.localStorage.removeItem(chaveRascunho(user.id));
    } catch {
      // Sem acesso ao armazenamento: não havia rascunho para apagar.
    }
  };

  // Fotos e vídeos têm limites separados por plano. No registo (perfil ainda
  // por aprovar, sem plano) valem os do gratuito: 2 fotos e nenhum vídeo.
  const limiteFotosAtual = emEdicao ? maxPhotos : FOTOS_GRATIS;
  const limiteVideosAtual = emEdicao ? maxVideos : VIDEOS_POR_PLANO.free;
  const gratuito = limiteFotosAtual <= FOTOS_GRATIS;
  const nVideos = images.filter((image) => isVideo(image.publicUrl)).length;
  const nFotos = images.length - nVideos;
  const temFoto = nFotos > 0;
  const podeJuntar = nFotos < limiteFotosAtual || nVideos < limiteVideosAtual;
  const acimaDoLimite = nFotos > limiteFotosAtual || nVideos > limiteVideosAtual;

  const [companionId, setCompanionId] = React.useState<number | null>(
    companionData?.companionId ?? null,
  );
  // Passos 1 e 2 tal como estavam quando o perfil foi criado (primeira foto).
  // Se ela voltar atrás e mudar alguma coisa, isso é gravado ao continuar.
  const passosNaCriacaoRef = React.useRef<string | null>(null);

  const handleFileUpload = async (files: File[]) => {
    if (!files.length) return;

    if (!podeJuntar) {
      toast({
        variant: "destructive",
        title: t.limiteTitulo,
        description: gratuito ? t.limiteRegistoDescricao : t.limiteDescricao(limiteFotosAtual, limiteVideosAtual),
      });
      return;
    }

    // Fotos e vídeos entram cada um até ao seu limite.
    let fotosLivres = Math.max(0, limiteFotosAtual - nFotos);
    let videosLivres = Math.max(0, limiteVideosAtual - nVideos);
    const videosPedidos = files.filter((file) => file.type.startsWith("video/")).length;
    const filesToUpload = files.filter((file) => {
      if (file.type.startsWith("video/")) {
        if (videosLivres <= 0) return false;
        videosLivres--;
        return true;
      }
      if (fotosLivres <= 0) return false;
      fotosLivres--;
      return true;
    });
    if (filesToUpload.length < files.length) {
      // O plano não tem vídeos (gratuito e Clássico): diz onde os há.
      const semVideos = limiteVideosAtual === 0 && videosPedidos > 0;
      toast({
        variant: "destructive",
        title: semVideos ? t.semVideosTitulo : t.algunsNaoEnviadosTitulo,
        description: semVideos
          ? t.semVideosDescricao
          : t.algunsNaoEnviadosDescricao(limiteFotosAtual, limiteVideosAtual),
      });
    }
    if (!filesToUpload.length) return;

    setUploadStatus(t.aEnviar);

    try {
      let currentCompanionId = companionId;

      // Registo novo: o perfil é criado na primeira foto, e é aqui que entra
      // na fila do admin.
      if (!currentCompanionId) {
        setIsRegistering(true);
        const formData = form.getValues();
        try {
          const companion = await registerCompanionAction(formData);
          currentCompanionId = companion.id;
          setCompanionId(companion.id);
          medirPerfilCriado();
          passosNaCriacaoRef.current = passosBase(formData);
          apagarRascunho();
          // A conta passou a ter o registo de base feito (metadados no
          // Clerk): pede uma sessão nova para o proxy já o saber.
          await getToken({ skipCache: true }).catch(() => null);
          // Rede de segurança: no percurso normal isto não faz nada, porque o
          // contacto já foi no passo 1. Só age se aquela chamada tiver falhado.
          syncRegistrationContact();
        } catch (error) {
          toast({
            variant: "destructive",
            title: t.falhaRegisto,
            description:
              error instanceof Error ? error.message : t.algoErrado,
          });
          setUploadStatus("");
          setIsRegistering(false);
          return;
        } finally {
          setIsRegistering(false);
        }
      }

      if (!currentCompanionId) {
        throw new Error("Companion ID not found");
      }

      // NOW upload images with the companionId
      const results = await Promise.all(
        filesToUpload.map((file) => uploadImage(file, currentCompanionId)),
      );

      const errors = results.filter((r) => r.error);
      if (errors.length > 0) {
        setUploadStatus(t.falhaEnvioArquivos(errors.length));
        toast({
          title: t.falhaUpload,
          description: t.falhaEnvioArquivos(errors.length),
          variant: "destructive",
        });
      } else {
        toast({
          title: t.imagensEnviadas,
          description: t.imagensEnviadasDescricao(filesToUpload.length),
          variant: "success",
        });
      }

      if (isLoaded && user?.id) {
        const newImages = await getImagesByAuthId(user.id);
        setImages(newImages);
      }
      setUploadStatus("");
    } catch (error) {
      toast({
        title: t.falhaUpload,
        description: error instanceof Error ? error.message : t.algoErrado,
        variant: "destructive",
      });
      setUploadStatus("");
    }
  };

  const toggleImageSelection = (storagePath: string) => {
    setSelectedImages((prev) => {
      const newSelection = new Set(prev);
      if (newSelection.has(storagePath)) {
        newSelection.delete(storagePath);
      } else {
        newSelection.add(storagePath);
      }
      return newSelection;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedImages.size === 0) return;

    const imagesToDelete = Array.from(selectedImages);
    // Filter using storagePath
    setImages((prev) =>
      prev.filter((img) => !selectedImages.has(img.storagePath)),
    );
    setSelectedImages(new Set());
    setIsDeleting(true);

    try {
      await Promise.all(
        imagesToDelete.map((storagePath) => deleteImage(storagePath)),
      );
      toast({
        title: t.imagensApagadas,
        description: t.imagensApagadasDescricao(imagesToDelete.length),
        variant: "success",
      });
    } catch (error) {
      // On error, restore the images
      if (isLoaded && user?.id) {
        const newImages = await getImagesByAuthId(user.id);
        setImages(newImages);
      }
      toast({
        title: t.falhaApagar,
        description:
          error instanceof Error ? error.message : t.algoErradoApagar,
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteImage = async (storagePath: string) => {
    // Optimistically remove the image
    setImages((prev) => prev.filter((img) => img.storagePath !== storagePath));

    try {
      await deleteImage(storagePath);
      toast({
        title: t.imagemApagada,
        description: t.imagemApagadaDescricao,
        variant: "success",
      });
    } catch (error) {
      if (isLoaded && user?.id) {
        const newImages = await getImagesByAuthId(user.id);
        setImages(newImages);
      }
      toast({
        title: t.falhaApagar,
        description:
          error instanceof Error ? error.message : t.algoErradoApagar,
        variant: "destructive",
      });
    }
  };

  const handleReorder = async (nextImages: ManagedImage[]) => {
    const previousOrder = images;
    // Mostra já a nova ordem e só depois confirma com o servidor, para o
    // arrasto não parecer preso à espera da resposta.
    setImages(nextImages);

    const result = await updateImagesOrder(
      nextImages.map((image) => image.storagePath),
    );

    if (!result.success) {
      setImages(previousOrder);
      toast({
        title: t.ordemFalhou,
        description: result.error ?? t.tenteNovamente,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: t.ordemGuardada,
      description: t.ordemGuardadaDescricao,
      variant: "success",
    });
  };

  const handleSaveFraming = async (framing: {
    focalX: number;
    focalY: number;
    zoom: number;
  }) => {
    if (!imageToFrame) return;

    const target = imageToFrame;
    setIsSavingFraming(true);

    const result = await updateImageFraming(target.storagePath, framing);

    setIsSavingFraming(false);

    if (!result.success) {
      toast({
        title: t.enquadramentoFalhou,
        description: result.error ?? t.tenteNovamente,
        variant: "destructive",
      });
      return;
    }

    setImages((prev) =>
      prev.map((image) =>
        image.storagePath === target.storagePath
          ? { ...image, ...framing }
          : image,
      ),
    );
    setImageToFrame(null);
    toast({
      title: t.enquadramentoGuardado,
      description: t.enquadramentoGuardadoDescricao,
      variant: "success",
    });
  };

  async function onSubmit(data: RegisterCompanionFormValues) {
    if (!emEdicao) {
      // O perfil já foi criado na primeira foto: falta só seguir para a
      // verificação (passo 4).
      if (!temFoto) {
        toast({
          variant: "destructive",
          title: t.fotosObrigatorias,
          description: t.fotosObrigatoriasDescricao,
        });
        return;
      }

      // Voltou atrás depois da primeira foto e mudou o nome, o distrito...:
      // o perfil foi criado com os valores de então, por isso grava-se agora.
      if (passosNaCriacaoRef.current && passosNaCriacaoRef.current !== passosBase(data)) {
        try {
          await updateCompanionFromForm(data);
          passosNaCriacaoRef.current = passosBase(data);
        } catch (error) {
          toast({
            variant: "destructive",
            title: t.falhaGuardar,
            description: error instanceof Error ? error.message : t.algoErrado,
          });
          return;
        }
      }

      router.push(localizeHref("/companions/verification?registo=1", locale));
      return;
    }
    try {
      const { pendingReview, reenviado } = await updateCompanionFromForm(data);
      await user?.reload();
      toast({
        variant: "success",
        title: reenviado
          ? t.perfilReenviado
          : pendingReview
            ? t.alteracoesEnviadas
            : t.perfilAtualizado,
        description: reenviado
          ? t.perfilReenviadoDescricao
          : pendingReview
            ? t.alteracoesEnviadasDescricao
            : t.perfilAtualizadoDescricao,
      });
      router.refresh();
      router.push(localizeHref("/", locale));
    } catch (error) {
      toast({
        variant: "destructive",
        title: t.falhaAtualizacao,
        description: error instanceof Error ? error.message : t.algoErrado,
      });
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 lg:p-8">
      {!emEdicao && <PassosRegisto atual={(currentPage + 1) as 1 | 2 | 3} />}
      {emEdicao && (
        <div className="mx-auto max-w-3xl mb-4">
          <p className="text-sm text-muted-foreground mb-2">
            {t.saltarEtapa}
          </p>
          <nav className="flex flex-wrap gap-2">
            {formSections.map((section, index) => (
              <Button
                key={section}
                type="button"
                variant={currentPage === index ? "default" : "outline"}
                size="sm"
                onClick={() => handleJumpToPage(index)}
                aria-current={currentPage === index ? "step" : undefined}
              >
                <span className="mr-1.5 text-xs opacity-70">{index + 1}</span>
                {section}
              </Button>
            ))}
          </nav>
        </div>
      )}
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit, handleInvalidSubmit)}
          className="mx-auto max-w-3xl"
        >
          <Card id="form-fields">
            <CardHeader>
              <CardTitle>
                {emEdicao ? t.editarPerfil : formSections[currentPage]}
              </CardTitle>
              <CardDescription>
                {emEdicao
                  ? t.editarDescricao
                  : currentPage === PAGINA_FOTOS
                    ? t.fotosDescricao
                    : t.essencialDescricao}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Informações (passo 1) */}
              {currentPage === 0 && (
                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row gap-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormLabel>{t.nome}</FormLabel>
                          <FormControl>
                            <Input placeholder="Ana Carolina" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phoneNumber"
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormLabel>{t.telefone}</FormLabel>
                          <FormControl>
                            <PhoneInput
                              defaultCountry={"PT"}
                              placeholder={t.telefonePlaceholder}
                              value={field.value}
                              onChange={(value) => field.onChange(value)}
                              onBlur={() => {
                                field.onBlur();
                                // O número vai para o RD logo que é válido,
                                // sem esperar pelo resto do passo.
                                if (!emEdicao) syncRegistrationContact();
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.descricao}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t.descricaoPlaceholder}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid gap-6 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t.preco}</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <IMaskInput
                                mask="num"
                                blocks={{
                                  num: {
                                    mask: Number,
                                    scale: 2,
                                    min: 0,
                                    max: 10000,
                                    radix: ",",
                                    thousandsSeparator: ".",
                                  },
                                }}
                                placeholder={t.precoPlaceholder}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-7 py-2 text-sm ring-offset-background"
                                value={String(field.value)}
                                onAccept={(value) =>
                                  field.onChange(
                                    Number(value.replace(/[^0-9]/g, "")),
                                  )
                                }
                              />
                              <span className="absolute left-3 top-1/2 -translate-y-1/2">
                                €
                              </span>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="age"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t.idade}</FormLabel>
                          <Select
                            onValueChange={(value) =>
                              field.onChange(Number.parseInt(value, 10))
                            }
                            value={field.value?.toString()}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={t.idadePlaceholder} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Array.from({ length: 22 }, (_, i) => i + 18).map(
                                (age) => (
                                  <SelectItem key={age} value={age.toString()}>
                                    {age}
                                  </SelectItem>
                                ),
                              )}
                              <SelectItem value="40">40+</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.genero}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value ?? ""}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t.generoPlaceholder} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {GENEROS.map((g) => (
                              <SelectItem key={g.value} value={g.value}>
                                {g[locale]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* As duas regras pedidas pela OneSugar (09/12), logo antes
                      da declaração de maioridade e dos Termos: quem regista
                      lê-as antes de aceitar. */}
                  {!emEdicao && (
                    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
                      <p className="font-semibold">{t.regrasTitulo}</p>
                      <ul className="mt-2 list-disc space-y-1.5 pl-5">
                        {t.regras.map((regra) => (
                          <li key={regra}>{regra}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {!emEdicao && (
                    <FormField
                      control={form.control}
                      name="aceitouTermos"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start gap-3 space-y-0 rounded-lg border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value === true}
                              onCheckedChange={(marcado) => field.onChange(marcado === true)}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-snug">
                            <FormLabel className="font-normal">
                              {t.declaro}{" "}
                              <LocaleLink
                                locale={locale}
                                href="/termos-e-condicoes"
                                target="_blank"
                                className="underline underline-offset-2"
                              >
                                {t.termos}
                              </LocaleLink>{" "}
                              {t.eA}{" "}
                              <LocaleLink
                                locale={locale}
                                href="/politica-de-privacidade"
                                target="_blank"
                                className="underline underline-offset-2"
                              >
                                {t.privacidade}
                              </LocaleLink>
                              .
                            </FormLabel>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              )}

              {/* Localização (passo 2) */}
              {currentPage === 1 && (
                <div className="space-y-4">
                  {emEdicao && <h3 className="text-lg font-semibold">{t.localizacao}</h3>}
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.distrito}</FormLabel>
                        <Select
                          onValueChange={(selected) => {
                            field.onChange(Number(selected));

                            const selectedCity = cities.find(
                              (c) => c.id === Number(selected),
                            );

                            if (selectedCity) {
                              form.setValue("state", selectedCity.state, {
                                shouldValidate: false,
                                shouldDirty: true,
                                shouldTouch: false,
                              });
                              form.setValue("country", selectedCity.country, {
                                shouldValidate: false,
                                shouldDirty: true,
                                shouldTouch: false,
                              });
                            }
                          }}
                          value={field.value ? String(field.value) : undefined}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t.distritoPlaceholder} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {cities.map((city) => (
                              <SelectItem key={city.id} value={String(city.id)}>
                                {city.city}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="neighborhood"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.concelho}</FormLabel>
                        <FormControl>
                          <Input placeholder={t.concelhoPlaceholder} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="meets_at_hotel"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">
                              {t.hotel}
                            </FormLabel>
                            <FormDescription>
                              {t.hotelPergunta}
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="meets_at_own_place"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">
                              {t.localProprio}
                            </FormLabel>
                            <FormDescription>
                              {t.localProprioPergunta}
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}

              {/* Fotos (passo 3) */}
              {currentPage === PAGINA_FOTOS && (
                <div className="space-y-4">
                  {isRegistering && (
                    <div className="flex items-center justify-center p-4 bg-muted/30 rounded-lg">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <p className="text-sm text-muted-foreground">
                        {t.aCriarPerfil}
                      </p>
                    </div>
                  )}
                  <AvisoQualidadeFotos />
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-neutral-500">
                      {gratuito ? t.regraRegisto : t.adicioneFotos}
                    </p>
                    <span className={`shrink-0 text-right text-sm font-medium ${podeJuntar ? "text-neutral-500" : "text-destructive"}`}>
                      {nFotos}/{limiteFotosAtual} {t.fotosCurto}
                      {limiteVideosAtual > 0 && ` · ${nVideos}/${limiteVideosAtual} ${t.videosCurto}`}
                    </span>
                  </div>

                  {images.length > 0 && (
                    <>
                      <div className="flex justify-between items-center mb-4">
                        <p className="text-sm">
                          {selectedImages.size === 0
                            ? null
                            : selectedImages.size}{" "}
                          {selectedImages.size === 0
                            ? null
                            : selectedImages.size === 1
                              ? t.imagemSelecionada
                              : t.imagensSelecionadas}
                        </p>
                        {selectedImages.size > 0 && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={isDeleting}
                              >
                                {isDeleting ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t.aApagar}
                                  </>
                                ) : (
                                  <>{t.apagarSelecionadas}</>
                                )}
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t.temCerteza}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t.irreversivelVarias(selectedImages.size)}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t.cancelar}</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={handleDeleteSelected}
                                >
                                  {t.apagar}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                      {/* Acima do limite (o plano acabou ou desceu): as que
                          passam do limite ficam guardadas mas não aparecem. */}
                      {emEdicao && acimaDoLimite && (
                        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
                          {t.fotosEscondidas}{" "}
                          <LocaleLink locale={locale} href="/checkout" className="font-medium underline underline-offset-2">
                            {t.verPlanos}
                          </LocaleLink>
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {t.arrastaFotos}
                        {emEdicao && t.guardadoAutomatico}
                      </p>
                      <PhotoSortableGrid
                        images={images}
                        selected={selectedImages}
                        onToggleSelect={toggleImageSelection}
                        onReorder={handleReorder}
                        onRequestDelete={setImageToDelete}
                        onEditFraming={setImageToFrame}
                      />

                      <AlertDialog
                        open={imageToDelete !== null}
                        onOpenChange={(open) => {
                          if (!open) setImageToDelete(null);
                        }}
                      >
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              {t.temCerteza}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              {t.irreversivelUma}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{t.cancelar}</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => {
                                if (imageToDelete) {
                                  handleDeleteImage(imageToDelete);
                                  setImageToDelete(null);
                                }
                              }}
                            >
                              {t.apagar}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>

                      <ImageFramingDialog
                        open={imageToFrame !== null}
                        onOpenChange={(open) => {
                          if (!open) setImageToFrame(null);
                        }}
                        imageUrl={imageToFrame?.publicUrl ?? null}
                        initialFraming={
                          imageToFrame
                            ? mediaFraming(imageToFrame)
                            : { focalX: 50, focalY: 50, zoom: 100 }
                        }
                        isSaving={isSavingFraming}
                        onSave={handleSaveFraming}
                      />
                    </>
                  )}

                  {podeJuntar ? (
                    <FileUpload onChange={handleFileUpload} />
                  ) : gratuito ? (
                    // Gratuito: um plano dá mais fotos (e vídeos no Plus e no VIP). Os planos só se compram
                    // com o perfil aprovado (no registo ainda não está).
                    <p className="text-sm text-center text-muted-foreground border border-dashed border-border rounded-lg py-6 px-4">
                      {t.limiteGratisAtingido}{" "}
                      {emEdicao && planosDisponiveis ? (
                        <LocaleLink
                          locale={locale}
                          href="/checkout"
                          className="underline underline-offset-2"
                        >
                          {t.verPlanos}
                        </LocaleLink>
                      ) : (
                        t.planosDepoisAprovacao
                      )}
                    </p>
                  ) : (
                    <p className="text-sm text-center text-muted-foreground border border-dashed border-border rounded-lg py-6 px-4">
                      {t.limiteAtingido(limiteFotosAtual, limiteVideosAtual)}
                      {limiteFotosAtual < FOTOS_MAXIMO && (
                        <>
                          {" "}
                          {t.planoMaior}{" "}
                          <LocaleLink locale={locale} href="/checkout" className="underline underline-offset-2">
                            {t.verPlanos}
                          </LocaleLink>
                        </>
                      )}
                    </p>
                  )}
                  {uploadStatus && (
                    <p className="text-sm text-red-500">{uploadStatus}</p>
                  )}
                </div>
              )}

              {/* Sobre si e características (só na edição; no registo é o passo 5) */}
              {emEdicao && currentPage === 3 && <CompletarPerfilFields />}
            </CardContent>
            <CardFooter className="flex flex-wrap justify-between gap-2">
              {currentPage > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePreviousPage}
                  disabled={isRegistering}
                >
                  {t.anterior}
                </Button>
              )}
              <div className="flex gap-2 ml-auto">
                {currentPage < formSections.length - 1 && (
                  <Button
                    type="button"
                    variant={emEdicao ? "outline" : "default"}
                    onClick={handleNextPage}
                    disabled={isRegistering || form.formState.isSubmitting}
                  >
                    {t.proximo}
                  </Button>
                )}
                {/* Na edição dá para guardar de qualquer etapa; no registo o
                    botão só aparece nas fotos, onde o perfil já existe. */}
                {(emEdicao || currentPage === formSections.length - 1) && (
                  <Button
                    type="submit"
                    disabled={
                      form.formState.isSubmitting ||
                      isRegistering ||
                      (!emEdicao && !temFoto)
                    }
                  >
                    {form.formState.isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {emEdicao ? t.aAtualizar : t.aContinuar}
                      </>
                    ) : emEdicao ? (
                      t.guardarAlteracoes
                    ) : (
                      t.continuarVerificacao
                    )}
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  );
}
