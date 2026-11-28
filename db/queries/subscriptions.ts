import { and, eq, inArray, gt } from 'drizzle-orm';
import { db, kv } from '..';
import { companionsTable, subscriptionsTable } from '../schema';
import Stripe from 'stripe';
import { stripe } from '../stripe';
import { priceIdToPlan } from './kv';
import { melhorSubscricao } from './plan';

const ACTIVE_STATUSES = ['active', 'trialing'] as const;

export type ActiveSubscriptionStatus = (typeof ACTIVE_STATUSES)[number];


export async function upsertSubscriptionFromStripe(params: {
  subscription: Stripe.Subscription;
  clerkId: string;
  stripeCustomerId: string;
}) {
  const { subscription, clerkId, stripeCustomerId } = params;

  const item = subscription.items.data[0];
  const priceId = item?.price?.id ?? undefined;
  const productId =
    typeof item?.price?.product === 'string'
      ? (item?.price?.product as string)
      : (item?.price?.product as Stripe.Product | undefined)?.id;
  const planType = priceId ? priceIdToPlan[priceId]?.name : undefined;

  // current_period_start/end vivem no item da assinatura nesta versão da API
  // da Stripe (deixaram de existir no objecto subscription). O código antigo
  // não lia daqui e gravava sempre "agora + 2 meses", fixo, independente do
  // período real de cada plano, o que tanto podia cortar o acesso antes da
  // hora como prolongá-lo além do previsto.
  const currentPeriodStart = item?.current_period_start
    ? new Date(item.current_period_start * 1000)
    : new Date();
  const currentPeriodEnd = item?.current_period_end
    ? new Date(item.current_period_end * 1000)
    : new Date();

  // Determine active status early
  const isActive = ACTIVE_STATUSES.includes(subscription.status as any);

  await db.transaction(async (tx) => {
    // 0) Ensure companion exists for this clerkId. If not, bail out (can't satisfy FK).
    const companionRow = await tx
      .select({ id: companionsTable.id })
      .from(companionsTable)
      .where(eq(companionsTable.auth_id, clerkId))
      .limit(1);

    if (!companionRow || companionRow.length === 0) {
      // No companion exists yet for this clerkId; inserting subscriptions would violate FK
      // Log and exit early. You may choose a different policy (store in KV, queue, or create companion row).
      console.warn(
        `Skipping subscription upsert: no companion found for clerkId=${clerkId}. stripeCustomerId=${stripeCustomerId}`
      );
      return;
    }

    // 1) Update companion first so the referenced stripe_customer_id exists before inserting subscription
    await tx
      .update(companionsTable)
      .set({ stripe_customer_id: stripeCustomerId })
      .where(eq(companionsTable.auth_id, clerkId));

    // 2) Insert / upsert subscription record
    await tx
      .insert(subscriptionsTable)
      .values({
        stripe_subscription_id: subscription.id,
        stripe_customer_id: stripeCustomerId,
        clerk_id: clerkId,
        status: subscription.status,
        cancel_at_period_end: subscription.cancel_at_period_end ?? false,
        current_period_start: currentPeriodStart,
        current_period_end: currentPeriodEnd,
        price_id: priceId,
        product_id: productId,
        plan_type: planType,
      })
      .onConflictDoUpdate({
        target: subscriptionsTable.stripe_subscription_id,
        set: {
          status: subscription.status,
          cancel_at_period_end: subscription.cancel_at_period_end ?? false,
          current_period_start: currentPeriodStart,
          current_period_end: currentPeriodEnd,
          price_id: priceId,
          product_id: productId,
          plan_type: planType,
          updated_at: new Date(),
        },
      });

    // 3) O plano do perfil sai das subscrições activas, e não da que acabou
    // de chegar: com duas (uma acabada de cancelar e outra a correr), o aviso
    // da cancelada deixava o perfil sem plano. Vale a de plano mais alto.
    const ativas = await tx
      .select({
        plan: subscriptionsTable.plan_type,
        end: subscriptionsTable.current_period_end,
      })
      .from(subscriptionsTable)
      .where(
        and(
          eq(subscriptionsTable.clerk_id, clerkId),
          inArray(subscriptionsTable.status, ACTIVE_STATUSES as unknown as string[]),
          gt(subscriptionsTable.current_period_end, new Date()),
        ),
      );
    const ativa = melhorSubscricao(ativas);

    await tx
      .update(companionsTable)
      .set(
        ativa
          ? { has_active_ad: true, plan_type: ativa.plan ?? 'free', ad_expiration_date: ativa.end }
          : {
              has_active_ad: isActive,
              plan_type: isActive ? (planType ?? 'free') : 'free',
              ad_expiration_date: currentPeriodEnd,
            },
      )
      .where(eq(companionsTable.auth_id, clerkId));
  });
}

