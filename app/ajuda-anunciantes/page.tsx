import type { Metadata } from 'next';
import Script from 'next/script';
import Link from 'next/link';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ChevronRight,
  Camera,
  FileVideo,
  ShieldCheck,
  ThumbsUp,
  Lightbulb,
  HelpCircle,
  Headphones,
  RefreshCw,
} from 'lucide-react';
import { IconBrandWhatsapp } from '@tabler/icons-react';
import { TocMobile, TocDesktop } from './toc';
import { SectionTitle, Steps, FieldList, CheckList, Callout, Divider } from './ui';
import { AjudaAnunciantesEn } from './ajuda-en';
import { SeccoesPainel } from './seccoes-painel';
import { FOTOS_POR_PLANO, VIDEOS_POR_PLANO, limiteEmTexto } from '@/lib/limites-fotos';
import { getLocale } from '@/lib/locale.server';
import { OG_LOCALE, absoluteUrl, pageAlternates } from '@/lib/i18n';

const metadataPt: Metadata = {
  title: 'Ajuda para Anunciantes',
  description: 'Guia completo para criar e publicar o teu perfil na Onesugar: registo, fotos, vídeo de verificação, aprovação e perguntas frequentes.',
  alternates: pageAlternates('/ajuda-anunciantes', 'pt'),
  openGraph: {
    title: 'Ajuda para Anunciantes | OneSugar',
    description: 'Guia completo para criar e publicar o teu perfil na Onesugar.',
    url: 'https://www.onesugar.pt/ajuda-anunciantes',
    type: 'article',
  },
};

const metadataEn: Metadata = {
  title: 'Help for Advertisers',
  description: 'Complete guide to creating and publishing your profile on OneSugar: sign up, photos, verification video, approval and frequently asked questions.',
  alternates: pageAlternates('/ajuda-anunciantes', 'en'),
  openGraph: {
    title: 'Help for Advertisers | OneSugar',
    description: 'Complete guide to creating and publishing your profile on OneSugar.',
    url: absoluteUrl('/ajuda-anunciantes', 'en'),
    locale: OG_LOCALE.en,
    type: 'article',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return (await getLocale()) === 'en' ? metadataEn : metadataPt;
}

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://www.onesugar.pt' },
    { '@type': 'ListItem', position: 2, name: 'Ajuda para Anunciantes', item: 'https://www.onesugar.pt/ajuda-anunciantes' },
  ],
};

