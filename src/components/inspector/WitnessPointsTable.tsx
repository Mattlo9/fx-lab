import { ArrowRight } from '@phosphor-icons/react';
import { isClose, isZero, type TransformParams, type WitnessPointRow } from '@/math';

export interface WitnessPointsTableProps {
  params: TransformParams;
  rows: WitnessPointRow[];
  colorCoded: boolean;
  advancedMode: boolean;
  hoveredIndex: number | null;
  onHoverIndex: (index: number | null) => void;
}

export function WitnessPointsTable({
  params,
  rows,
  colorCoded,
  advancedMode,
  hoveredIndex,
  onHoverIndex,
}: WitnessPointsTableProps) {
  const showB = advancedMode || !isClose(params.b, 1);

  const xHighlightClass = !colorCoded
    ? 'text-ink'
    : !isZero(params.h)
      ? 'text-param-h'
      : !isClose(params.b, 1)
        ? 'text-param-b'
        : 'text-ink';

  const yHighlightClass = !colorCoded
    ? 'text-ink'
    : !isZero(params.k)
      ? 'text-param-k'
      : !isClose(params.a, 1)
        ? 'text-param-a'
        : 'text-ink';

  return (
    <article
      aria-label={`Tabla de ${rows.length} puntos testigo`}
      data-testid="witness-points-table"
      className="rounded-lg border border-hairline bg-elevated p-2.5 flex flex-col gap-1.5"
    >
      <header className="flex items-center justify-between gap-2">
        <h2 className="title-4 text-ink">Puntos testigo</h2>
        <span className="hidden sm:inline caption-5 font-mono text-ink-muted">
          {showB ? '(x₀, y₀) → (x₀/b + h, a·y₀ + k)' : '(x₀, y₀) → (x₀ + h, a·y₀ + k)'}
        </span>
      </header>

      <div className="flex flex-col gap-1">
        {rows.map((row, index) => {
          const isActive = hoveredIndex === index;
          return (
            <button
              key={`${row.baseXLabel}-${row.baseYLabel}`}
              type="button"
              data-testid={`witness-row-${index}`}
              onMouseEnter={() => onHoverIndex(index)}
              onMouseLeave={() => onHoverIndex(null)}
              onFocus={() => onHoverIndex(index)}
              onBlur={() => onHoverIndex(null)}
              className={`grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md border px-2.5 py-1 font-mono caption-4 tabular-nums transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer ${
                isActive
                  ? 'border-hairline bg-hover text-ink'
                  : 'border-transparent bg-surface/60 text-ink-muted hover:border-hairline hover:bg-hover'
              }`}
            >
              <span className="text-left">
                ({row.baseXLabel}, {row.baseYLabel})
              </span>

              <ArrowRight
                size={12}
                aria-hidden="true"
                className={`justify-self-center ${isActive ? 'text-ink' : 'text-ink-muted/70'}`}
              />

              {row.transformed ? (
                <span className="text-right text-ink-muted">
                  (<span className={`font-semibold ${xHighlightClass}`}>{row.transformedXLabel}</span>
                  ,{' '}
                  <span className={`font-semibold ${yHighlightClass}`}>{row.transformedYLabel}</span>)
                </span>
              ) : (
                <span className="text-right caption-5 text-ink-muted">Indefinido</span>
              )}
            </button>
          );
        })}
      </div>
    </article>
  );
}
