import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { db, kv } from '@/db';
import { stripe } from '@/db/stripe';
import { companionsTable } from '@/db/schema';
import { emEsperaParaComprar } from '@/db/queries/sugar-do-dia';
import { isAdmin } from '@/components/header';
import { lerIdsGa } from '@/lib/ga-server';
import { localizeHref, type Locale } from '@/lib/i18n';
import { PRECO_SUGAR_DO_DIA_EUROS, TIPO_CHECKOUT_SUGAR_DO_DIA } from '@/lib/sugar-do-dia';

/**
 * Abre o pagamento da Sugar do Dia (15 €, uma vez) na Stripe.
 *
 * Qualquer perfil aprovado pode comprar. Depois de uma compra, espera 24 horas
 * para poder comprar outra. A compra só entra na fila quando o webhook da
 * Stripe confirma o pagamento (app/api/stripe), nunca por esta rota.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const locale: Locale = url.searchParams.get('lang') === 'en' ? 'en' : 'pt';
  const painel = (estado?: string) =>
    new URL(localizeHref(`/profile${estado ? `?sugar=${estado}` : ''}`, locale), req.url);

  const { userId } = await auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const [perfil] = await db
    .select({
      id: companionsTable.id,
      verificado: companionsTable.verified,
      recusado: companionsTable.rejected_at,
      stripeCustomerId: companionsTable.stripe_customer_id,
    })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, userId))
    .limit(1);

  if (!perfil) return Response.redirect(new URL(localizeHref('/companions/register', locale), req.url), 303);
  if (!perfil.verificado || perfil.recusado) return Response.redirect(painel('por-aprovar'), 303);
  if (await emEsperaParaComprar(perfil.id)) return Response.redirect(painel('espera'), 303);

  try {
    // O mesmo cliente Stripe dos planos, para as faturas ficarem juntas.
    const doCheckout = await kv.get<string>(`stripe:user:${userId}`);
    let cliente = perfil.stripeCustomerId || (typeof doCheckout === 'string' ? doCheckout : null);
    if (!cliente) {
      const novo = await stripe.customers.create({ metadata: { userId } });
      cliente = novo.id;
      await db
        .update(companionsTable)
        .set({ stripe_customer_id: cliente })
        .where(eq(companionsTable.id, perfil.id));
      await kv.set(`stripe:user:${userId}`, cliente);
    }

    // Os ids do GA4 da visita: o webhook usa-os para medir a compra no GA4
    // (lib/ga-assinaturas.ts). As compras de teste dos admins ficam de fora.
    const { clientId, sessionId } = lerIdsGa(req.headers.get('cookie'));
    const metadados: Record<string, string> = {
      tipo: TIPO_CHECKOUT_SUGAR_DO_DIA,
      userId,
      companionId: String(perfil.id),
      ...(isAdmin(userId)
        ? { ga_ignorar: 'sim' }
        : {
            ...(clientId ? { ga_client_id: clientId } : {}),
            ...(sessionId ? { ga_session_id: sessionId } : {}),
          }),
    };
    const sessao = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer: cliente,
      ...(locale === 'en' ? { locale: 'en' as const } : {}),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: PRECO_SUGAR_DO_DIA_EUROS * 100,
            product_data: {
              name: locale === 'en' ? 'Sugar of the Day (24 hours)' : 'Sugar do Dia (24 horas)',
            },
          },
        },
      ],
      metadata: metadados,
      payment_intent_data: { metadata: metadados },
      success_url: `https://onesugar.pt${localizeHref('/profile?sugar=ok', locale)}`,
      cancel_url: painel().toString(),
    });
    return Response.redirect(sessao.url as string, 303);
  } catch (error) {
    console.error('Não foi possível abrir o pagamento da Sugar do Dia:', error);
    return new Response('Não foi possível abrir o pagamento. Tente outra vez.', { status: 500 });
  }
}
