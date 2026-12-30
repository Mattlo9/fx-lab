import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Palette } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { MathKatex } from '@/components/ui/MathKatex';
import {
  PARAM_COLORS_DARK,
  PARAM_COLORS_LIGHT,
  describeTransformations,
  formatEquationLatex,
  type BaseFnId,
  type ThemeMode,
  type TransformParams,
} from '@/math';

export interface EquationCardProps {
  fn: BaseFnId;
  params: TransformParams;
  colorCoded: boolean;
  theme: ThemeMode;
  piMode: boolean;
  onToggleColorCoded: () => void;
}

export function EquationCard({
  fn,
  params,
  colorCoded,
  theme,
  piMode,
  onToggleColorCoded,
}: EquationCardProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  const colors = theme === 'dark' ? PARAM_COLORS_DARK : PARAM_COLORS_LIGHT;
  const equationLatex = formatEquationLatex(fn, params, {
    colorCoded,
    colors,
    piMode,
  });
  const description = describeTransformations(fn, params, { piMode });

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const plainLatex = formatEquationLatex(fn, params, { colorCoded: false, piMode });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(plainLatex);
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
      className="rounded-xl border border-hairline bg-surface p-2.5 flex flex-col gap-1.5 shrink-0"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="caption-3 text-ink-muted">Ecuación</span>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={colorCoded ? 'secondary' : 'ghost'}
            size="sm"
            aria-pressed={colorCoded}
            data-testid="toggle-color-coded"
            onClick={onToggleColorCoded}
            className="h-7 px-2 caption-4"
          >
            <Palette size={13} aria-hidden="true" />
            <span>Colores</span>
          </Button>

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
      </div>

      <div className="rounded-lg border border-hairline bg-elevated px-3.5 py-2.5 min-h-[60px] flex items-center justify-center overflow-x-auto overflow-y-hidden">
        <MathKatex
          latex={equationLatex}
          displayMode
          ariaLabel={equationLatex}
          className="text-xl sm:text-2xl text-ink"
        />
      </div>

      <p
        data-testid="natural-language-summary"
        className="caption-5 text-ink-muted text-center px-1 leading-snug"
      >
        {description}
      </p>
    </section>
  );
}