/**
 * A subscrição activa que manda: com duas de planos diferentes a correr ao
 * mesmo tempo, a do plano mais alto (é dela que o painel mostra os dias).
 */
export async function getActiveSubscriptionByClerkId(clerkId: string) {
  const now = new Date();
  const rows = await db
    .select()
    .from(subscriptionsTable)
    .where(
      and(
        eq(subscriptionsTable.clerk_id, clerkId),
        inArray(
          subscriptionsTable.status,
          ACTIVE_STATUSES as unknown as string[]
        ),
        gt(subscriptionsTable.current_period_end, now)
      )
    );
  const melhor = melhorSubscricao(
    rows.map((r) => ({ ...r, plan: r.plan_type, end: r.current_period_end })),
  );
  return melhor ? rows.find((r) => r.id === melhor.id) ?? null : null;
}

export async function hasActiveSubscription(clerkId: string) {
  const sub = await getActiveSubscriptionByClerkId(clerkId);
  return Boolean(sub);
}

/**
 * Os clientes Stripe de uma conta, de três lados: o gravado no perfil, o
 * gravado no KV no checkout, e uma pesquisa na Stripe pelo id da conta, que o
 * checkout põe nos metadados do cliente.
 */
async function clientesStripeDaConta(params: {
  clerkId: string;
  stripeCustomerId?: string | null;
}): Promise<Set<string>> {
  const { clerkId, stripeCustomerId } = params;
  const clientes = new Set<string>();
  if (stripeCustomerId) clientes.add(stripeCustomerId);

  const doCheckout = await kv.get<string>(`stripe:user:${clerkId}`);
  if (typeof doCheckout === 'string' && doCheckout) clientes.add(doCheckout);

  // O id entra no texto da pesquisa: só passa no formato do Clerk (letras,
  // números e _), para não partir nem alterar a pesquisa.
  if (/^[A-Za-z0-9_]+$/.test(clerkId)) {
    const encontrados = await stripe.customers.search({
      query: `metadata['userId']:'${clerkId}'`,
      limit: 20,
    });
    for (const cliente of encontrados.data) clientes.add(cliente.id);
  }
  return clientes;
}

/**
 * Marca, nos metadados da subscrição, que a cobrança foi suspensa pelo site e
 * porquê. A retoma só mexe nas que têm esta marca com o mesmo motivo, para
 * nunca reactivar uma suspensão feita à mão no painel da Stripe, nem a de
 * outro motivo (uma revisão aprovada não retoma a pausa posta pelo admin).
 */
const MARCA_SUSPENSA = 'cobranca_suspensa';

/**
 * Porque é que o perfil está fora do ar por decisão nossa: mandado para
 * revisão, ou pausado pelo admin. Ver suspenderCobrancaNaStripe.
 */
export type MotivoSuspensao = 'revisao' | 'pausa_admin';

/** Estados em que a cobrança seguinte ainda pode acontecer. */
const ESTADOS_A_RENOVAR: Stripe.Subscription.Status[] = ['active', 'trialing', 'past_due'];

