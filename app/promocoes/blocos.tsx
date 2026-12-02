import type { BlocoPromocao } from '@/db/schema';

/**
 * O texto de uma promoção, bloco a bloco. Só texto: nada do que o admin
 * escreve é interpretado como HTML. Numa lista, cada linha é um item.
 */
export function BlocosPromocao({ blocos }: { blocos: BlocoPromocao[] }) {
  return (
    <div className="space-y-3">
      {blocos.map((b, i) => {
        switch (b.tipo) {
          case 'h2':
            return <h2 key={i} className="text-xl font-bold">{b.texto}</h2>;
          case 'h3':
            return <h3 key={i} className="text-lg font-semibold">{b.texto}</h3>;
          case 'h4':
            return <h4 key={i} className="font-semibold">{b.texto}</h4>;
          case 'h5':
            return <h5 key={i} className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{b.texto}</h5>;
          case 'imagem':
            return (
              // eslint-disable-next-line @next/next/no-img-element -- imagem da promoção, do armazenamento do site
              <img key={i} src={b.texto} alt={b.alt ?? ''} className="w-full rounded-xl border border-border" loading="lazy" />
            );
          case 'lista':
            return (
              <ul key={i} className="list-disc space-y-1 pl-5">
                {b.texto
                  .split('\n')
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .map((l, j) => (
                    <li key={j}>{l}</li>
                  ))}
              </ul>
            );
          default:
            return (
              <p key={i} className="whitespace-pre-line leading-relaxed">
                {b.texto}
              </p>
            );
        }
      })}
    </div>
  );
}
