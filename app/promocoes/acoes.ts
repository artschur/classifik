'use server';

import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/db';
import { promocoesTable } from '@/db/schema';
import { isAdmin } from '@/components/header';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

const TIPOS = ['h2', 'h3', 'h4', 'h5', 'p', 'lista', 'imagem'] as const;

/** As imagens só podem vir do armazenamento do site (carregadas aqui). */
const ORIGEM_IMAGENS = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''}/storage/v1/object/public/images/promocoes/`;

const esquema = z.object({
  titulo: z.string().trim().min(1, 'Escreva o título.').max(200),
  conteudo: z
    .array(z.object({ tipo: z.enum(TIPOS), texto: z.string().trim().max(5000), alt: z.string().trim().max(200).optional() }))
    .max(80)
    .transform((blocos) => blocos.filter((b) => b.texto.length > 0))
    .refine(
      (blocos) => blocos.every((b) => b.tipo !== 'imagem' || b.texto.startsWith(ORIGEM_IMAGENS)),
      'Carregue as imagens pelo editor.',
    )
    .refine((blocos) => blocos.length > 0, 'Escreva o texto da promoção.'),
  // "aaaa-mm-dd" do campo de data: começa às 00:00 de Lisboa (o servidor e a
  // base estão em UTC; a diferença de uma hora não muda o dia na prática).
  inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Escolha a data de início.'),
  duracaoDias: z.coerce.number().int().min(1, 'A duração é de pelo menos 1 dia.').max(365),
});

export type DadosPromocao = z.input<typeof esquema>;
type Resultado = { success: true } | { success: false; error: string };

async function exigirAdmin(): Promise<string | null> {
  const { userId } = await auth();
  return userId && isAdmin(userId) ? userId : null;
}

function validar(dados: DadosPromocao) {
  const r = esquema.safeParse(dados);
  if (!r.success) return { erro: r.error.issues[0]?.message ?? 'Dados inválidos.' } as const;
  return { valores: { ...r.data, inicio: new Date(`${r.data.inicio}T00:00:00`) } } as const;
}

export async function criarPromocao(dados: DadosPromocao): Promise<Resultado> {
  const admin = await exigirAdmin();
  if (!admin) return { success: false, error: 'Não autorizado' };
  const v = validar(dados);
  if ('erro' in v) return { success: false, error: v.erro as string };
  await db.insert(promocoesTable).values({
    titulo: v.valores.titulo,
    conteudo: v.valores.conteudo,
    inicio: v.valores.inicio,
    duracao_dias: v.valores.duracaoDias,
    criado_por: admin,
  });
  revalidatePath('/promocoes');
  return { success: true };
}

export async function editarPromocao(id: number, dados: DadosPromocao): Promise<Resultado> {
  if (!(await exigirAdmin())) return { success: false, error: 'Não autorizado' };
  const v = validar(dados);
  if ('erro' in v) return { success: false, error: v.erro as string };
  const [alterada] = await db
    .update(promocoesTable)
    .set({
      titulo: v.valores.titulo,
      conteudo: v.valores.conteudo,
      inicio: v.valores.inicio,
      duracao_dias: v.valores.duracaoDias,
      atualizado_em: new Date(),
    })
    .where(eq(promocoesTable.id, id))
    .returning({ id: promocoesTable.id });
  if (!alterada) return { success: false, error: 'Promoção não encontrada.' };
  revalidatePath('/promocoes');
  return { success: true };
}

/** Carrega uma imagem ou banner para uma promoção e devolve o endereço público. */
export async function carregarImagemPromocao(
  formData: FormData,
): Promise<{ success: true; url: string } | { success: false; error: string }> {
  if (!(await exigirAdmin())) return { success: false, error: 'Não autorizado' };
  const file = formData.get('imagem') as File | null;
  if (!file || file.size === 0) return { success: false, error: 'Escolha uma imagem.' };
  if (!file.type.startsWith('image/')) return { success: false, error: 'O ficheiro tem de ser uma imagem.' };
  if (file.size > 10 * 1024 * 1024) return { success: false, error: 'A imagem pode ter no máximo 10 MB.' };

  const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const caminho = `promocoes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const armazenamento = getSupabaseAdmin().storage.from('images');
  const { error } = await armazenamento.upload(caminho, file, { contentType: file.type });
  if (error) return { success: false, error: 'Não foi possível carregar a imagem.' };
  return { success: true, url: armazenamento.getPublicUrl(caminho).data.publicUrl };
}

export async function apagarPromocao(id: number): Promise<Resultado> {
  if (!(await exigirAdmin())) return { success: false, error: 'Não autorizado' };
  await db.delete(promocoesTable).where(eq(promocoesTable.id, id));
  revalidatePath('/promocoes');
  return { success: true };
}