/**
 * Suspende a cobrança das subscrições da conta enquanto o perfil está fora do
 * ar por decisão do admin (mandado para revisão, ou pausado pelo admin).
 *
 * Usa a pausa de cobrança da Stripe com as faturas anuladas: as renovações
 * que caiam durante a suspensão não são cobradas, e a subscrição continua a
 * existir para ser retomada depois. O período já pago não é prolongado; em
 * troca, a renovação anulada fica de oferta quando ela volta.
 *
 * Devolve as que suspendeu e as que falharam. Erros ao procurar os clientes
 * sobem para quem chama.
 */
export async function suspenderCobrancaNaStripe(params: {
  clerkId: string;
  stripeCustomerId?: string | null;
  motivo: MotivoSuspensao;
}): Promise<{ suspensas: number; falhas: string[] }> {
  const clientes = await clientesStripeDaConta(params);
  let suspensas = 0;
  const falhas: string[] = [];

  for (const cliente of clientes) {
    const subscricoes = await stripe.subscriptions.list({ customer: cliente, status: 'all', limit: 100 });
    for (const s of subscricoes.data) {
      if (!ESTADOS_A_RENOVAR.includes(s.status)) continue;
      // Já suspensa (por nós ou à mão): não se mexe.
      if (s.pause_collection) continue;
      // Vai acabar no fim do período e não renova: não há cobrança a travar.
      if (s.cancel_at_period_end) continue;
      try {
        await stripe.subscriptions.update(s.id, {
          pause_collection: { behavior: 'void' },
          metadata: { [MARCA_SUSPENSA]: params.motivo, [`${MARCA_SUSPENSA}_em`]: new Date().toISOString() },
        });
        suspensas++;
      } catch (error) {
        console.error(`Falha ao suspender a cobrança da subscrição ${s.id}:`, error);
        falhas.push(s.id);
      }
    }
  }
  return { suspensas, falhas };
}

/**
 * Retoma a cobrança suspensa por `suspenderCobrancaNaStripe` com o mesmo
 * motivo: na aprovação depois da revisão, ou quando o admin tira a pausa.
 *
 * Com `passarA`, em vez de retomar troca o motivo e a cobrança continua
 * suspensa: aprovado mas ainda em pausa, o perfil continua fora do ar.
 */
export async function retomarCobrancaNaStripe(params: {
  clerkId: string;
  stripeCustomerId?: string | null;
  motivo: MotivoSuspensao;
  passarA?: MotivoSuspensao;
}): Promise<{ retomadas: number; falhas: string[] }> {
  const clientes = await clientesStripeDaConta(params);
  let retomadas = 0;
  const falhas: string[] = [];

  for (const cliente of clientes) {
    const subscricoes = await stripe.subscriptions.list({ customer: cliente, status: 'all', limit: 100 });
    for (const s of subscricoes.data) {
      if (s.metadata?.[MARCA_SUSPENSA] !== params.motivo) continue;
      if (s.status === 'canceled' || s.status === 'incomplete_expired') continue;
      try {
        await stripe.subscriptions.update(
          s.id,
          params.passarA
            ? { metadata: { [MARCA_SUSPENSA]: params.passarA } }
            : {
                pause_collection: '',
                // Um valor vazio apaga a chave dos metadados.
                metadata: { [MARCA_SUSPENSA]: '', [`${MARCA_SUSPENSA}_em`]: '' },
              },
        );
        retomadas++;
      } catch (error) {
        console.error(`Falha ao retomar a cobrança da subscrição ${s.id}:`, error);
        falhas.push(s.id);
      }
    }
  }
  return { retomadas, falhas };
}

/** Nos metadados da subscrição que ficou: as que já lhe foram somadas. */
const MARCA_SOMADAS = 'dias_somados_de';