const howToSchema = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'Como publicar o teu perfil na Onesugar',
  description: 'Guia passo a passo para criar, verificar e publicar o teu perfil de anunciante na plataforma Onesugar.',
  step: [
    { '@type': 'HowToStep', name: 'Como fazer o registo', url: 'https://www.onesugar.pt/ajuda-anunciantes#registo', text: 'Acede a onesugar.pt/anunciar, cria uma conta com e-mail e palavra-passe, confirma o e-mail e preenche o formulário.' },
    { '@type': 'HowToStep', name: 'Como criar o anúncio', url: 'https://www.onesugar.pt/ajuda-anunciantes#criar-anuncio', text: 'Preenche as Informações, a Localização e as Fotos. A verificação e o "Sobre si" são opcionais.' },
    { '@type': 'HowToStep', name: 'Como enviar as fotografias', url: 'https://www.onesugar.pt/ajuda-anunciantes#fotografias', text: 'Envia até 2 fotos no plano gratuito (até 5 no Clássico; no Plus, 10 fotos e 1 vídeo; no VIP, 15 fotos e 3 vídeos). Formatos aceites: JPG, PNG, WebP, MP4.' },
    { '@type': 'HowToStep', name: 'Como gravar o vídeo de verificação 360°', url: 'https://www.onesugar.pt/ajuda-anunciantes#video-verificacao', text: 'Grava um vídeo de 10 a 15 segundos, com roupa, biquíni ou roupa interior, segurando um papel com "OneSugar" e a data de hoje, mostrando o rosto e o corpo com boa iluminação. Máx. 50 MB.' },
    { '@type': 'HowToStep', name: 'Como funciona a verificação', url: 'https://www.onesugar.pt/ajuda-anunciantes#verificacao', text: 'Opcional: envia o vídeo de verificação e um documento de identificação para teres o selo de perfil verificado. A equipa verifica correspondência facial, maioridade e autenticidade.' },
    { '@type': 'HowToStep', name: 'Como funciona a aprovação', url: 'https://www.onesugar.pt/ajuda-anunciantes#aprovacao', text: 'Após a revisão, o perfil é aprovado (fica visível) ou rejeitado (recebes e-mail com motivos e podes corrigir e reativar).' },
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'Quanto tempo demora até o meu perfil aparecer?', acceptedAnswer: { '@type': 'Answer', text: 'De alguns minutos a algumas horas, dependendo do volume de pedidos. Em horário de suporte (08h00–18h00) o tempo é tipicamente mais curto.' } },
    { '@type': 'Question', name: 'O meu vídeo de verificação foi rejeitado. O que faço?', acceptedAnswer: { '@type': 'Answer', text: 'Regrava o vídeo seguindo as instruções enviadas por e-mail ou WhatsApp. Certifica-te de que a data está legível, que seguras o papel com "OneSugar" e que o rosto e o corpo estão claramente visíveis.' } },
    { '@type': 'Question', name: 'Posso editar o meu anúncio depois de publicado?', acceptedAnswer: { '@type': 'Answer', text: 'Sim. Podes editar toda e qualquer informação — texto, fotos, vídeos e preço — a qualquer momento. As alterações ficam à espera da aprovação da equipa e, entretanto, o anúncio continua no ar com a versão anterior.' } },
    { '@type': 'Question', name: 'Se pausar o anúncio, o plano também para?', acceptedAnswer: { '@type': 'Answer', text: 'Não. Com o anúncio pausado, os dias do plano continuam a contar e a renovação automática mantém-se. Se não quiseres renovar, cancela o plano no painel.' } },
    { '@type': 'Question', name: 'Como cancelo o meu plano?', acceptedAnswer: { '@type': 'Answer', text: 'No painel, em "Gerir plano". O cancelamento vale no fim do período já pago, e até lá o plano continua ativo.' } },
    { '@type': 'Question', name: 'Quantas fotos posso ter no perfil?', acceptedAnswer: { '@type': 'Answer', text: 'No plano gratuito podes ter até 2 fotos. Nos planos pagos: até 5 fotos no Clássico, até 10 fotos e 1 vídeo no Plus, e até 15 fotos e 3 vídeos no VIP.' } },
    { '@type': 'Question', name: 'O meu documento não está a ser aceite. O que faço?', acceptedAnswer: { '@type': 'Answer', text: 'Documentos aceites: Passaporte, Cartão de Cidadão / RG, Carta de Condução / CNH. O ficheiro deve estar em formato JPG, PNG ou PDF e ter no máximo 5 MB. Deve estar legível, sem reflexos ou partes cortadas.' } },
    { '@type': 'Question', name: 'O registo é gratuito?', acceptedAnswer: { '@type': 'Answer', text: 'Sim, criar um perfil na Onesugar é completamente gratuito. Para teres mais visibilidade e fechar mais clientes, existem planos pagos.' } },
    { '@type': 'Question', name: 'A Onesugar partilha os meus dados com terceiros?', acceptedAnswer: { '@type': 'Answer', text: 'Não. Os dados enviados (vídeo e documento) são utilizados exclusivamente para verificação de identidade e não são partilhados com terceiros. Consulta a nossa Política de Privacidade para mais detalhes.' } },
    { '@type': 'Question', name: 'Posso ter mais do que um perfil com o mesmo e-mail?', acceptedAnswer: { '@type': 'Answer', text: 'Não. Cada conta está vinculada a um e-mail — 1 e-mail = 1 conta. Criar múltiplas contas pode resultar em suspensão permanente.' } },
  ],
};


