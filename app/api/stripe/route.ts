import { kv } from '@/db';
import { syncStripeDataToKV } from '@/db/queries/kv';
import { somarSubscricoesSobrepostas, upsertSubscriptionFromStripe } from '@/db/queries/subscriptions';
import { getUserPlan } from '@/db/queries/plan';
import { registarCompraSugarDoDia } from '@/db/queries/sugar-do-dia';
import { confirmarIndicacao } from '@/db/queries/indicacoes';
import { TIPO_CHECKOUT_SUGAR_DO_DIA } from '@/lib/sugar-do-dia';
import { stripe } from '@/db/stripe';
import { medirAssinaturaConcluida, medirCobranca, medirCompraSugarDoDia } from '@/lib/ga-assinaturas';
import { clerkClient } from '@clerk/nextjs/server';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import Stripe from 'stripe';

const allowedEvents: Stripe.Event.Type[] = [
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'payment_intent.succeeded',
  'payment_intent.payment_failed',
  'payment_intent.created',
  'payment_intent.canceled',
  'charge.updated',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'customer.subscription.paused',
  'customer.subscription.resumed',
  'invoice.payment_succeeded',
  'invoice.payment_failed',
];

// Track processed events to prevent duplicates
const processedEvents = new Set<string>();

async function resolveClerkIdFromCustomer(customerId: string): Promise<string | undefined> {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    if (!('deleted' in customer) && customer.metadata?.userId) {
      return customer.metadata.userId;
    }
  } catch (e) {
    console.warn('Unable to retrieve customer', customerId, e);
  }
  return undefined;
}

/**
 * O id da assinatura de uma fatura deixou de viver em invoice.subscription
 * nesta versão da API da Stripe e passou para
 * invoice.parent.subscription_details.subscription.
 */
function getInvoiceSubscriptionId(invoice: Stripe.Invoice): string | undefined {
  const sub = invoice.parent?.subscription_details?.subscription;
  if (!sub) return undefined;
  return typeof sub === 'string' ? sub : sub.id;
}

/**
 * Põe no Clerk o plano que a base diz que ela tem. A marca do Clerk só era
 * escrita no checkout: quem subia ou descia de plano no portal ficava com o
 * plano antigo na sessão.
 *
 * Apagar a conta cancela a subscrição e apaga logo a seguir o utilizador no
 * Clerk, por isso o aviso pode chegar sem utilizador. Deixá-lo falhar fazia a
 * Stripe repetir o envio durante dias e marcar o endereço como avariado.
 */
async function acertarPlanoNoClerk(clerkId: string) {
  try {
    const plano = await getUserPlan(clerkId);
    const client = await clerkClient();
    const user = await client.users.getUser(clerkId);
    if (user.publicMetadata?.plan === plano) return;
    await client.users.updateUserMetadata(clerkId, { publicMetadata: { plan: plano } });
  } catch (error) {
    console.warn(`Plano não actualizado no Clerk (conta ${clerkId} já não existe?):`, error);
  }
}

export async function GET(req: Request) {
  return Response.json({ message: 'Hello from Stripe webhook!' });
}

export async function POST(req: Request) {
  const body = await req.text();
  const signature = (await headers()).get('Stripe-Signature');

  if (!signature) return NextResponse.json({}, { status: 400 });
  try {
    if (typeof signature !== 'string') {
      throw new Error("[STRIPE HOOK] Header isn't a string");
    }

    const event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );

    const session = event.data.object;
    const clerkId = (session as any).metadata?.userId;

    await processEvent(event, clerkId);

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[STRIPE HOOK] Error processing event', err);
    return NextResponse.json({ error: 'Webhook Error' }, { status: 400 });
  }
}

