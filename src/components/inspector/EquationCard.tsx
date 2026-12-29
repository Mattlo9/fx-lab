import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { MathKatex } from '@/components/ui/MathKatex';
import { formatEquationLatex, type BaseFnId, type TransformParams } from '@/math';

export interface EquationCardProps {
  fn: BaseFnId;
  params: TransformParams;
}

export function EquationCard({ fn, params }: EquationCardProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  const equationLatex = formatEquationLatex(fn, params, { colorCoded: false });

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(equationLatex);
      }
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1600);
    } catch {
      // Clipboard API may be unavailable in insecure contexts
    }
  };

  return (
    <section
      aria-label="Ecuación viva"
      data-testid="equation-card"
      className="rounded-xl border border-hairline bg-surface p-3.5 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="caption-3 text-ink-muted">Ecuación</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          aria-label="Copiar LaTeX de la ecuación"
          className="h-7 px-2 caption-4"
        >
          {copied ? (
            <>
              <Check size={13} weight="bold" className="text-param-k" aria-hidden="true" />
              <span className="text-param-k">Copiado</span>
            </>
          ) : (
            <>
              <Copy size={13} aria-hidden="true" />
              <span>Copiar LaTeX</span>
            </>
          )}
        </Button>
      </div>

      <div className="rounded-lg border border-hairline bg-elevated px-4 py-3 min-h-[60px] flex items-center justify-center overflow-x-auto">
        <MathKatex
          latex={equationLatex}
          displayMode
          ariaLabel={equationLatex}
          className="text-xl sm:text-2xl text-ink"
        />
      </div>
    </section>
  );
}
