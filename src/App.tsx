import { useCallback, useMemo } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CartesianPlane } from '@/components/graph/CartesianPlane';
import { DomainRangeCard } from '@/components/inspector/DomainRangeCard';
import { EquationCard } from '@/components/inspector/EquationCard';
import { FunctionSelector } from '@/components/inspector/FunctionSelector';
import { ParametersPanel } from '@/components/inspector/ParametersPanel';
import { WitnessPointsTable } from '@/components/inspector/WitnessPointsTable';
import { TopBar } from '@/components/layout/TopBar';
import { BASE_FUNCTIONS, getWitnessPoints } from '@/math';
import { useLabState } from '@/state/useLabState';

export default function App() {
  const lab = useLabState();

  const handleDragAnchor = useCallback(
    (h: number, k: number) => {
      lab.setParamsPartial({ h, k });
    },
    [lab.setParamsPartial],
  );

  const witnessRows = useMemo(
    () => getWitnessPoints(lab.fn, lab.params, lab.isPiMode),
    [lab.fn, lab.params, lab.isPiMode],
  );

  return (
    <TooltipProvider delayDuration={180}>
      <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col bg-canvas text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:border focus:border-hairline focus:bg-elevated focus:px-3 focus:py-1.5 focus:caption-3 focus:text-ink"
        >
          Saltar al contenido
        </a>

        <TopBar theme={lab.theme} onToggleTheme={lab.toggleTheme} />

        <main
          id="main-content"
          className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5 p-3 sm:p-4"
        >
          {/* Left: Interactive Cartesian Plane */}
          <div className="lg:col-span-7 xl:col-span-8 min-h-0 flex flex-col">
            <CartesianPlane
              fn={lab.fn}
              params={lab.params}
              showGhost={lab.showGhost}
              colorCoded={lab.colorCoded}
              piMode={lab.isPiMode}
              isSinFn={lab.fn === 'sin'}
              witnessRows={witnessRows}
              hoveredWitnessIndex={lab.hoveredWitnessIndex}
              viewport={lab.viewport}
              isAtDefaultViewport={lab.isAtDefaultViewport}
              onDragAnchor={handleDragAnchor}
              onZoom={lab.zoomViewport}
              onPan={lab.panViewport}
              onResetViewport={lab.resetViewport}
              onToggleGhost={lab.toggleGhost}
              onTogglePiAxis={lab.togglePiAxis}
            />
          </div>

          {/* Right: Compact Inspector Panel */}
          <aside
            aria-label="Inspector de transformaciones"
            className="lg:col-span-5 xl:col-span-4 min-h-0 flex flex-col gap-3 lg:overflow-y-auto"
          >
            <EquationCard
              fn={lab.fn}
              params={lab.params}
              colorCoded={lab.colorCoded}
              theme={lab.theme}
              piMode={lab.isPiMode}
              onToggleColorCoded={lab.toggleColorCoded}
            />

            <div className="rounded-xl border border-hairline bg-surface p-3.5 flex flex-col gap-3.5">
              <FunctionSelector
                value={lab.fn}
                onChange={lab.setFn}
                functions={BASE_FUNCTIONS}
              />

              <div className="border-t border-hairline pt-3">
                <ParametersPanel
                  params={lab.params}
                  isAtDefaultParams={lab.isAtDefaultParams}
                  colorCoded={lab.colorCoded}
                  piMode={lab.isPiMode}
                  onChangeParam={lab.setParam}
                  onReset={lab.resetParams}
                />
              </div>

              <DomainRangeCard
                fn={lab.fn}
                params={lab.params}
                colorCoded={lab.colorCoded}
                theme={lab.theme}
                piMode={lab.isPiMode}
              />

              <WitnessPointsTable
                params={lab.params}
                rows={witnessRows}
                colorCoded={lab.colorCoded}
                hoveredIndex={lab.hoveredWitnessIndex}
                onHoverIndex={lab.setHoveredWitnessIndex}
              />
            </div>
          </aside>
        </main>
      </div>
    </TooltipProvider>
  );
}
