'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useLocale } from '@/components/locale-provider';
import { cn } from '@/lib/utils';
import { guardarDisponibilidade } from './acoes';

const DIAS = {
  pt: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
} as const;

const TEXT = {
  pt: {
    dias: 'Dias',
    horas: 'Horário',
    diaInteiro: 'Dia inteiro',
    das: 'Das',
    as: 'às',
    madrugada: 'Pode passar da meia-noite (por exemplo, das 22:00 às 04:00).',
    guardar: 'Guardar',
    apagar: 'Deixar de usar',
    guardado: 'Disponibilidade guardada',
    apagado: 'Disponibilidade apagada',
    erro: 'Não foi possível guardar',
  },
  en: {
    dias: 'Days',
    horas: 'Hours',
    diaInteiro: 'All day',
    das: 'From',
    as: 'to',
    madrugada: 'It can go past midnight (for example, 22:00 to 04:00).',
    guardar: 'Save',
    apagar: 'Stop using',
    guardado: 'Availability saved',
    apagado: 'Availability removed',
    erro: 'Could not save',
  },
} as const;

export function FormularioDisponibilidade({
  inicial,
}: {
  inicial: { days: string[]; hours: { start: string; end: string } } | null;
}) {
  const locale = useLocale();
  const t = TEXT[locale];
  const router = useRouter();
  const { toast } = useToast();
  const [aGuardar, iniciar] = useTransition();
  const [dias, setDias] = useState<string[]>(inicial?.days ?? []);
  const [inicio, setInicio] = useState(inicial?.hours.start ?? '10:00');
  const [fim, setFim] = useState(inicial?.hours.end ?? '22:00');
  const [diaInteiro, setDiaInteiro] = useState(inicial ? inicial.hours.start === inicial.hours.end : false);

  const alternar = (d: string) => setDias((atual) => (atual.includes(d) ? atual.filter((x) => x !== d) : [...atual, d]));

  const enviar = (apagar: boolean) =>
    iniciar(async () => {
      const r = await guardarDisponibilidade(
        apagar ? null : { dias, inicio: diaInteiro ? '00:00' : inicio, fim: diaInteiro ? '00:00' : fim },
      );
      if (!r.success) {
        toast({ title: t.erro, description: r.error, variant: 'destructive' });
        return;
      }
      toast({ title: apagar ? t.apagado : t.guardado, variant: 'success' });
      if (apagar) setDias([]);
      router.refresh();
    });

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm font-medium">{t.dias}</p>
        <div className="flex flex-wrap gap-2">
          {DIAS[locale].map((nome, i) => {
            const valor = String(i + 1);
            const ativo = dias.includes(valor);
            return (
              <button
                key={valor}
                type="button"
                aria-pressed={ativo}
                onClick={() => alternar(valor)}
                className={cn(
                  'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                  ativo ? 'border-rose-600 bg-rose-600 text-white' : 'border-input bg-background hover:border-rose-400',
                )}
              >
                {nome}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{t.horas}</p>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={diaInteiro}
            onChange={(e) => setDiaInteiro(e.target.checked)}
            className="h-4 w-4 accent-rose-600"
          />
          {t.diaInteiro}
        </label>
        {!diaInteiro && (
          <>
            <div className="flex items-center gap-2 text-sm">
              <span>{t.das}</span>
              <Input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} className="w-32" />
              <span>{t.as}</span>
              <Input type="time" value={fim} onChange={(e) => setFim(e.target.value)} className="w-32" />
            </div>
            <p className="text-xs text-muted-foreground">{t.madrugada}</p>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => enviar(false)} disabled={aGuardar}>
          {aGuardar && <Loader2 className="h-4 w-4 animate-spin" />}
          {t.guardar}
        </Button>
        {inicial && (
          <Button variant="outline" onClick={() => enviar(true)} disabled={aGuardar}>
            {t.apagar}
          </Button>
        )}
      </div>
    </div>
  );
}
