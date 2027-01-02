import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Palette } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { MathKatex } from '@/components/ui/MathKatex';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  PARAM_COLORS_DARK,
  PARAM_COLORS_LIGHT,
  customSpecToLatex,
  describeTransformations,
  formatAlgebraicBridgeLatex,
  formatEquationLatex,
  isClose,
  isZero,
  type BaseFnId,
  type EquationForm,
  type ParsedCustomFunction,
  type ThemeMode,
  type TransformParams,
} from '@/math';

export interface EquationCardProps {
  fn: BaseFnId;
  customSpec?: ParsedCustomFunction | null;
  params: TransformParams;
  colorCoded: boolean;
  theme: ThemeMode;
  piMode: boolean;
  equationForm?: EquationForm;
  showFormToggle?: boolean;
  embedded?: boolean;
  onChangeEquationForm?: (form: EquationForm) => void;
  onToggleColorCoded: () => void;
}

export function EquationCard({
  fn,
  customSpec = null,
  params,
  colorCoded,
  theme,
  piMode,
  equationForm = 'factored',
  showFormToggle = false,
  embedded = false,
  onChangeEquationForm,
  onToggleColorCoded,
}: EquationCardProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  const colors = theme === 'dark' ? PARAM_COLORS_DARK : PARAM_COLORS_LIGHT;
  const equationLatex = formatEquationLatex(fn, params, {
    colorCoded,
    colors,
    piMode,
    form: equationForm,
    customSpec,
  });
  const bridgeLatex =
    showFormToggle && !isZero(params.a)
      ? formatAlgebraicBridgeLatex(params, {
          colorCoded,
          colors,
          piMode,
          form: equationForm,
        })
      : null;
  const description = describeTransformations(fn, params, { piMode, customSpec });
  const isIdentity =
    isClose(params.a, 1) &&
    isClose(params.b, 1) &&
    isZero(params.h) &&
    isZero(params.k);
  const showCustomBaseLine = fn === 'custom' && customSpec !== null && !isIdentity;
  const customBaseLatex = showCustomBaseLine ? `f(x) = ${customSpecToLatex(customSpec)}` : null;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const plainLatex = formatEquationLatex(fn, params, {
      colorCoded: false,
      piMode,
      form: equationForm,
      customSpec,
    });
    const fullLatex = customBaseLatex ? `${plainLatex}, \\quad ${customBaseLatex}` : plainLatex;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullLatex);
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
      className={
        embedded
          ? 'bg-surface border-b border-hairline px-3.5 pt-3 pb-2.5 flex flex-col gap-1.5 shrink-0'
          : 'rounded-xl border border-hairline bg-surface p-3 flex flex-col gap-1.5 shrink-0'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="caption-3 text-ink-muted">Ecuación</span>

          {showFormToggle && onChangeEquationForm && (
            <div
              role="group"
              aria-label="Forma algebraica"
              className="inline-flex items-center rounded-md border border-hairline bg-elevated p-0.5"
            >
              <Tooltip delayDuration={180}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    data-testid="form-factored"
                    aria-pressed={equationForm === 'factored'}
                    onClick={() => onChangeEquationForm('factored')}
                    className={`rounded-[5px] px-1.5 py-0.5 font-mono caption-5 leading-tight transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                      equationForm === 'factored'
                        ? 'bg-ink text-elevated font-semibold'
                        : 'text-ink-muted hover:text-ink hover:bg-hover'
                    }`}
                  >
                    b(x−h)
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Forma factorizada</TooltipContent>
              </Tooltip>

              <Tooltip delayDuration={180}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    data-testid="form-expanded"
                    aria-pressed={equationForm === 'expanded'}
                    onClick={() => onChangeEquationForm('expanded')}
                    className={`rounded-[5px] px-1.5 py-0.5 font-mono caption-5 leading-tight transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                      equationForm === 'expanded'
                        ? 'bg-ink text-elevated font-semibold'
                        : 'text-ink-muted hover:text-ink hover:bg-hover'
                    }`}
                  >
                    bx+c
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Forma expandida</TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>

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

      <div className="px-2 py-1.5 min-h-[52px] flex flex-col items-center justify-center gap-1 overflow-x-auto overflow-y-hidden">
        <MathKatex
          latex={equationLatex}
          displayMode
          ariaLabel={equationLatex}
          className="text-xl sm:text-2xl text-ink"
        />
        {customBaseLatex && (
          <div
            data-testid="custom-base-latex-line"
            className="border-t border-hairline/70 pt-1 pb-0.5 w-full flex justify-center overflow-x-auto overflow-y-hidden"
          >
            <MathKatex
              latex={customBaseLatex}
              ariaLabel={customBaseLatex}
              className="text-sm text-ink/85"
            />
          </div>
        )}
      </div>

      {bridgeLatex && (
        <div
          data-testid="algebraic-bridge"
          className="rounded-md border border-hairline/60 bg-elevated/90 px-2.5 py-1 flex items-center justify-center overflow-x-auto overflow-y-hidden"
        >
          <MathKatex
            latex={bridgeLatex}
            ariaLabel={bridgeLatex}
            className="text-sm text-ink"
          />
        </div>
      )}

      <p
        data-testid="natural-language-summary"
        className="caption-5 text-ink-muted text-center px-1 leading-snug"
      >
        {description}
      </p>
    </section>
  );
}
