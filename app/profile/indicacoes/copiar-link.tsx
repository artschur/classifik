'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** O link de indicação com um botão para copiar. */
export function CopiarLink({ link, copiar, copiado }: { link: string; copiar: string; copiado: string }) {
  const [feito, setFeito] = useState(false);
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input
        readOnly
        value={link}
        onFocus={(e) => e.currentTarget.select()}
        className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setFeito(true);
            setTimeout(() => setFeito(false), 2000);
          } catch {
            // Sem acesso à área de transferência: o campo fica selecionável.
          }
        }}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
      >
        {feito ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {feito ? copiado : copiar}
      </button>
    </div>
  );
}
