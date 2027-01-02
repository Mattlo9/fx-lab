import { Badge } from '@/components/ui/badge';
import { MathKatex } from '@/components/ui/MathKatex';
import {
  PARAM_COLORS_DARK,
  PARAM_COLORS_LIGHT,
  computeDomainRange,
  estimateCustomDomainRange,
  type BaseFnId,
  type ParsedCustomFunction,
  type ThemeMode,
  type TransformParams,
} from '@/math';

export interface DomainRangeCardProps {
  fn: BaseFnId;
  customSpec?: ParsedCustomFunction | null;
  params: TransformParams;
  colorCoded: boolean;
  theme: ThemeMode;
  piMode: boolean;
  variant?: 'compact' | 'spacious';
}

export function DomainRangeCard({
  fn,
  customSpec = null,
  params,
  colorCoded,
  theme,
  piMode,
  variant = 'compact',
}: DomainRangeCardProps) {
  const colors = theme === 'dark' ? PARAM_COLORS_DARK : PARAM_COLORS_LIGHT;
  const domRan =
    fn === 'custom'
      ? customSpec
        ? estimateCustomDomainRange(customSpec, params)
        : { domainLatex: '\\emptyset', rangeLatex: '\\emptyset', isEmpty: true, isConstant: false }
      : computeDomainRange(fn, params, { colorCoded, colors, piMode });

  const statusBadge = domRan.isEmpty ? (
    <Badge variant="a">Sin dominio</Badge>
  ) : domRan.isConstant ? (
    <Badge variant="neutral">Constante</Badge>
  ) : null;

  if (variant === 'spacious') {
    return (
      <article
        aria-label="Dominio y rango"
        data-testid="domain-range-card"
        className="flex flex-col gap-2"
      >
        <header className="flex items-center justify-between gap-2">
          <h2 className="title-4 text-ink">Dominio y rango</h2>
          {statusBadge}
        </header>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-lg bg-surface p-3 flex flex-col gap-1 min-w-0">
            <span className="caption-4 text-ink-muted">Dominio</span>
            <div className="overflow-x-auto overflow-y-hidden py-0.5">
              <MathKatex
                latex={domRan.domainLatex}
                ariaLabel={`Dominio: ${domRan.domainLatex}`}
                className="text-base sm:text-lg text-ink"
              />
            </div>
          </div>
          <div className="rounded-lg bg-surface p-3 flex flex-col gap-1 min-w-0">
            <span className="caption-4 text-ink-muted">Rango</span>
            <div className="overflow-x-auto overflow-y-hidden py-0.5">
              <MathKatex
                latex={domRan.rangeLatex}
                ariaLabel={`Rango: ${domRan.rangeLatex}`}
                className="text-base sm:text-lg text-ink"
              />
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      aria-label="Dominio y rango"
      data-testid="domain-range-card"
      className="rounded-lg bg-surface px-3 py-2.5 flex flex-col gap-1.5"
    >
      {statusBadge && (
        <header className="flex items-center justify-between gap-2">
          <span className="caption-4 text-ink-muted">Dominio y rango</span>
          {statusBadge}
        </header>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="caption-4 text-ink-muted">Dominio</span>
          <div className="overflow-x-auto overflow-y-hidden py-0.5">
            <MathKatex
              latex={domRan.domainLatex}
              ariaLabel={`Dominio: ${domRan.domainLatex}`}
              className="text-sm sm:text-base text-ink"
            />
          </div>
        </div>
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="caption-4 text-ink-muted">Rango</span>
          <div className="overflow-x-auto overflow-y-hidden py-0.5">
            <MathKatex
              latex={domRan.rangeLatex}
              ariaLabel={`Rango: ${domRan.rangeLatex}`}
              className="text-sm sm:text-base text-ink"
            />
          </div>
        </div>
      </div>
    </article>
  );
}
