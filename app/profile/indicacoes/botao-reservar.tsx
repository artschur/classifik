'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { reservarSugarDoDiaIndicacao } from './acoes';

/** "Reservar o meu Sugar do Dia": usa uma recompensa e entra na fila. */
export function BotaoReservar({
  texto,
  feito,
  feitoTexto,
  erro,
  desativado,
}: {
  texto: string;
  feito: string;
  feitoTexto: string;
  erro: string;
  desativado: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [aReservar, iniciar] = useTransition();

  return (
    <button
      type="button"
      disabled={desativado || aReservar}
      onClick={() =>
        iniciar(async () => {
          const r = await reservarSugarDoDiaIndicacao();
          if (!r.success) {
            toast({ title: erro, description: r.error, variant: 'destructive' });
            return;
          }
          toast({ title: feito, description: feitoTexto, variant: 'success' });
          router.refresh();
        })
      }
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/70 px-4 py-2.5 font-bold text-amber-700 transition hover:bg-amber-500/10 disabled:cursor-not-allowed disabled:opacity-50 dark:text-amber-300"
    >
      {aReservar ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className="h-4 w-4" />}
      {texto}
    </button>
  );
}
