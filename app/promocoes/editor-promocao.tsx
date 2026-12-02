'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { BlocoPromocao } from '@/db/schema';
import { carregarImagemPromocao, criarPromocao, editarPromocao } from './acoes';
import { BlocosPromocao } from './blocos';

const TIPOS: { valor: BlocoPromocao['tipo']; rotulo: string }[] = [
  { valor: 'h2', rotulo: 'Título (H2)' },
  { valor: 'h3', rotulo: 'Subtítulo (H3)' },
  { valor: 'h4', rotulo: 'Subtítulo (H4)' },
  { valor: 'h5', rotulo: 'Subtítulo (H5)' },
  { valor: 'p', rotulo: 'Parágrafo' },
  { valor: 'lista', rotulo: 'Lista (um item por linha)' },
  { valor: 'imagem', rotulo: 'Imagem / banner' },
];

export type PromocaoEditavel = {
  id?: number;
  titulo: string;
  conteudo: BlocoPromocao[];
  /** aaaa-mm-dd */
  inicio: string;
  duracaoDias: number;
};

function hoje() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
}

/**
 * Editor de uma promoção para o admin: título, blocos de texto (H2 a H5,
 * parágrafo, lista) que se juntam, reordenam e apagam, data de início e
 * duração. Mostra a pré-visualização como as anunciantes a vão ver.
 */
export function EditorPromocao({
  inicial,
  aoTerminar,
}: {
  inicial?: PromocaoEditavel;
  aoTerminar: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [aGuardar, iniciar] = useTransition();
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '');
  const [blocos, setBlocos] = useState<BlocoPromocao[]>(
    inicial?.conteudo.length ? inicial.conteudo : [{ tipo: 'p', texto: '' }],
  );
  const [inicio, setInicio] = useState(inicial?.inicio ?? hoje());
  const [duracao, setDuracao] = useState(String(inicial?.duracaoDias ?? 7));

  const mudar = (i: number, bloco: Partial<BlocoPromocao>) =>
    setBlocos((atual) => atual.map((b, j) => (j === i ? { ...b, ...bloco } : b)));
  const mover = (i: number, d: -1 | 1) =>
    setBlocos((atual) => {
      const j = i + d;
      if (j < 0 || j >= atual.length) return atual;
      const copia = [...atual];
      [copia[i], copia[j]] = [copia[j], copia[i]];
      return copia;
    });

  const guardar = () =>
    iniciar(async () => {
      const dados = { titulo, conteudo: blocos, inicio, duracaoDias: Number(duracao) };
      const r = inicial?.id ? await editarPromocao(inicial.id, dados) : await criarPromocao(dados);
      if (!r.success) {
        toast({ title: 'Não foi possível guardar', description: r.error, variant: 'destructive' });
        return;
      }
      toast({ title: 'Promoção guardada', variant: 'success' });
      router.refresh();
      aoTerminar();
    });

  return (
    <div className="space-y-4 rounded-2xl border border-rose-500/40 bg-card p-4 sm:p-6">
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_120px]">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Título</span>
          <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Início</span>
          <Input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Duração (dias)</span>
          <Input type="number" min={1} max={365} value={duracao} onChange={(e) => setDuracao(e.target.value)} />
        </label>
      </div>

      <div className="space-y-3">
        {blocos.map((b, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={b.tipo}
                onChange={(e) => mudar(i, { tipo: e.target.value as BlocoPromocao['tipo'] })}
                className="h-9 rounded-md border border-input bg-background px-2 text-sm"
              >
                {TIPOS.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.rotulo}
                  </option>
                ))}
              </select>
              <div className="ml-auto flex gap-1">
                <Button type="button" variant="ghost" size="icon" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir">
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => mover(i, 1)}
                  disabled={i === blocos.length - 1}
                  aria-label="Descer"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setBlocos((atual) => atual.filter((_, j) => j !== i))}
                  disabled={blocos.length === 1}
                  aria-label="Apagar bloco"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {b.tipo === 'imagem' ? (
              <BlocoImagem
                url={b.texto}
                alt={b.alt ?? ''}
                aoMudar={(texto, alt) => mudar(i, { texto, alt })}
              />
            ) : b.tipo === 'p' || b.tipo === 'lista' ? (
              <Textarea value={b.texto} onChange={(e) => mudar(i, { texto: e.target.value })} rows={b.tipo === 'p' ? 4 : 3} />
            ) : (
              <Input value={b.texto} onChange={(e) => mudar(i, { texto: e.target.value })} />
            )}
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setBlocos((atual) => [...atual, { tipo: 'p', texto: '' }])}>
          <Plus className="h-4 w-4" /> Juntar bloco
        </Button>
      </div>

      <div className="rounded-xl bg-muted/40 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pré-visualização</p>
        {titulo && <p className="mb-2 text-lg font-bold">{titulo}</p>}
        <BlocosPromocao blocos={blocos.filter((b) => b.texto.trim())} />
      </div>

      <div className="flex gap-2">
        <Button type="button" onClick={guardar} disabled={aGuardar}>
          {aGuardar && <Loader2 className="h-4 w-4 animate-spin" />}
          Guardar
        </Button>
        <Button type="button" variant="ghost" onClick={aoTerminar} disabled={aGuardar}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}

/** Um bloco de imagem: carregar o ficheiro (até 10 MB) e escrever a descrição. */
function BlocoImagem({
  url,
  alt,
  aoMudar,
}: {
  url: string;
  alt: string;
  aoMudar: (url: string, alt: string) => void;
}) {
  const { toast } = useToast();
  const [aCarregar, setACarregar] = useState(false);
  return (
    <div className="space-y-2">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element -- pré-visualização no editor
        <img src={url} alt={alt} className="max-h-64 w-full rounded-lg border border-border object-contain" />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input px-3 py-2 text-sm hover:bg-muted">
          {aCarregar && <Loader2 className="h-4 w-4 animate-spin" />}
          {url ? 'Trocar imagem' : 'Escolher imagem'}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={aCarregar}
            onChange={async (e) => {
              const ficheiro = e.target.files?.[0];
              e.target.value = '';
              if (!ficheiro) return;
              setACarregar(true);
              const dados = new FormData();
              dados.append('imagem', ficheiro);
              const r = await carregarImagemPromocao(dados);
              setACarregar(false);
              if (!r.success) {
                toast({ title: 'Não foi possível carregar', description: r.error, variant: 'destructive' });
                return;
              }
              aoMudar(r.url, alt);
            }}
          />
        </label>
        <span className="text-xs text-muted-foreground">JPG, PNG ou WebP, até 10 MB.</span>
      </div>
      <Input
        placeholder="Descrição da imagem (para quem não a vê)"
        value={alt}
        onChange={(e) => aoMudar(url, e.target.value)}
        maxLength={200}
      />
    </div>
  );
}
