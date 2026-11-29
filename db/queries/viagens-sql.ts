// Pedaços de SQL das viagens e da disponibilidade, para as listagens.
//
// Não é 'use server': é SQL usado dentro de outras consultas. As datas e as
// horas contam sempre em Lisboa.
import { sql, type SQL } from 'drizzle-orm';
import { companionsTable } from '../schema';

const agoraLisboa = sql`(now() at time zone 'Europe/Lisbon')`;
const hojeLisboa = sql`${agoraLisboa}::date`;

/**
 * O perfil pertence a este distrito: é o dela, ou está lá de viagem hoje.
 * Substitui `city_id = X` nas listagens de distrito.
 */
export function noDistrito(cityId: number): SQL {
  return sql`(${companionsTable.city_id} = ${cityId} or exists (
    select 1 from viagens v
    where v.companion_id = ${companionsTable.id}
      and v.destino_city_id = ${cityId}
      and ${hojeLisboa} between v.inicio and v.fim
  ))`;
}

/** O mesmo, pelo slug do distrito (carrossel do distrito). */
export function noDistritoPorSlug(slug: string): SQL {
  return sql`(exists (select 1 from cities c where c.id = ${companionsTable.city_id} and c.slug = ${slug}) or exists (
    select 1 from viagens v join cities c on c.id = v.destino_city_id
    where v.companion_id = ${companionsTable.id}
      and c.slug = ${slug}
      and ${hojeLisboa} between v.inicio and v.fim
  ))`;
}

/**
 * "Disponível agora": hoje é um dos dias dela e a hora está dentro do horário,
 * e não está em viagem fora de Portugal. Horário que passa a meia-noite (22:00
 * às 04:00) conta; início igual ao fim é o dia inteiro. Quem não definiu a
 * disponibilidade não aparece com este filtro.
 *
 * Formato de `availability`: { days: ["1".."7"] (segunda = 1), hours: { start, end } ("HH:MM") }.
 */
export const disponivelAgora: SQL = sql`(
  ${companionsTable.availability} is not null
  and jsonb_exists(${companionsTable.availability}->'days', extract(isodow from ${agoraLisboa})::int::text)
  and (case
    when (${companionsTable.availability}->'hours'->>'start') = (${companionsTable.availability}->'hours'->>'end') then true
    when (${companionsTable.availability}->'hours'->>'start') < (${companionsTable.availability}->'hours'->>'end') then
      to_char(${agoraLisboa}, 'HH24:MI') >= (${companionsTable.availability}->'hours'->>'start')
      and to_char(${agoraLisboa}, 'HH24:MI') < (${companionsTable.availability}->'hours'->>'end')
    else
      to_char(${agoraLisboa}, 'HH24:MI') >= (${companionsTable.availability}->'hours'->>'start')
      or to_char(${agoraLisboa}, 'HH24:MI') < (${companionsTable.availability}->'hours'->>'end')
  end)
  and not exists (
    select 1 from viagens v
    where v.companion_id = ${companionsTable.id}
      and v.destino_city_id is null
      and ${hojeLisboa} between v.inicio and v.fim
  )
)`;

export type ViagemAtual = { fim: string; destino: string | null; slug: string | null } | null;

/** A viagem de hoje, para os cartões e o perfil: { fim, destino, slug } ou null. */
export const viagemAtual = sql<ViagemAtual>`(
  select json_build_object('fim', v.fim::text, 'destino', c.city, 'slug', c.slug)
  from viagens v left join cities c on c.id = v.destino_city_id
  where v.companion_id = ${companionsTable.id}
    and ${hojeLisboa} between v.inicio and v.fim
  limit 1
)`;
