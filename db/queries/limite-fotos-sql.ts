// Filtro das fotos que o plano deixa mostrar, para as leituras públicas.
//
// Não é 'use server': é um pedaço de SQL usado dentro de outras consultas.
import { sql } from 'drizzle-orm';
import { imagesTable } from '../schema';
import { FOTOS_GRATIS, FOTOS_POR_PLANO } from '@/lib/limites-fotos';

const n = (valor: number) => sql.raw(String(valor));

/**
 * Quantos ficheiros o plano do perfil desta foto deixa mostrar. O plano só
 * conta enquanto não expirou: `plan_type` fica gravado depois do fim até
 * chegar o aviso seguinte da Stripe.
 */
const limiteDoPerfil = sql`(
  SELECT CASE WHEN c.ad_expiration_date > NOW() THEN
    CASE c.plan_type
      WHEN 'vip' THEN ${n(FOTOS_POR_PLANO.vip)}
      WHEN 'plus' THEN ${n(FOTOS_POR_PLANO.plus)}
      WHEN 'classic' THEN ${n(FOTOS_POR_PLANO.classic)}
      ELSE ${n(FOTOS_GRATIS)}
    END
  ELSE ${n(FOTOS_GRATIS)} END
  FROM companions c WHERE c.id = ${imagesTable.companionId}
)`;

/**
 * Condição para uma linha de `images` numa leitura pública: a foto está entre
 * as primeiras que o plano deixa mostrar, pela ordem que ela escolheu.
 *
 * As que ficam de fora não são apagadas: voltam a aparecer quando o plano o
 * permitir (ela pagou ou subiu de plano). Só conta as fotos que o público vê
 * (aprovadas, sem o vídeo de verificação), as mesmas que as leituras mostram.
 */
export const fotoDentroDoPlano = sql`(
  SELECT count(*) FROM images i2
  WHERE i2.companion_id = ${imagesTable.companionId}
    AND i2.pending_approval = false
    AND i2.is_verification_video = false
    AND (i2.position < ${imagesTable.position}
      OR (i2.position = ${imagesTable.position} AND i2.id < ${imagesTable.id}))
) < ${limiteDoPerfil}`;
