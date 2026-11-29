'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { apagarPromocao } from './acoes';
import { BlocosPromocao } from './blocos';
import { EditorPromocao, type PromocaoEditavel } from './editor-promocao';

export type PromocaoAdmin = PromocaoEditavel & {
  id: number;
  estado: 'ativa' | 'agendada' | 'terminada';
  periodo: string;
};

const ROTULO_ESTADO = {
  ativa: { texto: 'A decorrer', classe: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  agendada: { texto: 'Agendada', classe: 'bg-sky-500/15 text-sky-600 dark:text-sky-400' },
  terminada: { texto: 'Terminada (já não aparece)', classe: 'bg-muted text-muted-foreground' },
};

/** A página /promocoes vista pelo admin: todas as promoções, com edição. */
export function GestaoPromocoes({ promocoes }: { promocoes: PromocaoAdmin[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [aEditar, setAEditar] = useState<number | 'nova' | null>(null);
  const [aApagar, iniciar] = useTransition();

  const apagar = (id: number) =>
    iniciar(async () => {
      const r = await apagarPromocao(id);
      if (!r.success) {
        toast({ title: 'Não foi possível apagar', description: r.error, variant: 'destructive' });
        return;
      }
      toast({ title: 'Promoção apagada', variant: 'success' });
      router.refresh();
    });

  return (
    <div className="space-y-4">
      {aEditar === 'nova' ? (
        <EditorPromocao aoTerminar={() => setAEditar(null)} />
      ) : (
        <Button onClick={() => setAEditar('nova')}>
          <Plus className="h-4 w-4" /> Nova promoção
        </Button>
      )}

      {promocoes.length === 0 && <p className="text-sm text-muted-foreground">Ainda não há promoções.</p>}

      {promocoes.map((p) =>
        aEditar === p.id ? (
          <EditorPromocao key={p.id} inicial={p} aoTerminar={() => setAEditar(null)} />
        ) : (
          <article key={p.id} className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROTULO_ESTADO[p.estado].classe}`}>
                {ROTULO_ESTADO[p.estado].texto}
              </span>
              <span className="text-xs text-muted-foreground">{p.periodo}</span>
              <div className="ml-auto flex gap-1">
                <Button variant="outline" size="sm" onClick={() => setAEditar(p.id)}>
                  <Pencil className="h-4 w-4" /> Editar
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" disabled={aApagar}>
                      <Trash2 className="h-4 w-4" /> Apagar
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Apagar esta promoção?</AlertDialogTitle>
                      <AlertDialogDescription>
                        &quot;{p.titulo}&quot; deixa de existir. Não dá para desfazer.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => apagar(p.id)}>Apagar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
            <h2 className="mb-2 text-xl font-bold">{p.titulo}</h2>
            <BlocosPromocao blocos={p.conteudo} />
          </article>
        ),
      )}
    </div>
  );
}
