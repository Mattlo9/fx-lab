import { useCallback, useMemo, useRef } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CartesianPlane } from '@/components/graph/CartesianPlane';
import { InspectorPanel } from '@/components/inspector/InspectorPanel';
import { TopBar } from '@/components/layout/TopBar';
import { exportGraphAsPng, exportGraphAsSvg } from '@/lib/exportGraph';
import {
  customSpecToPlainUnicode,
  describeTransformations,
  formatEquationPlainUnicode,
  getCustomWitnessPoints,
  getWitnessPoints,
  isClose,
  isTrigFn,
  isZero,
} from '@/math';
import { useLabState } from '@/state/useLabState';

export default function App() {
  const lab = useLabState();
  const plotSvgRef = useRef<SVGSVGElement | null>(null);

  const handleDragAnchor = useCallback(
    (h: number, k: number) => {
      lab.setParamsPartial({ h, k });
    },
    [lab.setParamsPartial],
  );

  const customSpec = lab.parsedCustom.ok ? lab.parsedCustom.spec : null;

  const witnessRows = useMemo(
    () =>
      lab.fn === 'custom'
        ? customSpec
          ? getCustomWitnessPoints(customSpec, lab.params)
          : []
        : getWitnessPoints(lab.fn, lab.params, lab.isPiMode),
    [lab.fn, lab.params, lab.isPiMode, customSpec],
  );

  const handleCopyShareUrl = useCallback(async () => {
    const shareUrl = lab.getShareUrl();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [lab.getShareUrl]);

  const buildExportOptions = useCallback(() => {
    const isIdentity =
      isClose(lab.params.a, 1) &&
      isClose(lab.params.b, 1) &&
      isZero(lab.params.h) &&
      isZero(lab.params.k);
    const baseUnicode = formatEquationPlainUnicode(lab.fn, lab.params, {
      piMode: lab.isPiMode,
      form: lab.equationForm,
      customSpec,
    });
    const titleText =
      lab.fn === 'custom' && customSpec && !isIdentity
        ? `${baseUnicode} con f(x) = ${customSpecToPlainUnicode(customSpec)}`
        : baseUnicode;
    return {
      theme: lab.theme,
      titleText,
      subtitleText: describeTransformations(lab.fn, lab.params, {
        piMode: lab.isPiMode,
        customSpec,
      }),
    };
  }, [lab.theme, lab.fn, lab.params, lab.isPiMode, lab.equationForm, customSpec]);

  const handleExportPng = useCallback(async () => {
    if (!plotSvgRef.current) return;
    await exportGraphAsPng(
      plotSvgRef.current,
      buildExportOptions(),
      `fx-lab-${lab.fn}-3x.png`,
      3,
    );
  }, [buildExportOptions, lab.fn]);

  const handleExportSvg = useCallback(() => {
    if (!plotSvgRef.current) return;
    exportGraphAsSvg(plotSvgRef.current, buildExportOptions(), `fx-lab-${lab.fn}.svg`);
  }, [buildExportOptions, lab.fn]);

  const showFormToggle = lab.advancedMode || !isClose(lab.params.b, 1);

  return (
    <TooltipProvider delayDuration={180}>
      <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col bg-canvas text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:border focus:border-hairline focus:bg-elevated focus:px-3 focus:py-1.5 focus:caption-3 focus:text-ink"
        >
          Saltar al contenido
        </a>

        <TopBar
          theme={lab.theme}
          fn={lab.fn}
          onToggleTheme={lab.toggleTheme}
          onCopyShareUrl={handleCopyShareUrl}
          onExportPng={handleExportPng}
          onExportSvg={handleExportSvg}
        />

        <main
          id="main-content"
          className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5 p-3 sm:p-4"
        >
          {/* Left: Interactive Cartesian Plane */}
          <div className="lg:col-span-7 xl:col-span-8 min-h-0 flex flex-col">
            <CartesianPlane
              fn={lab.fn}
              customSpec={customSpec}
              params={lab.params}
              showGhost={lab.showGhost}
              colorCoded={lab.colorCoded}
              piMode={lab.isPiMode}
              isTrigFn={isTrigFn(lab.fn)}
              showSteps={lab.showSteps}
              witnessRows={witnessRows}
              hoveredWitnessIndex={lab.hoveredWitnessIndex}
              viewport={lab.viewport}
              isAtDefaultViewport={lab.isAtDefaultViewport}
              svgRefExternal={plotSvgRef}
              onDragAnchor={handleDragAnchor}
              onZoom={lab.zoomViewport}
              onPan={lab.panViewport}
              onResetViewport={lab.resetViewport}
              onToggleGhost={lab.toggleGhost}
              onTogglePiAxis={lab.togglePiAxis}
              onToggleSteps={lab.toggleSteps}
            />
          </div>

          {/* Right: Tabbed Flow Inspector Panel */}
          <aside
            aria-label="Inspector de transformaciones"
            className="lg:col-span-5 xl:col-span-4 min-h-0 flex flex-col"
          >
            <InspectorPanel
              fn={lab.fn}
              customExpr={lab.customExpr}
              parsedCustom={lab.parsedCustom}
              customSpec={customSpec}
              params={lab.params}
              colorCoded={lab.colorCoded}
              theme={lab.theme}
              piAxisEnabled={lab.piAxisEnabled}
              piMode={lab.isPiMode}
              advancedMode={lab.advancedMode}
              equationForm={lab.equationForm}
              showFormToggle={showFormToggle}
              isAtDefaultParams={lab.isAtDefaultParams}
              witnessRows={witnessRows}
              hoveredWitnessIndex={lab.hoveredWitnessIndex}
              onChangeFn={lab.setFn}
              onChangeCustomExpr={lab.setCustomExpr}
              onApplyDetectedFamily={lab.applyDetectedFamily}
              onChangeParam={lab.setParam}
              onChangeExpandedC={lab.setExpandedC}
              onChangeEquationForm={lab.setEquationForm}
              onToggleColorCoded={lab.toggleColorCoded}
              onToggleAdvancedMode={lab.toggleAdvancedMode}
              onResetParams={lab.resetParams}
              onHoverWitnessIndex={lab.setHoveredWitnessIndex}
            />
          </aside>
        </main>
      </div>
    </TooltipProvider>
  );
}