/**
 * Trata as subscrições pagas que se sobrepõem.
 *
 * Acontece quando uma subscrição fica com o pagamento em atraso (o site deixa
 * de a contar como plano), ela compra outra, e depois a Stripe consegue
 * cobrar a primeira. Ficavam duas a correr e a renovar. Fica a mais recente
 * (o plano que ela escolheu por último):
 * - do mesmo plano (Clássico com Clássico, mesmo com outra duração): o fim
 *   da que fica é adiado pelos dias que faltavam às outras, e as outras são
 *   canceladas já, sem reembolso nem cobrança nova;
 * - de outro plano: não se soma, porque os dias valem coisas diferentes. A
 *   mais antiga corre até ao fim do que foi pago e deixa de renovar.
 *
 * O adiamento usa o fim do período de teste da Stripe (trial_end), que adia a
 * próxima cobrança sem cobrar nada. A subscrição aparece como "trialing"
 * até lá, que o site conta como plano activo.
 *
 * Primeiro adia, depois cancela: se adiar falhar, não se cancela nada. As já
 * somadas ficam registadas na que ficou, para um aviso repetido da Stripe não
 * somar duas vezes.
 */
export async function somarSubscricoesSobrepostas(params: {
  clerkId: string;
  stripeCustomerId?: string | null;
}): Promise<void> {
  const clientes = await clientesStripeDaConta(params);
  const agora = Math.floor(Date.now() / 1000);
  const pagas: Stripe.Subscription[] = [];

  for (const cliente of clientes) {
    const lista = await stripe.subscriptions.list({ customer: cliente, status: 'all', limit: 100 });
    for (const s of lista.data) {
      const fim = s.items.data[0]?.current_period_end ?? 0;
      // Só as pagas e a correr. As suspensas pelo site ficam de fora: têm o
      // seu próprio caminho de volta.
      if ((s.status === 'active' || s.status === 'trialing') && fim > agora && !s.pause_collection) {
        pagas.push(s);
      }
    }
  }
  if (pagas.length < 2) return;

  pagas.sort((a, b) => b.created - a.created);
  const [fica, ...todasAsOutras] = pagas;
  const planoDe = (s: Stripe.Subscription) => {
    const preco = s.items.data[0]?.price?.id;
    return preco ? priceIdToPlan[preco]?.name : undefined;
  };
  const planoFica = planoDe(fica);

  // Plano diferente não se soma: 7 dias de Clássico não viram 7 dias de VIP.
  // Corre cada uma até ao fim do que foi pago (o site mostra o plano mais
  // alto enquanto as duas durarem), mas a mais antiga deixa de renovar.
  const deOutroPlano = todasAsOutras.filter((s) => !planoFica || planoDe(s) !== planoFica);
  for (const s of deOutroPlano) {
    if (s.cancel_at_period_end) continue;
    try {
      await stripe.subscriptions.update(s.id, { cancel_at_period_end: true });
      console.log(`Subscrição ${s.id} (${planoDe(s)}) deixa de renovar: sobrepunha-se à ${fica.id} (${planoFica})`);
    } catch (error) {
      console.error(`Falha ao parar a renovação da subscrição ${s.id}:`, error);
    }
  }

  // Mesmo plano (a duração pode ser outra): os dias somam-se.
  const outras = todasAsOutras.filter((s) => planoFica && planoDe(s) === planoFica);
  if (outras.length === 0) return;
  const jaSomadas = new Set((fica.metadata?.[MARCA_SOMADAS] ?? '').split(',').filter(Boolean));
  const porSomar = outras.filter((s) => !jaSomadas.has(s.id));

  if (porSomar.length > 0) {
    const extra = porSomar.reduce(
      (soma, s) => soma + Math.max(0, (s.items.data[0]?.current_period_end ?? agora) - agora),
      0,
    );
    const fimAtual = fica.items.data[0]?.current_period_end ?? agora;
    const ids = [...jaSomadas, ...porSomar.map((s) => s.id)];
    await stripe.subscriptions.update(fica.id, {
      trial_end: fimAtual + extra,
      proration_behavior: 'none',
      metadata: { [MARCA_SOMADAS]: ids.join(',').slice(0, 500) },
    });
    console.log(
      `Subscrições somadas na ${fica.id}: ${porSomar.map((s) => s.id).join(', ')} (+${Math.round(extra / 86400)} dias)`,
    );
  }

  // Cancela as outras (também as já somadas que, por uma falha anterior,
  // ficaram por cancelar).
  for (const s of outras) {
    try {
      await stripe.subscriptions.cancel(s.id, { prorate: false, invoice_now: false });
    } catch (error) {
      console.error(`Falha ao cancelar a subscrição ${s.id} depois de somada:`, error);
    }
  }
}