export default async function AjudaAnunciantesPage() {
  if ((await getLocale()) === 'en') return <AjudaAnunciantesEn />;
  return (
    <>
      <Script id="schema-breadcrumb" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <Script id="schema-howto" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} />
      <Script id="schema-faq" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <TocMobile />

      <div className="container mx-auto px-4 py-10 max-w-6xl">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-muted-foreground mb-8">
          <Link href="/" className="hover:text-foreground transition-colors">Início</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground">Ajuda para Anunciantes</span>
        </nav>

        <div className="md:grid md:grid-cols-[200px_1fr] md:gap-12">

          <TocDesktop />

          {/* Content */}
          <main className="min-w-0">

            {/* Hero */}
            <div className="mb-12">
              <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">Guia para Anunciantes</h1>
              <p className="text-muted-foreground text-base max-w-lg">
                Tudo o que precisas de saber para criar, verificar e publicar o teu perfil na Onesugar.
              </p>
            </div>

            {/* 1. REGISTO */}
            <section>
              <SectionTitle id="registo" eyebrow="01" title="Como fazer o registo" icon={<ShieldCheck className="h-4 w-4" />} />
              <Steps steps={[
                { title: 'Acede à página de registo', desc: <span>Vai a <Link href="/anunciar" className="text-foreground font-medium underline">onesugar.pt/anunciar</Link></span> },
                { title: 'Cria uma conta', desc: 'Se ainda não tens conta, clica em "Criar conta". O registo é feito com e-mail e palavra-passe.' },
                { title: 'Confirma o e-mail', desc: 'Se for pedido, confirma o endereço de e-mail através do link enviado para a tua caixa de entrada.' },
                { title: 'Preenche o formulário de perfil', desc: <span>Depois de autenticada, és redirecionada para o formulário: <strong className="text-foreground font-medium">Informações, Localização e Fotos</strong>. O perfil é criado quando adicionas a primeira foto e segue para a aprovação da equipa.</span> },
                { title: 'Verificação de identidade (opcional)', desc: 'A seguir às fotos, podes enviar o vídeo e o documento para teres o selo de perfil verificado, ou escolher "Verificar mais tarde" e fazê-lo depois a partir do painel. Não é necessária verificação de telemóvel no registo.' },
                { title: 'Sobre si (opcional)', desc: 'Línguas, características, descrição curta e redes sociais. Podes preencher logo ou mais tarde, na edição do perfil.' },
              ]} />
            </section>

            <Divider />

            {/* 2. CRIAR ANÚNCIO */}
            <section>
              <SectionTitle id="criar-anuncio" eyebrow="02" title="Como criar o anúncio" />
              <p className="text-sm text-muted-foreground mb-6">Os três primeiros passos criam o perfil; a verificação e o &quot;Sobre si&quot; são opcionais. Podes editar o anúncio a qualquer momento depois de submetido.</p>

              <p className="text-sm font-semibold text-foreground mb-3">Passo 1 — Informações</p>
              <FieldList fields={[
                { name: 'Nome artístico', rule: '2 a 100 caracteres', req: true },
                { name: 'Número de telefone', rule: 'mín. 8 caracteres', req: true },
                { name: 'Descrição', rule: 'mín. 30 e máx. 500 caracteres', req: true },
                { name: 'Preço por hora', rule: 'valor numérico em €', req: true },
                { name: 'Idade', rule: '18 anos ou mais', req: true },
                { name: 'Género', rule: 'Feminino / Masculino / Trans', req: true },
                { name: 'Maioridade e termos', rule: 'declaração e aceitação', req: true },
              ]} />

              <p className="text-sm font-semibold text-foreground mt-6 mb-3">Passo 2 — Localização</p>
              <FieldList fields={[
                { name: 'Distrito', rule: 'selecção da lista', req: true },
                { name: 'Concelho', rule: 'texto livre', req: true },
                { name: 'Atende em hotel', rule: 'Sim / Não', req: false },
                { name: 'Atende em local próprio', rule: 'Sim / Não', req: false },
              ]} />

              <p className="text-sm text-muted-foreground mt-6">
                <strong className="text-foreground font-medium">Passo 3 — Fotos</strong>{' '}
                ver secção <a href="#fotografias" className="text-primary hover:underline">Fotografias</a>.
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                <strong className="text-foreground font-medium">Passo 4 — Verificação (opcional)</strong>{' '}
                ver secção <a href="#verificacao" className="text-primary hover:underline">Verificação</a>.
              </p>

              <p className="text-sm font-semibold text-foreground mt-6 mb-3">Passo 5 — Sobre si (opcional)</p>
              <FieldList fields={[
                { name: 'Descrição curta', rule: 'máx. 150 caracteres', req: false },
                { name: 'Línguas faladas', rule: 'até 10', req: false },
                { name: 'Instagram', rule: '—', req: false },
                { name: 'Identidade de género', rule: 'texto livre', req: false },
                { name: 'Peso (kg) e altura (m)', rule: '30 a 300 kg · 1,30 m a 2,50 m', req: false },
                { name: 'Etnia, cor dos olhos, cor e tamanho do cabelo', rule: 'selecção da lista', req: false },
                { name: 'Tamanho do pé (EU)', rule: '15 a 60', req: false },
                { name: 'Silicone / Tatuagens / Piercings / Fumadora', rule: 'Sim / Não', req: false },
              ]} />
            </section>

            <Divider />

            {/* 3. FOTOGRAFIAS */}
            <section>
              <SectionTitle id="fotografias" eyebrow="03" title="Como enviar as fotografias" icon={<Camera className="h-4 w-4" />} />
              <p className="text-sm text-muted-foreground mb-6">As fotos são enviadas no Passo 3 do formulário, ou na área de edição do perfil a qualquer momento. É precisa pelo menos 1 foto. No perfil, as fotos aparecem pela ordem que escolheres. Nas listagens não há capa fixa: o teu cartão mostra uma foto diferente a cada visita.</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {[
                  { n: 'Gratuito', t: limiteEmTexto(FOTOS_POR_PLANO.free, VIDEOS_POR_PLANO.free, 'pt') },
                  { n: 'Clássico', t: limiteEmTexto(FOTOS_POR_PLANO.classic, VIDEOS_POR_PLANO.classic, 'pt') },
                  { n: 'Plus', t: limiteEmTexto(FOTOS_POR_PLANO.plus, VIDEOS_POR_PLANO.plus, 'pt') },
                  { n: 'VIP', t: limiteEmTexto(FOTOS_POR_PLANO.vip, VIDEOS_POR_PLANO.vip, 'pt') },
                ].map((c, i) => (
                  <div
                    key={c.t}
                    className={`rounded-xl border px-4 py-4 text-center ${i === 0 ? 'border-border bg-card' : 'border-emerald-500/30 bg-emerald-500/5'}`}
                  >
                    <p className="text-2xl font-bold text-foreground">{c.n}</p>
                    <p className="text-xs text-muted-foreground mt-1">{c.t}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-border bg-card px-4 py-4 mb-5 text-sm space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Formatos e limites</p>
                <div className="flex justify-between items-center py-1.5 border-b border-border">
                  <span className="text-muted-foreground">Formatos aceites</span>
                  <span className="text-foreground font-medium">JPG, PNG, WebP, MP4</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-border">
                  <span className="text-muted-foreground">Compressão automática</span>
                  <span className="text-foreground font-medium">até 2 MB · máx. 1920 px</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-muted-foreground">Vídeos curtos</span>
                  <span className="text-foreground font-medium">MP4 · máx. 50 MB</span>
                </div>
              </div>

              <p className="text-sm font-semibold text-foreground mb-3">Motivos de rejeição de fotografias</p>
              <CheckList ok={false} items={[
                'Marca de água visível',
                'Contacto visível (número, e-mail, redes sociais)',
                'Qualidade baixa ou imagem desfocada',
                'Menor de idade',
                'A pessoa na foto não condiz com o perfil',
              ]} />
            </section>

            <Divider />

            {/* 4. VÍDEO */}
            <section>
              <SectionTitle id="video-verificacao" eyebrow="04" title="Vídeo de verificação 360°" icon={<FileVideo className="h-4 w-4" />} />
              <p className="text-sm text-muted-foreground mb-6">
                Opcional, pedido no passo 4 do registo, a seguir às fotos. Se escolheres &quot;Verificar mais tarde&quot;,
                fazes a verificação quando quiseres a partir do <strong className="text-foreground font-medium">painel</strong>.
              </p>

              <p className="text-sm font-semibold text-foreground mb-4">O que gravar</p>
              <Steps steps={[
                { title: 'Prepara um papel', desc: <span>Escreve à mão <strong className="text-foreground font-medium">"OneSugar"</strong> e a <strong className="text-foreground font-medium">data de hoje</strong> de forma legível.</span> },
                { title: 'Grava o vídeo', desc: 'Com roupa, biquíni ou roupa interior, segura o papel e grava mostrando claramente o rosto e o corpo completo, com boa iluminação. O vídeo deve ter entre 10 e 15 segundos.' },
                { title: 'Envia na plataforma', desc: 'Faz o upload. Tamanho máximo: 50 MB. Qualquer formato de vídeo é aceite (MP4, MOV, etc.).' },
              ]} />

              <div className="mt-5 space-y-3">
                <Callout>
                  <strong>Vídeo maior que 50 MB?</strong> Comprima-o antes de enviar:{' '}
                  iPhone: <strong>Video Compress</strong> · Android: <strong>Video Compressor</strong> · Online: <strong>clideo.com</strong>
                </Callout>

                <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
                  <strong className="text-foreground">Para que serve:</strong> o vídeo é comparado com as fotos do perfil para confirmar que és a mesma pessoa e que és maior de idade. Serve também para prevenir perfis falsos e fraude na plataforma.
                </div>
              </div>
            </section>

            <Divider />

            {/* 5. VERIFICAÇÃO */}
            <section>
              <SectionTitle id="verificacao" eyebrow="05" title="Como funciona a verificação de perfil" icon={<ShieldCheck className="h-4 w-4" />} />
              <p className="text-sm text-muted-foreground mb-5">
                A verificação é <strong className="text-foreground font-medium">opcional</strong> e dá ao perfil o selo de verificado, que transmite mais confiança a quem o visita. O perfil pode ser publicado sem ela, mas a confirmação de maioridade e a revisão de cada perfil pela equipa são sempre obrigatórias. Para o selo são precisos os dois:
              </p>

              <Steps steps={[
                { title: 'Vídeo de verificação 360°', desc: 'Descrito na secção anterior.' },
                {
                  title: 'Documento de identificação',
                  desc: (
                    <span>
                      Passaporte, Cartão de Cidadão / RG ou Carta de Condução / CNH.
                      Formatos: JPG, PNG ou PDF · Tamanho máximo: <strong className="text-foreground font-medium">5 MB</strong>.
                    </span>
                  ),
                },
              ]} />

              <p className="text-sm text-muted-foreground mt-4 mb-5">
                Depois de enviares os dois, a equipa analisa-os à mão. Se estiver tudo certo, o perfil fica com o selo; se não, recebes o motivo e podes enviar outra vez.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-foreground mb-3">O que a equipa verifica</p>
                  <CheckList ok={true} items={[
                    'Correspondência facial (selfie com documento)',
                    'Data visível e legível no papel',
                    'Legibilidade do documento de identificação',
                    'Maioridade (tens de ter 18 anos ou mais)',
                    'Idade indicada no anúncio compatível com a idade real e com o documento',
                    'Que és uma pessoa real',
                  ]} />
                </div>
                <div className="rounded-xl border border-border bg-card px-4 py-4 flex items-center gap-3 h-fit">
                  <Clock className="h-8 w-8 text-primary flex-shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Tempo médio de resposta</p>
                    <p className="text-lg font-bold text-foreground">Poucos minutos</p>
                    <p className="text-xs text-muted-foreground">em horário de suporte</p>
                  </div>
                </div>
              </div>
            </section>

            <Divider />

            {/* 6. APROVAÇÃO */}
            <section>
              <SectionTitle id="aprovacao" eyebrow="06" title="Como funciona a aprovação do perfil" icon={<ThumbsUp className="h-4 w-4" />} />

              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <p className="text-sm font-semibold text-foreground">Perfil aprovado</p>
                  </div>
                  <p className="text-sm text-muted-foreground">O teu perfil fica visível na plataforma e aparece nas listagens. Receberás uma notificação por e-mail.</p>
                </div>
                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <XCircle className="h-4 w-4 text-red-400" />
                    <p className="text-sm font-semibold text-foreground">Perfil rejeitado</p>
                  </div>
                  <p className="text-sm text-muted-foreground">Receberás um e-mail com os motivos. Podes corrigir os pontos indicados e reativar o perfil — ele não é eliminado.</p>
                </div>
              </div>

              <p className="text-sm font-semibold text-foreground mb-3">Motivos comuns de rejeição</p>
              <CheckList ok={false} items={[
                'Informação incompleta — nome, localização, idiomas ou descrição em falta',
                'Fotos de má qualidade, pouco nítidas ou sem identificação clara',
                'Fotos com marcas de água, texto sobreposto ou contactos visíveis',
                'Informação pessoal incorreta ou impossível de confirmar',
                'Idade indicada no anúncio não compatível com a idade real ou com a verificação',
                'Conteúdo explícito ou que não respeita as regras da comunidade',
                'Apresentação do perfil pouco cuidada ou sem informação suficiente',
              ]} />
            </section>

            <Divider />

            {/* 7. EDIÇÕES AO PERFIL */}
            <section>
              <SectionTitle id="edicoes-perfil" eyebrow="07" title="Edições ao perfil" icon={<RefreshCw className="h-4 w-4" />} />
              <p className="text-sm text-muted-foreground mb-6">
                Podes editar o perfil a qualquer momento. Num perfil já aprovado, as alterações ficam à espera da aprovação da equipa antes de serem publicadas.
              </p>
              <Callout>
                <strong className="font-medium">O anúncio continua no ar durante a revisão.</strong> Enquanto a equipa vê as alterações, os clientes continuam a ver a versão anterior. Assim que forem aprovadas, a versão nova fica visível automaticamente. As fotos novas só aparecem depois de aprovadas.
              </Callout>
              <p className="text-sm text-muted-foreground mb-4">Isto aplica-se a qualquer alteração em:</p>
              <CheckList ok={true} items={[
                'Fotografias (adicionar, remover ou substituir)',
                'Nome, idade ou localização',
                'Descrição do perfil',
                'Contactos ou redes sociais',
              ]} />
              <p className="text-sm text-muted-foreground mt-5">
                Esta medida garante a <strong className="text-foreground font-medium">autenticidade dos perfis</strong> e protege a comunidade Onesugar de alterações indevidas ou perfis falsos.
              </p>
            </section>

            <Divider />

            {/* 8 a 12. PAINEL, PLANOS, SUGAR DO DIA, VIAGENS, INDICAÇÕES */}
            <SeccoesPainel locale="pt" inicio={8} />

            <Divider />

            {/* 13. DICAS */}
            <section>
              <SectionTitle id="dicas" eyebrow="13" title="Dicas para um anúncio de maior qualidade" icon={<Lightbulb className="h-4 w-4" />} />
              <div className="space-y-3">
                {[
                  { title: 'Perfil completo = mais clientes', desc: 'Preenche o "Sobre si": os clientes filtram por altura, peso, cor do cabelo e outras características, e só aparecem os perfis que as têm preenchidas.' },
                  { title: 'Fotos que convertem', desc: 'Fundo limpo e neutro, boa iluminação (de preferência luz natural), expressão natural, variedade de poses.' },
                  { title: 'Descrição curta eficaz', desc: 'Usa os 150 caracteres para comunicar o que te diferencia — é o primeiro texto que os clientes leem na listagem.' },
                  { title: 'Descrição completa honesta', desc: 'Texto claro e profissional sobre ti, o que gostas e o que ofereces (mín. 30, máx. 500 caracteres).' },
                  { title: 'Preço', desc: 'O intervalo típico na plataforma é entre 150€ e 1 500€ por hora — ajusta consoante o teu posicionamento.' },
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 rounded-xl border border-border bg-card px-4 py-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0 mt-2" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <Divider />

            {/* 9. FAQ */}
            <section>
              <SectionTitle id="faq" eyebrow="14" title="Perguntas frequentes" icon={<HelpCircle className="h-4 w-4" />} />
              <div className="rounded-xl border border-border overflow-hidden divide-y divide-border">
                {[
                  { q: 'Quanto tempo demora até o meu perfil aparecer?', a: 'De alguns minutos a algumas horas, dependendo do volume de pedidos. Em horário de suporte (08h00–18h00) o tempo é tipicamente mais curto.' },
                  { q: 'O meu vídeo de verificação foi rejeitado. O que faço?', a: 'Regrava o vídeo seguindo as instruções enviadas por e-mail ou WhatsApp. Certifica-te de que a data está legível, que seguras o papel com "OneSugar" e que o rosto e o corpo estão claramente visíveis.' },
                  { q: 'Posso editar o meu anúncio depois de publicado?', a: 'Sim. Podes editar toda e qualquer informação — texto, fotos, vídeos e preço — a qualquer momento. As alterações ficam à espera da aprovação da equipa e, entretanto, o anúncio continua no ar com a versão anterior.' },
                  { q: 'Se pausar o anúncio, o plano também para?', a: 'Não. Com o anúncio pausado, os dias do plano continuam a contar e a renovação automática mantém-se. Se não quiseres renovar, cancela o plano no painel.' },
                  { q: 'Como cancelo o meu plano?', a: 'No painel, em "Gerir plano". O cancelamento vale no fim do período já pago, e até lá o plano continua ativo.' },
                  { q: 'Quantas fotos posso ter no perfil?', a: 'No plano gratuito podes ter até 2 fotos. Nos planos pagos: até 5 fotos no Clássico, até 10 fotos e 1 vídeo no Plus, e até 15 fotos e 3 vídeos no VIP.' },
                  { q: 'O meu documento não está a ser aceite. O que faço?', a: 'Documentos aceites: Passaporte, Cartão de Cidadão / RG, Carta de Condução / CNH. O ficheiro deve estar em formato JPG, PNG ou PDF e ter no máximo 5 MB. Deve estar legível, sem reflexos ou partes cortadas.' },
                  { q: 'O registo é gratuito?', a: 'Sim, criar um perfil na Onesugar é completamente gratuito. Para teres mais visibilidade e fechar mais clientes, existem planos pagos.', cta: true },
                  { q: 'A Onesugar partilha os meus dados com terceiros?', a: 'Não. Os dados enviados (vídeo e documento) são utilizados exclusivamente para verificação de identidade e não são partilhados com terceiros. Consulta a nossa Política de Privacidade para mais detalhes.' },
                  { q: 'Posso ter mais do que um perfil com o mesmo e-mail?', a: 'Não. Cada conta está vinculada a um e-mail — 1 e-mail = 1 conta. Criar múltiplas contas pode resultar em suspensão permanente.' },
                ].map((item, i) => (
                  <details key={i} className="group">
                    <summary className="flex items-center justify-between gap-4 px-4 py-4 cursor-pointer select-none text-sm font-medium text-foreground hover:bg-muted/30 transition-colors list-none">
                      {item.q}
                      <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0 transition-transform duration-200 group-open:rotate-90" />
                    </summary>
                    <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed">
                      {item.a}
                      {item.cta && (
                        <Link href="/checkout" className="ml-1 text-primary hover:underline font-medium">
                          Ver planos →
                        </Link>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </section>

            <Divider />

            {/* 9. SUPORTE */}
            <section>
              <SectionTitle id="suporte" eyebrow="15" title="Precisa de mais ajuda?" icon={<Headphones className="h-4 w-4" />} />
              <p className="text-sm text-muted-foreground mb-5">A nossa equipa está disponível para te apoiar.</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <a
                  href="https://wa.me/351913895353"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 rounded-xl border border-[#25D366]/30 bg-[#25D366]/5 hover:bg-[#25D366]/10 transition-colors p-5 group"
                >
                  <IconBrandWhatsapp className="h-8 w-8 text-[#25D366] flex-shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">WhatsApp</p>
                    <p className="text-base font-bold text-foreground group-hover:text-[#25D366] transition-colors">+351 913 895 353</p>
                  </div>
                </a>
                <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-5">
                  <Clock className="h-8 w-8 text-primary flex-shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-0.5">Horário de atendimento</p>
                    <p className="text-base font-bold text-foreground">08h00 — 18h00</p>
                  </div>
                </div>
              </div>
            </section>

          </main>
        </div>
      </div>
    </>
  );
}
