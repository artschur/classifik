// Filtro das fotos e vídeos que o plano deixa mostrar, para as leituras públicas.
//
// Não é 'use server': é um pedaço de SQL usado dentro de outras consultas.
import { sql, type SQL } from 'drizzle-orm';
import { imagesTable } from '../schema';
import { FOTOS_POR_PLANO, VIDEOS_POR_PLANO } from '@/lib/limites-fotos';

const n = (valor: number) => sql.raw(String(valor));

/** Vídeo pelo nome do ficheiro, como no resto do site (isVideoMedia). */
const ehVideo = (url: SQL) => sql`(${url} ~* '\\.(mp4|webm|ogg|mov)$')`;

/**
 * O limite do plano do perfil desta foto ou vídeo. O plano só conta enquanto
 * não expirou: `plan_type` fica gravado depois do fim até chegar o aviso
 * seguinte da Stripe.
 */
function limiteDoPerfil(limites: Record<'free' | 'classic' | 'plus' | 'vip', number>) {
  return sql`(
    SELECT CASE WHEN c.ad_expiration_date > NOW() THEN
      CASE c.plan_type
        WHEN 'vip' THEN ${n(limites.vip)}
        WHEN 'plus' THEN ${n(limites.plus)}
        WHEN 'classic' THEN ${n(limites.classic)}
        ELSE ${n(limites.free)}
      END
    ELSE ${n(limites.free)} END
    FROM companions c WHERE c.id = ${imagesTable.companionId}
  )`;
}

const urlAtual = sql`${imagesTable.public_url}`;
const url2 = sql`i2.public_url`;

/**
 * Condição para uma linha de `images` numa leitura pública: está entre as
 * primeiras fotos (ou os primeiros vídeos) que o plano deixa mostrar, pela
 * ordem que ela escolheu. Fotos e vídeos contam em separado.
 *
 * Os que ficam de fora não são apagados: voltam a aparecer quando o plano o
 * permitir. Só conta o que o público vê (aprovado, sem o vídeo de
 * verificação), o mesmo que as leituras mostram.
 */
export const fotoDentroDoPlano = sql`(
  (
    SELECT count(*) FROM images i2
    WHERE i2.companion_id = ${imagesTable.companionId}
      AND i2.pending_approval = false
      AND i2.is_verification_video = false
      AND ${ehVideo(url2)} = ${ehVideo(urlAtual)}
      AND (i2.position < ${imagesTable.position}
        OR (i2.position = ${imagesTable.position} AND i2.id < ${imagesTable.id}))
  ) < CASE WHEN ${ehVideo(urlAtual)}
        THEN ${limiteDoPerfil(VIDEOS_POR_PLANO)}
        ELSE ${limiteDoPerfil(FOTOS_POR_PLANO)}
      END
)`;