/**
 * Se a conta tem a cobrança suspensa pelo site com este motivo. Serve para
 * ela não tirar sozinha a pausa posta pelo admin: o anúncio voltava ao ar com
 * a cobrança parada.
 */
export async function temCobrancaSuspensa(params: {
  clerkId: string;
  stripeCustomerId?: string | null;
  motivo: MotivoSuspensao;
}): Promise<boolean> {
  return (await subscricaoSuspensa(params)) !== null;
}

/**
 * O id de uma subscrição da conta com a cobrança suspensa pelo site (com este
 * motivo, ou com qualquer um), ou null.
 */
export async function subscricaoSuspensa(params: {
  clerkId: string;
  stripeCustomerId?: string | null;
  motivo?: MotivoSuspensao;
}): Promise<string | null> {
  const clientes = await clientesStripeDaConta(params);
  for (const cliente of clientes) {
    const subscricoes = await stripe.subscriptions.list({ customer: cliente, status: 'all', limit: 100 });
    const suspensa = subscricoes.data.find((s) => {
      const motivo = s.metadata?.[MARCA_SUSPENSA];
      return (
        Boolean(motivo) &&
        (!params.motivo || motivo === params.motivo) &&
        s.status !== 'canceled' &&
        s.status !== 'incomplete_expired'
      );
    });
    if (suspensa) return suspensa.id;
  }
  return null;
}

/** Estados em que a Stripe ainda cobra, ou pode vir a cobrar, a subscrição. */
const ESTADOS_QUE_COBRAM: Stripe.Subscription.Status[] = [
  'active',
  'trialing',
  'past_due',
  'unpaid',
  'incomplete',
  'paused',
];

/**
 * Cancela na Stripe tudo o que ainda pode cobrar uma conta, antes de o perfil
 * ser apagado. Procura sempre na própria Stripe, e não só na base: uma
 * subscrição pode nunca ter ficado registada aqui (comprada antes de haver
 * perfil, ou com o aviso da Stripe perdido) e continuaria a cobrar depois de
 * o perfil desaparecer. Foi assim que uma cliente ficou a pagar o VIP sem
 * anúncio nenhum.
 *
 * Os clientes Stripe da conta vêm de três lados: o gravado no perfil, o
 * gravado no KV no checkout, e uma pesquisa na Stripe pelo id da conta, que o
 * checkout põe nos metadados do cliente.
 *
 * Cancela já, e não no fim do período: sem perfil não há anúncio para pagar.
 * Os reembolsos ficam de fora, são decisão à parte. Erros a falar com a
 * Stripe sobem para quem chama, que não deve apagar nada nesse caso.
 */
export async function cancelarSubscricoesNaStripe(params: {
  clerkId: string;
  stripeCustomerId?: string | null;
}): Promise<{ canceladas: number; falhas: string[] }> {
  const clientes = await clientesStripeDaConta(params);

  let canceladas = 0;
  const falhas: string[] = [];

  for (const cliente of clientes) {
    const subscricoes = await stripe.subscriptions.list({
      customer: cliente,
      status: 'all',
      limit: 100,
    });
    for (const subscricao of subscricoes.data) {
      if (!ESTADOS_QUE_COBRAM.includes(subscricao.status)) continue;
      try {
        await stripe.subscriptions.cancel(subscricao.id);
        canceladas++;
      } catch (error) {
        console.error(`Falha ao cancelar a subscrição ${subscricao.id} na Stripe:`, error);
        falhas.push(subscricao.id);
      }
    }
  }

  return { canceladas, falhas };
}
