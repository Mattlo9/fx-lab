import { useCallback } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CartesianPlane } from '@/components/graph/CartesianPlane';
import { DomainRangeCard } from '@/components/inspector/DomainRangeCard';
import { EquationCard } from '@/components/inspector/EquationCard';
import { FunctionSelector } from '@/components/inspector/FunctionSelector';
import { ParametersPanel } from '@/components/inspector/ParametersPanel';
import { TopBar } from '@/components/layout/TopBar';
import { BASE_FUNCTIONS } from '@/math';
import { useLabState } from '@/state/useLabState';

const MVP_FUNCTIONS = BASE_FUNCTIONS.filter((item) => item.tier === 'mvp');

export default function App() {
  const lab = useLabState();

  const handleDragAnchor = useCallback(
    (h: number, k: number) => {
      lab.setParamsPartial({ h, k });
    },
    [lab.setParamsPartial],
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
          className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 p-3 sm:p-4"
        >
          {/* Left: Interactive Cartesian Plane */}
          <div className="lg:col-span-7 xl:col-span-8 min-h-0 flex flex-col">
            <CartesianPlane
              fn={lab.fn}
              params={lab.params}
              showGhost={lab.showGhost}
              viewport={lab.viewport}
              isAtDefaultViewport={lab.isAtDefaultViewport}
              onDragAnchor={handleDragAnchor}
              onZoom={lab.zoomViewport}
              onPan={lab.panViewport}
              onResetViewport={lab.resetViewport}
              onToggleGhost={lab.toggleGhost}
            />
          </div>

          {/* Right: Compact Inspector Panel */}
          <aside
            aria-label="Inspector de transformaciones"
            className="lg:col-span-5 xl:col-span-4 min-h-0 flex flex-col gap-3 lg:overflow-y-auto"
          >
            <EquationCard fn={lab.fn} params={lab.params} />

            <div className="rounded-xl border border-hairline bg-surface p-4 flex flex-col gap-4">
              <FunctionSelector
                value={lab.fn}
                onChange={lab.setFn}
                functions={MVP_FUNCTIONS}
              />

              <div className="border-t border-hairline pt-4">
                <ParametersPanel
                  params={lab.params}
                  isAtDefaultParams={lab.isAtDefaultParams}
                  onChangeParam={lab.setParam}
                  onReset={lab.resetParams}
                />
              </div>

              <DomainRangeCard fn={lab.fn} params={lab.params} />
            </div>
          </aside>
        </main>
      </div>
    </TooltipProvider>
  );
}
