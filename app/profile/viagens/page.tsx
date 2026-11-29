import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { asc, eq, ne } from 'drizzle-orm';
import { Plane } from 'lucide-react';
import { db } from '@/db';
import { citiesTable, companionsTable } from '@/db/schema';
import { hojeEmLisboa, viagemPorAcabar } from '@/db/queries/viagens';
import { getLocale } from '@/lib/locale.server';
import { localizeHref } from '@/lib/i18n';
import { nomeDistrito } from '@/lib/districts';
import { LocaleLink } from '@/components/locale-link';
import { FormularioViagem } from './formulario-viagem';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Viagens', robots: { index: false, follow: false } };

const TEXT = {
  pt: {
    titulo: 'Viagens',
    sub: 'Diga onde vai estar e quando. Pode ter uma viagem de cada vez.',
    regras: [
      'Dentro de Portugal: durante as datas, o seu anúncio aparece também no distrito de destino, e no seu distrito mostra para onde foi.',
      'Fora de Portugal: o anúncio continua visível, com "Em viagem até" a data de regresso.',
    ],
    marcada: 'A sua viagem',
    nova: 'Marcar uma viagem',
    voltar: 'Voltar ao painel',
  },
  en: {
    titulo: 'Travel',
    sub: 'Tell clients where you will be and when. You can have one trip at a time.',
    regras: [
      'Within Portugal: during those dates, your listing also shows in the destination district, and your own district shows where you went.',
      'Outside Portugal: your listing stays visible, with "Travelling until" your return date.',
    ],
    marcada: 'Your trip',
    nova: 'Add a trip',
    voltar: 'Back to dashboard',
  },
} as const;

export default async function ViagensPage() {
  const locale = await getLocale();
  const t = TEXT[locale];
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  const [perfil] = await db
    .select({ id: companionsTable.id, cityId: companionsTable.city_id })
    .from(companionsTable)
    .where(eq(companionsTable.auth_id, userId))
    .limit(1);
  if (!perfil) redirect(localizeHref('/companions/register', locale));

  const [viagem, cidades] = await Promise.all([
    viagemPorAcabar(perfil.id),
    db
      .select({ id: citiesTable.id, nome: citiesTable.city })
      .from(citiesTable)
      .where(ne(citiesTable.id, perfil.cityId))
      .orderBy(asc(citiesTable.city)),
  ]);

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
        <Plane className="h-7 w-7 text-rose-500" />
        {t.titulo}
      </h1>
      <p className="mt-1 text-muted-foreground">{t.sub}</p>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {t.regras.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-4 font-semibold">{viagem ? t.marcada : t.nova}</h2>
        <FormularioViagem
          distritos={cidades.map((c) => ({ id: c.id, nome: nomeDistrito(c.nome, locale) }))}
          hoje={hojeEmLisboa()}
          inicial={
            viagem
              ? {
                  id: viagem.id,
                  destino: viagem.destinoId ? String(viagem.destinoId) : 'fora',
                  inicio: viagem.inicio,
                  fim: viagem.fim,
                }
              : null
          }
        />
      </section>

      <LocaleLink locale={locale} href="/profile" className="mt-6 inline-block text-sm font-semibold text-rose-500 hover:underline">
        {t.voltar}
      </LocaleLink>
    </div>
  );
}