async function processEvent(event: Stripe.Event, clerkId: string) {
  if (processedEvents.has(event.id)) {
    return;
  }

  processedEvents.add(event.id);

  if (!allowedEvents.includes(event.type as Stripe.Event.Type)) {
    return;
  }

  let customerId: string | null = null;

  // Extract customer ID based on event type
  try {
    const object = event.data.object;

    if (event.type === 'checkout.session.completed') {
      customerId = (object as Stripe.Checkout.Session).customer as string;
    } else if (event.type.startsWith('payment_intent.')) {
      customerId = (object as Stripe.PaymentIntent).customer as string;
    } else if (event.type.startsWith('charge.')) {
      customerId = (object as Stripe.Charge).customer as string;
    } else {
      customerId = (object as any).customer;
    }
  } catch (error) {
    console.error('Error extracting customer ID:', error);
    throw error;
  }

  if (!customerId) {
    console.error(`No customer ID in event ${event.type}`, event.data.object);
    return;
  }

  try {
    // Pagamento confirmado mais tarde (por exemplo, referência Multibanco):
    // só interessa à Sugar do Dia, que é um pagamento único.
    if (event.type === 'checkout.session.async_payment_succeeded') {
      const session = event.data.object as Stripe.Checkout.Session;
      const companionId = Number(session.metadata?.companionId);
      if (session.metadata?.tipo === TIPO_CHECKOUT_SUGAR_DO_DIA && Number.isInteger(companionId) && companionId > 0) {
        const nova = await registarCompraSugarDoDia({
          companionId,
          stripeSessionId: session.id,
          valorCents: session.amount_total ?? 0,
        });
        if (nova) await medirCompraSugarDoDia(session);
        console.log(`⭐ Sugar do Dia paga (confirmação posterior): perfil ${companionId}, sessão ${session.id}`);
      }
      return;
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;

      // Sugar do Dia: pagamento único que entra na fila do destaque. Não é um
      // plano, por isso não pode passar pelo resto (que escreveria um plano
      // vazio no Clerk).
      if (session.metadata?.tipo === TIPO_CHECKOUT_SUGAR_DO_DIA) {
        const companionId = Number(session.metadata.companionId);
        if (session.payment_status === 'paid' && Number.isInteger(companionId) && companionId > 0) {
          const nova = await registarCompraSugarDoDia({
            companionId,
            stripeSessionId: session.id,
            valorCents: session.amount_total ?? 0,
          });
          if (nova) await medirCompraSugarDoDia(session);
          console.log(`⭐ Sugar do Dia paga: perfil ${companionId}, sessão ${session.id}`);
        } else {
          console.warn(`Sugar do Dia sem pagamento confirmado: sessão ${session.id} (${session.payment_status})`);
        }
        return;
      }

      const customerId = session.customer as string;
      const clerkId = session.metadata?.userId as string | undefined;
      const plan = session.metadata?.planType;

      if (!clerkId) {
        console.error('No Clerk ID found in session metadata');
        return;
      }

      console.log(
        `🎯 Processing checkout completion for user ${clerkId}, customer ${customerId}, plan ${plan}`
      );

      const client = await clerkClient();
      await client.users.updateUserMetadata(clerkId, {
        publicMetadata: {
          plan: plan,
          stripeCustomerId: customerId,
        },
      });

      if (session.mode === 'subscription' && session.subscription) {
        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string
        );
        await upsertSubscriptionFromStripe({
          subscription,
          clerkId,
          stripeCustomerId: customerId,
        });
      } else {
        await syncStripeDataToKV(customerId, clerkId);
      }

      // GA4: subscrição concluída, com a origem da visita do checkout.
      await medirAssinaturaConcluida(session);
    }

    if (
      event.type === 'customer.subscription.created' ||
      event.type === 'customer.subscription.updated' ||
      event.type === 'customer.subscription.deleted' ||
      event.type === 'customer.subscription.paused' ||
      event.type === 'customer.subscription.resumed'
    ) {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;

      const clerkId = await resolveClerkIdFromCustomer(customerId);

      if (!clerkId) {
        console.warn('⚠️ Missing Clerk ID for subscription event');
        return;
      }

      await upsertSubscriptionFromStripe({
        subscription,
        clerkId,
        stripeCustomerId: customerId,
      });

      // Mudança no portal (subir ou descer de plano), fim, cancelamento,
      // atraso de pagamento: o plano do Clerk passa a ser o da base.
      await acertarPlanoNoClerk(clerkId);

      if (event.type === 'customer.subscription.paused') {
        console.log(
          `⏸️ Subscription paused for user ${clerkId}, subscription ${subscription.id}`
        );
      }

      if (event.type === 'customer.subscription.resumed') {
        console.log(
          `▶️ Subscription resumed for user ${clerkId}, subscription ${subscription.id}`
        );
        // Subscription was resumed after adding payment method
      }
    }

    // Handle failed payments
    if (event.type === 'invoice.payment_failed') {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string;
      const subscriptionId = getInvoiceSubscriptionId(invoice);

      const clerkId = await resolveClerkIdFromCustomer(customerId);

      if (clerkId && subscriptionId) {
        console.log(
          `💳 Payment failed for user ${clerkId}, subscription ${subscriptionId}`
        );
        // Nada a fazer aqui além do log: quando a Stripe esgotar as
        // tentativas de cobrança, ela move o status da assinatura (para
        // 'past_due' e depois 'canceled'/'unpaid'), e isso chega como
        // customer.subscription.updated/deleted, tratado acima.
      }
    }

    // Cobrança com sucesso: é aqui que o acesso é de fato prolongado, tanto
    // na primeira cobrança como em cada renovação. Sem este
    // bloco, o evento chegava e não fazia nada: o gatilho estava na lista de
    // eventos permitidos, mas não existia nenhum tratamento para ele.
    if (event.type === 'invoice.payment_succeeded') {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string;
      const subscriptionId = getInvoiceSubscriptionId(invoice);

      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const clerkId = await resolveClerkIdFromCustomer(customerId);

        if (clerkId) {
          await upsertSubscriptionFromStripe({
            subscription,
            clerkId,
            stripeCustomerId: customerId,
          });
          await acertarPlanoNoClerk(clerkId);

          // Indicada por outra anunciante: pagar um plano confirma a indicação
          // (vale 24 horas no Sugar do Dia para quem indicou). Só a primeira conta.
          await confirmarIndicacao(clerkId).catch((error) =>
            console.error(`Falha ao confirmar a indicação de ${clerkId}:`, error),
          );

          // Duas subscrições pagas ao mesmo tempo (uma em atraso que a Stripe
          // acabou por cobrar, depois de ela comprar outra): fica uma, com os
          // dias somados. Uma falha aqui não pode fazer a Stripe repetir o
          // aviso da cobrança, que já foi registada.
          await somarSubscricoesSobrepostas({ clerkId, stripeCustomerId: customerId }).catch((error) =>
            console.error(`Falha ao somar subscrições sobrepostas de ${clerkId}:`, error),
          );
          console.log(
            `💰 Cobrança confirmada para user ${clerkId}, assinatura ${subscriptionId}`
          );
        } else {
          console.warn('⚠️ Missing Clerk ID for invoice.payment_succeeded');
        }

        // GA4: receita de cada cobrança real (a primeira e as renovações).
        await medirCobranca(invoice, subscription);
      }
    }

    console.log('Sync completed successfully');
  } catch (error) {
    console.error(`Error syncing data for customer ${customerId}:`, error);
    throw error;
  }
}
