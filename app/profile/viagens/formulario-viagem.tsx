'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plane, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useLocale } from '@/components/locale-provider';
import { cancelarViagem, guardarViagem } from './acoes';

const TEXT = {
  pt: {
    destino: 'Destino',
    escolher: 'Escolha o destino',
    fora: 'Fora de Portugal',
    partida: 'Partida',
    regresso: 'Regresso',
    guardar: 'Guardar viagem',
    alterar: 'Guardar alterações',
    cancelar: 'Cancelar viagem',
    guardada: 'Viagem guardada',
    cancelada: 'Viagem cancelada',
    erro: 'Não foi possível guardar',
  },
  en: {
    destino: 'Destination',
    escolher: 'Choose the destination',
    fora: 'Outside Portugal',
    partida: 'Departure',
    regresso: 'Return',
    guardar: 'Save trip',
    alterar: 'Save changes',
    cancelar: 'Cancel trip',
    guardada: 'Trip saved',
    cancelada: 'Trip cancelled',
    erro: 'Could not save',
  },
} as const;

export type ViagemFormulario = { id: number; destino: string; inicio: string; fim: string };

export function FormularioViagem({
  distritos,
  inicial,
  hoje,
}: {
  distritos: { id: number; nome: string }[];
  inicial: ViagemFormulario | null;
  hoje: string;
}) {
  const locale = useLocale();
  const t = TEXT[locale];
  const router = useRouter();
  const { toast } = useToast();
  const [aGuardar, iniciar] = useTransition();
  const [destino, setDestino] = useState(inicial?.destino ?? '');
  const [inicio, setInicio] = useState(inicial?.inicio ?? hoje);
  const [fim, setFim] = useState(inicial?.fim ?? hoje);

  const guardar = () =>
    iniciar(async () => {
      const r = await guardarViagem({ id: inicial?.id, destino, inicio, fim });
      if (!r.success) {
        toast({ title: t.erro, description: r.error, variant: 'destructive' });
        return;
      }
      toast({ title: t.guardada, variant: 'success' });
      router.refresh();
    });

  const cancelar = () =>
    iniciar(async () => {
      if (!inicial) return;
      const r = await cancelarViagem(inicial.id);
      if (!r.success) {
        toast({ title: t.erro, description: r.error, variant: 'destructive' });
        return;
      }
      toast({ title: t.cancelada, variant: 'success' });
      setDestino('');
      setInicio(hoje);
      setFim(hoje);
      router.refresh();
    });

  return (
    <div className="space-y-4">
      <label className="block space-y-1 text-sm">
        <span className="font-medium">{t.destino}</span>
        <select
          value={destino}
          onChange={(e) => setDestino(e.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="" disabled>
            {t.escolher}
          </option>
          <option value="fora">{t.fora}</option>
          {distritos.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.nome}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1 text-sm">
          <span className="font-medium">{t.partida}</span>
          <Input
            type="date"
            // A decorrer: a partida original fica válida.
            min={inicial && inicial.inicio < hoje ? inicial.inicio : hoje}
            value={inicio}
            onChange={(e) => setInicio(e.target.value)}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{t.regresso}</span>
          <Input type="date" min={inicio || hoje} value={fim} onChange={(e) => setFim(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={guardar} disabled={aGuardar || !destino}>
          {aGuardar ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plane className="h-4 w-4" />}
          {inicial ? t.alterar : t.guardar}
        </Button>
        {inicial && (
          <Button variant="outline" onClick={cancelar} disabled={aGuardar}>
            <Trash2 className="h-4 w-4" />
            {t.cancelar}
          </Button>
        )}
      </div>
    </div>
  );
}
