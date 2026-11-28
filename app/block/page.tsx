import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { getCompanionIdByClerkId, getBlockedUsers } from '@/db/queries/companions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, X } from 'lucide-react';
import { LocaleLink } from '@/components/locale-link';
import { unblockUserAction } from '@/app/actions/block-actions';
import { PlanType } from '@/db/queries/kv';
import { getUserPlan } from '@/db/queries/plan';
import { getLocale } from '@/lib/locale.server';
import { localizeHref } from '@/lib/i18n';

const TEXT = {
  pt: {
    titulo: 'Gerenciar Usuários Bloqueados',
    subtitulo: 'Usuários bloqueados não conseguem ver o seu perfil.',
    bloqueados: (n: number) => `Usuários Bloqueados (${n})`,
    lista: 'Lista dos usuários que você bloqueou de ver o seu perfil.',
    vazio: 'Você ainda não bloqueou nenhum usuário.',
    motivo: 'Motivo:',
    bloqueadoEm: 'Bloqueado em:',
    dataDesconhecida: 'Data desconhecida',
    desbloquear: 'Desbloquear',
    voltar: 'Voltar ao Perfil',
    erro: 'Erro ao carregar a página de bloqueio.',
  },
  en: {
    titulo: 'Manage blocked users',
    subtitulo: 'Blocked users cannot see your profile.',
    bloqueados: (n: number) => `Blocked users (${n})`,
    lista: 'The users you have blocked from seeing your profile.',
    vazio: 'You have not blocked anyone yet.',
    motivo: 'Reason:',
    bloqueadoEm: 'Blocked on:',
    dataDesconhecida: 'Unknown date',
    desbloquear: 'Unblock',
    voltar: 'Back to profile',
    erro: 'Error loading the block page.',
  },
} as const;

/**
 * Bloqueios da anunciante.
 *
 * Esta página listava os primeiros 100 utilizadores do Clerk, com nome e
 * email, para a anunciante escolher quem bloquear. Isso mostrava a qualquer
 * VIP os emails dos clientes e das outras anunciantes, e nem servia o
 * propósito: o contacto é por WhatsApp, e nada naquela lista dizia quem era
 * o cliente em causa. Fica só a lista de quem já está bloqueado.
 */
export default async function BlockPage() {
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId, sessionClaims, redirectToSignIn } = await auth();

  // A entrada é a página do Clerk: /sign-in não existe no site.
  if (!userId) {
    return redirectToSignIn();
  }

  if (!sessionClaims?.metadata?.isCompanion) {
    console.log('User is not a companion, redirecting to onboarding');
    redirect(localizeHref('/onboarding', locale));
  }

  // O plano vem da base (actualizada pelos avisos da Stripe), não da sessão:
  // a marca do Clerk só era escrita no checkout e ficava errada quando ela
  // mudava de plano no portal.
  if ((await getUserPlan(userId)) !== PlanType.VIP) {
    redirect(localizeHref('/checkout', locale));
  }

  try {
    const companionId = await getCompanionIdByClerkId(userId);
    const blockedUsers = await getBlockedUsers(companionId);

    return (
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="w-8 h-8" />
            {t.titulo}
          </h1>
          <p className="text-muted-foreground mt-2">
            {t.subtitulo}
          </p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <X className="w-5 h-5" />
                {t.bloqueados(blockedUsers.length)}
              </CardTitle>
              <CardDescription>
                {t.lista}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {blockedUsers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t.vazio}
                </p>
              ) : (
                <div className="space-y-4">
                  {blockedUsers.map((blockedUser: any) => (
                    <div
                      key={blockedUser.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{blockedUser.blocked_user_id}</p>
                        {blockedUser.reason && (
                          <p className="text-sm text-muted-foreground">
                            {t.motivo} {blockedUser.reason}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {t.bloqueadoEm}{' '}
                          {blockedUser.created_at
                            ? new Date(blockedUser.created_at).toLocaleDateString(
                                locale === 'en' ? 'en-GB' : 'pt-BR',
                              )
                            : t.dataDesconhecida}
                        </p>
                      </div>
                      <form
                        action={async () => {
                          'use server';
                          await unblockUserAction(companionId, blockedUser.blocked_user_id);
                        }}
                      >
                        <Button variant="outline" size="sm" type="submit">
                          {t.desbloquear}
                        </Button>
                      </form>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex justify-center">
            <LocaleLink locale={locale} href="/profile">
              <Button variant="outline">{t.voltar}</Button>
            </LocaleLink>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('Error loading block page:', error);
    return (
      <div className="container mx-auto py-8 px-4 text-center">
        <p className="text-red-500">{t.erro}</p>
        <LocaleLink locale={locale} href="/profile">
          <Button className="mt-4">{t.voltar}</Button>
        </LocaleLink>
      </div>
    );
  }
}
