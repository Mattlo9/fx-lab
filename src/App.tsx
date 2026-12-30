import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ChallengePanel } from '@/components/challenge/ChallengePanel';
import { CartesianPlane } from '@/components/graph/CartesianPlane';
import { DomainRangeCard } from '@/components/inspector/DomainRangeCard';
import { EquationCard } from '@/components/inspector/EquationCard';
import { FunctionSelector } from '@/components/inspector/FunctionSelector';
import { ParametersPanel } from '@/components/inspector/ParametersPanel';
import { WitnessPointsTable } from '@/components/inspector/WitnessPointsTable';
import { NavVariantSwitcher } from '@/components/layout/NavVariantSwitcher';
import {
  readInitialNavVariant,
  readNavVariantFromHash,
  saveNavVariant,
  type NavVariantId,
} from '@/components/layout/navVariants';
import { TopBar } from '@/components/layout/TopBar';
import { exportGraphAsPng, exportGraphAsSvg } from '@/lib/exportGraph';
import {
  BASE_FUNCTIONS,
  describeTransformations,
  formatEquationLatex,
  getWitnessPoints,
} from '@/math';
import { useLabState } from '@/state/useLabState';

export default function App() {
  const lab = useLabState();
  const plotSvgRef = useRef<SVGSVGElement | null>(null);
  const [navVariant, setNavVariant] = useState<NavVariantId>(readInitialNavVariant);

  const handleSelectNavVariant = useCallback((next: NavVariantId) => {
    setNavVariant(next);
    saveNavVariant(next);
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const fromHash = readNavVariantFromHash(window.location.hash);
      if (fromHash) {
        setNavVariant(fromHash);
        saveNavVariant(fromHash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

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

  const targetChallenge = useMemo(() => {
    if (lab.mode !== 'challenge') return null;
    return {
      fn: lab.activeChallenge.fn,
      params: lab.activeChallenge.target,
      matched: lab.challengeResult.matched,
    };
  }, [lab.mode, lab.activeChallenge, lab.challengeResult.matched]);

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

  const buildExportOptions = useCallback(
    () => ({
      theme: lab.theme,
      titleText: formatEquationLatex(lab.fn, lab.params, {
        colorCoded: false,
        piMode: lab.isPiMode,
      }),
      subtitleText: describeTransformations(lab.fn, lab.params, { piMode: lab.isPiMode }),
    }),
    [lab.theme, lab.fn, lab.params, lab.isPiMode],
  );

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

  const isChallengeMode = lab.mode === 'challenge';
  const lockA = isChallengeMode && lab.challengeLevel === 1;
  const hideAdvanced = isChallengeMode && lab.challengeLevel < 3;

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
          variant={navVariant}
          mode={lab.mode}
          theme={lab.theme}
          fn={lab.fn}
          params={lab.params}
          colorCoded={lab.colorCoded}
          piMode={lab.isPiMode}
          advancedMode={lab.advancedMode}
          challengeLevel={lab.challengeLevel}
          challengeStreak={lab.challengeProgress.streak}
          onSelectMode={lab.setMode}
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
              params={lab.params}
              showGhost={lab.showGhost}
              colorCoded={lab.colorCoded}
              piMode={lab.isPiMode}
              isSinFn={lab.fn === 'sin'}
              showSteps={lab.showSteps}
              witnessRows={witnessRows}
              hoveredWitnessIndex={lab.hoveredWitnessIndex}
              targetChallenge={targetChallenge}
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

          {/* Right: Compact Inspector Panel */}
          <aside
            aria-label="Inspector de transformaciones"
            className="lg:col-span-5 xl:col-span-4 min-h-0 flex flex-col gap-2.5 lg:overflow-y-auto"
          >
            {isChallengeMode && (
              <ChallengePanel
                level={lab.challengeLevel}
                challenge={lab.activeChallenge}
                matched={lab.challengeResult.matched}
                hintStage={lab.hintStage}
                progress={lab.challengeProgress}
                onSelectLevel={lab.setChallengeLevel}
                onRevealHint={lab.revealNextHint}
                onNextChallenge={lab.nextChallenge}
                onRandomChallenge={lab.newRandomChallenge}
              />
            )}

            <EquationCard
              fn={lab.fn}
              params={lab.params}
              colorCoded={lab.colorCoded}
              theme={lab.theme}
              piMode={lab.isPiMode}
              onToggleColorCoded={lab.toggleColorCoded}
            />

            <div className="rounded-xl border border-hairline bg-surface p-3 flex flex-col gap-2.5">
              <FunctionSelector
                value={lab.fn}
                onChange={lab.setFn}
                functions={BASE_FUNCTIONS}
              />

              <div className="border-t border-hairline pt-2.5">
                <ParametersPanel
                  params={lab.params}
                  isAtDefaultParams={lab.isAtDefaultParams}
                  colorCoded={lab.colorCoded}
                  piMode={lab.isPiMode}
                  advancedMode={lab.advancedMode}
                  lockA={lockA}
                  hideAdvanced={hideAdvanced}
                  onChangeParam={lab.setParam}
                  onToggleAdvancedMode={lab.toggleAdvancedMode}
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

              {!isChallengeMode && (
                <WitnessPointsTable
                  params={lab.params}
                  rows={witnessRows}
                  colorCoded={lab.colorCoded}
                  advancedMode={lab.advancedMode}
                  hoveredIndex={lab.hoveredWitnessIndex}
                  onHoverIndex={lab.setHoveredWitnessIndex}
                />
              )}
            </div>
          </aside>
        </main>

        <NavVariantSwitcher value={navVariant} onChange={handleSelectNavVariant} />
      </div>
    </TooltipProvider>
  );
}
