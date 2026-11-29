import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { CalendarClock } from 'lucide-react';
import { db } from '@/db';
import { companionsTable } from '@/db/schema';
import { getLocale } from '@/lib/locale.server';
import { localizeHref } from '@/lib/i18n';
import { LocaleLink } from '@/components/locale-link';
import { FormularioDisponibilidade } from './formulario-disponibilidade';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Disponibilidade', robots: { index: false, follow: false } };

const TEXT = {
  pt: {
    titulo: 'Disponibilidade',
    sub: 'Os dias e as horas em que atende. Não aparecem no seu perfil: servem para os clientes a encontrarem no filtro "Disponível agora".',
    voltar: 'Voltar ao painel',
  },
  en: {
    titulo: 'Availability',
    sub: 'The days and hours you work. They are not shown on your profile: they let clients find you with the "Available now" filter.',
    voltar: 'Back to dashboard',
  },
} as const;

type Disponibilidade = { days: string[]; hours: { start: string; end: string } };

function valida(v: unknown): Disponibilidade | null {
  const d = v as Disponibilidade | null;
  return d && Array.isArray(d.days) && d.hours && typeof d.hours.start === 'string' && typeof d.hours.end === 'string'
    ? d
    : null;
}

export default async function DisponibilidadePage() {
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  const [perfil] = await db
    .select({ disponibilidade: companionsTable.availability })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, userId))
    .limit(1);
  if (!perfil) redirect(localizeHref('/companions/register', locale));

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
        <CalendarClock className="h-7 w-7 text-rose-500" />
        {t.titulo}
      </h1>
      <p className="mt-1 text-muted-foreground">{t.sub}</p>
      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <FormularioDisponibilidade inicial={valida(perfil.disponibilidade)} />
      </section>
      <LocaleLink locale={locale} href="/profile" className="mt-6 inline-block text-sm font-semibold text-rose-500 hover:underline">
        {t.voltar}
      </LocaleLink>
    </div>
  );
}
