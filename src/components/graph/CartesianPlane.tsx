import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Eye, EyeSlash, Minus, Plus } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DEFAULT_PARAMS,
  PI_QUARTER,
  cleanZero,
  evaluateTransformed,
  formatNumber,
  formatPiPlain,
  isZero,
  sampleFunction,
  type BaseFnId,
  type Point2D,
  type TransformParams,
  type Viewport,
  type WitnessPointRow,
} from '@/math';
import {
  anchorPositionToHK,
  computeGridSteps,
  computePiGridSteps,
  createPlotTransform,
  formatCoordPair,
  generateTicks,
  segmentsToSvgPath,
} from './graphMath';

export interface CartesianPlaneProps {
  fn: BaseFnId;
  params: TransformParams;
  showGhost: boolean;
  colorCoded: boolean;
  piMode: boolean;
  isSinFn: boolean;
  witnessRows: WitnessPointRow[];
  hoveredWitnessIndex: number | null;
  viewport: Viewport;
  isAtDefaultViewport: boolean;
  onDragAnchor: (h: number, k: number) => void;
  onZoom: (factor: number, focalPoint?: Point2D) => void;
  onPan: (dxMath: number, dyMath: number) => void;
  onResetViewport: () => void;
  onToggleGhost: () => void;
  onTogglePiAxis: () => void;
}

interface HoverInfo {
  cursor: Point2D;
  curvePoint: Point2D | null;
}

export const CartesianPlane = memo(function CartesianPlane({
  fn,
  params,
  showGhost,
  colorCoded,
  piMode,
  isSinFn,
  witnessRows,
  hoveredWitnessIndex,
  viewport,
  isAtDefaultViewport,
  onDragAnchor,
  onZoom,
  onPan,
  onResetViewport,
  onToggleGhost,
  onTogglePiAxis,
}: CartesianPlaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 640,
  });
  const [isDraggingAnchor, setIsDraggingAnchor] = useState(false);
  const [isHoveringAnchor, setIsHoveringAnchor] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  const panStartRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const transformRef = useRef<ReturnType<typeof createPlotTransform> | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) =>
          Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1
            ? prev
            : { width: Math.round(rect.width), height: Math.round(rect.height) },
        );
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const transform = useMemo(
    () => createPlotTransform(viewport, size.width, size.height),
    [viewport, size.width, size.height],
  );
  transformRef.current = transform;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const currentTransform = transformRef.current;
      if (!currentTransform) return;

      const rect = svg.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const focalPoint: Point2D = {
        x: currentTransform.pxToMathX(px),
        y: currentTransform.pxToMathY(py),
      };
      const factor = event.deltaY < 0 ? 0.88 : 1.14;
      onZoom(factor, focalPoint);
    };

    svg.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg.removeEventListener('wheel', handleWheel);
  }, [onZoom]);

  const yGridSteps = useMemo(
    () => computeGridSteps(transform.pixelsPerUnit),
    [transform.pixelsPerUnit],
  );

  const xGridSteps = useMemo(
    () => (piMode ? computePiGridSteps(transform.pixelsPerUnit) : yGridSteps),
    [piMode, transform.pixelsPerUnit, yGridSteps],
  );

  const minorXTicks = useMemo(
    () =>
      generateTicks(
        transform.visibleViewport.xMin,
        transform.visibleViewport.xMax,
        xGridSteps.minorStep,
      ),
    [transform.visibleViewport.xMin, transform.visibleViewport.xMax, xGridSteps.minorStep],
  );
  const minorYTicks = useMemo(
    () =>
      generateTicks(
        transform.visibleViewport.yMin,
        transform.visibleViewport.yMax,
        yGridSteps.minorStep,
      ),
    [transform.visibleViewport.yMin, transform.visibleViewport.yMax, yGridSteps.minorStep],
  );
  const majorXTicks = useMemo(
    () =>
      generateTicks(
        transform.visibleViewport.xMin,
        transform.visibleViewport.xMax,
        xGridSteps.majorStep,
      ),
    [transform.visibleViewport.xMin, transform.visibleViewport.xMax, xGridSteps.majorStep],
  );
  const majorYTicks = useMemo(
    () =>
      generateTicks(
        transform.visibleViewport.yMin,
        transform.visibleViewport.yMax,
        yGridSteps.majorStep,
      ),
    [transform.visibleViewport.yMin, transform.visibleViewport.yMax, yGridSteps.majorStep],
  );

  const ghostSample = useMemo(() => {
    if (!showGhost) return null;
    return sampleFunction(fn, DEFAULT_PARAMS, transform.visibleViewport, 360);
  }, [fn, showGhost, transform.visibleViewport]);

  const transformedSample = useMemo(
    () => sampleFunction(fn, params, transform.visibleViewport, 400),
    [fn, params, transform.visibleViewport],
  );

  const ghostPath = useMemo(
    () => (ghostSample ? segmentsToSvgPath(ghostSample.segments, transform) : ''),
    [ghostSample, transform],
  );

  const transformedPath = useMemo(
    () => segmentsToSvgPath(transformedSample.segments, transform),
    [transformedSample.segments, transform],
  );

  const anchor = transformedSample.anchor;

  const getPointerMathPoint = useCallback((clientX: number, clientY: number): Point2D | null => {
    const svg = svgRef.current;
    const currentTransform = transformRef.current;
    if (!svg || !currentTransform) return null;
    const rect = svg.getBoundingClientRect();
    return {
      x: currentTransform.pxToMathX(clientX - rect.left),
      y: currentTransform.pxToMathY(clientY - rect.top),
    };
  }, []);

  const handleAnchorPointerDown = useCallback((event: React.PointerEvent<SVGGElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setIsDraggingAnchor(true);
  }, []);

  const handleAnchorPointerMove = useCallback(
    (event: React.PointerEvent<SVGGElement>) => {
      if (!isDraggingAnchor) return;
      event.stopPropagation();
      const pt = getPointerMathPoint(event.clientX, event.clientY);
      if (!pt) return;
      const step = event.shiftKey ? 0.1 : 0.5;
      const snapPi = piMode && !event.shiftKey;
      const minH = snapPi ? -2 * Math.PI : -8;
      const maxH = snapPi ? 2 * Math.PI : 8;
      const next = anchorPositionToHK(fn, params, pt.x, pt.y, step, minH, maxH, -8, 8, snapPi);
      onDragAnchor(next.h, next.k);
    },
    [isDraggingAnchor, getPointerMathPoint, fn, params, piMode, onDragAnchor],
  );

  const handleAnchorPointerUp = useCallback(
    (event: React.PointerEvent<SVGGElement>) => {
      if (!isDraggingAnchor) return;
      event.stopPropagation();
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      setIsDraggingAnchor(false);
    },
    [isDraggingAnchor],
  );

  const handleAnchorKeyDown = useCallback(
    (event: React.KeyboardEvent<SVGGElement>) => {
      if (!anchor) return;
      const stepY = event.shiftKey ? 0.1 : 0.5;
      const snapPi = piMode && !event.shiftKey;
      const stepX = snapPi ? PI_QUARTER : stepY;
      let dx = 0;
      let dy = 0;

      if (event.key === 'ArrowLeft') dx = -stepX;
      else if (event.key === 'ArrowRight') dx = stepX;
      else if (event.key === 'ArrowUp') dy = stepY;
      else if (event.key === 'ArrowDown') dy = -stepY;
      else return;

      event.preventDefault();
      const minH = snapPi ? -2 * Math.PI : -8;
      const maxH = snapPi ? 2 * Math.PI : 8;
      const next = anchorPositionToHK(
        fn,
        params,
        anchor.x + dx,
        anchor.y + dy,
        stepY,
        minH,
        maxH,
        -8,
        8,
        snapPi,
      );
      onDragAnchor(next.h, next.k);
    },
    [anchor, fn, params, piMode, onDragAnchor],
  );

  const handleSvgPointerDown = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      if (event.button !== 0 || isDraggingAnchor) return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      panStartRef.current = { clientX: event.clientX, clientY: event.clientY };
      setIsPanning(true);
    },
    [isDraggingAnchor],
  );

  const handleSvgPointerMove = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      const currentTransform = transformRef.current;
      if (!currentTransform) return;

      if (isPanning && panStartRef.current) {
        const dxPx = event.clientX - panStartRef.current.clientX;
        const dyPx = event.clientY - panStartRef.current.clientY;
        panStartRef.current = { clientX: event.clientX, clientY: event.clientY };
        onPan(-dxPx / currentTransform.pixelsPerUnit, dyPx / currentTransform.pixelsPerUnit);
        return;
      }

      if (isDraggingAnchor) return;

      const cursor = getPointerMathPoint(event.clientX, event.clientY);
      if (!cursor) return;

      const yVal = evaluateTransformed(fn, params, cursor.x);
      let curvePoint: Point2D | null = null;
      if (yVal !== null && Number.isFinite(yVal)) {
        const vis = currentTransform.visibleViewport;
        if (yVal >= vis.yMin && yVal <= vis.yMax) {
          curvePoint = { x: cleanZero(cursor.x), y: yVal };
        }
      }
      setHoverInfo({ cursor, curvePoint });
    },
    [isPanning, isDraggingAnchor, onPan, getPointerMathPoint, fn, params],
  );

  const handleSvgPointerUp = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      if (!isPanning) return;
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      panStartRef.current = null;
      setIsPanning(false);
    },
    [isPanning],
  );

  const handleSvgPointerLeave = useCallback(() => {
    if (!isPanning) {
      setHoverInfo(null);
    }
  }, [isPanning]);

  const originPxX = transform.mathToPxX(0);
  const originPxY = transform.mathToPxY(0);
  const xLabelBaselineY = Math.min(Math.max(originPxY + 16, 18), transform.height - 10);
  const yLabelAnchorX = Math.min(Math.max(originPxX - 8, 28), transform.width - 10);

  // Anchor coordinates & color coding
  const anchorPx = anchor
    ? { x: transform.mathToPxX(anchor.x), y: transform.mathToPxY(anchor.y) }
    : null;
  const anchorInView =
    anchorPx !== null &&
    anchorPx.x >= -12 &&
    anchorPx.x <= transform.width + 12 &&
    anchorPx.y >= -12 &&
    anchorPx.y <= transform.height + 12;

  const anchorXText = anchor ? (piMode ? formatPiPlain(anchor.x) : formatNumber(anchor.x)) : '';
  const anchorYText = anchor ? formatNumber(anchor.y) : '';
  const anchorCoordText = anchor ? `(${anchorXText}, ${anchorYText})` : '';
  const anchorXIsH = !(fn === 'log2' && !isZero(params.a));
  const anchorYIsK = !(fn === 'exp' && !isZero(params.a));
  const anchorColorX = colorCoded && anchorXIsH ? 'var(--param-h)' : 'var(--ink-primary)';
  const anchorColorY = colorCoded && anchorYIsK ? 'var(--param-k)' : 'var(--ink-primary)';

  const tooltipWidth = Math.max(66, anchorCoordText.length * 7.6 + 16);
  const tooltipHeight = 24;
  const tooltipPos = anchorPx
    ? {
        x:
          anchorPx.x + 14 + tooltipWidth > transform.width - 10
            ? Math.max(8, anchorPx.x - 14 - tooltipWidth)
            : Math.max(8, anchorPx.x + 14),
        y:
          anchorPx.y - tooltipHeight - 8 < 48
            ? Math.min(transform.height - tooltipHeight - 8, anchorPx.y + 12)
            : anchorPx.y - tooltipHeight - 8,
      }
    : null;

  const hasVerticalAsymptote = transformedSample.asymptotes.some((a) => a.axis === 'x');
  const hasHorizontalAsymptote = transformedSample.asymptotes.some((a) => a.axis === 'y');

  // Witness point highlight overlay
  const activeWitness =
    hoveredWitnessIndex !== null ? witnessRows[hoveredWitnessIndex] ?? null : null;

  return (
    <section
      aria-label="Plano cartesiano interactivo"
      className="relative flex flex-col aspect-square sm:aspect-auto min-h-[340px] sm:min-h-[420px] lg:min-h-0 h-full w-full rounded-xl border border-hairline bg-canvas overflow-hidden"
    >
      {/* Top-Left Legend */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-hairline bg-surface/95 px-2.5 py-1.5 backdrop-blur-xs">
        {showGhost && (
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block w-4 border-t-2 border-dashed border-ghost-curve"
              aria-hidden="true"
            />
            <span className="caption-4 text-ink-muted font-mono">f(x)</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-4 border-t-2 border-ink" aria-hidden="true" />
          <span className="caption-3 text-ink font-mono">g(x)</span>
        </div>
        {hasVerticalAsymptote && (
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-block w-4 border-t-2 border-dashed ${
                colorCoded ? 'border-param-h' : 'border-axis-line'
              }`}
              aria-hidden="true"
            />
            <span className="caption-4 text-ink-muted font-mono">x = h</span>
          </div>
        )}
        {hasHorizontalAsymptote && (
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-block w-4 border-t-2 border-dashed ${
                colorCoded ? 'border-param-k' : 'border-axis-line'
              }`}
              aria-hidden="true"
            />
            <span className="caption-4 text-ink-muted font-mono">y = k</span>
          </div>
        )}
      </div>

      {/* Top-Right Toggles */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
        {isSinFn && (
          <Button
            type="button"
            variant={piMode ? 'primary' : 'secondary'}
            size="sm"
            aria-pressed={piMode}
            data-testid="toggle-pi-axis"
            onClick={onTogglePiAxis}
          >
            <span>Eje π</span>
          </Button>
        )}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-pressed={showGhost}
          onClick={onToggleGhost}
          className={showGhost ? 'text-ink' : 'text-ink-muted'}
        >
          {showGhost ? <Eye size={14} aria-hidden="true" /> : <EyeSlash size={14} aria-hidden="true" />}
          <span className="hidden sm:inline">Curva base f(x)</span>
          <span className="sm:hidden">f(x)</span>
        </Button>
      </div>

      {/* Interactive SVG Canvas */}
      <div ref={containerRef} className="relative flex-1 min-h-0 w-full">
        <svg
          ref={svgRef}
          width={transform.width}
          height={transform.height}
          viewBox={`0 0 ${transform.width} ${transform.height}`}
          role="img"
          aria-label="Plano cartesiano de g(x) y f(x). Arrastra el punto ancla para ajustar h y k."
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
          onPointerLeave={handleSvgPointerLeave}
          className={`block h-full w-full select-none touch-none ${
            isDraggingAnchor || isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <defs>
            <clipPath id="fx-plot-clip">
              <rect x="0" y="0" width={transform.width} height={transform.height} />
            </clipPath>
          </defs>

          {/* Grid & Axes */}
          <g aria-hidden="true">
            {minorXTicks.map((x) => {
              if (isZero(x)) return null;
              const px = transform.mathToPxX(x);
              return (
                <line
                  key={`gx-${x}`}
                  x1={px}
                  y1={0}
                  x2={px}
                  y2={transform.height}
                  stroke="var(--grid-line)"
                  strokeWidth={1}
                />
              );
            })}
            {minorYTicks.map((y) => {
              if (isZero(y)) return null;
              const py = transform.mathToPxY(y);
              return (
                <line
                  key={`gy-${y}`}
                  x1={0}
                  y1={py}
                  x2={transform.width}
                  y2={py}
                  stroke="var(--grid-line)"
                  strokeWidth={1}
                />
              );
            })}

            {originPxX >= 0 && originPxX <= transform.width && (
              <line
                x1={originPxX}
                y1={0}
                x2={originPxX}
                y2={transform.height}
                stroke="var(--axis-line)"
                strokeWidth={1.5}
              />
            )}
            {originPxY >= 0 && originPxY <= transform.height && (
              <line
                x1={0}
                y1={originPxY}
                x2={transform.width}
                y2={originPxY}
                stroke="var(--axis-line)"
                strokeWidth={1.5}
              />
            )}

            {majorXTicks.map((x) => {
              if (isZero(x)) return null;
              const px = transform.mathToPxX(x);
              if (px < 20 || px > transform.width - 20) return null;
              return (
                <text
                  key={`tx-${x}`}
                  x={px}
                  y={xLabelBaselineY}
                  textAnchor="middle"
                  fill="var(--ink-muted)"
                  stroke="var(--bg-canvas)"
                  strokeWidth={3.5}
                  paintOrder="stroke"
                  fontFamily="var(--font-mono)"
                  fontSize="11"
                  fontWeight="500"
                >
                  {piMode ? formatPiPlain(x) : formatNumber(x)}
                </text>
              );
            })}

            {majorYTicks.map((y) => {
              if (isZero(y)) return null;
              const py = transform.mathToPxY(y);
              if (py < 16 || py > transform.height - 16) return null;
              return (
                <text
                  key={`ty-${y}`}
                  x={yLabelAnchorX}
                  y={py + 4}
                  textAnchor="end"
                  fill="var(--ink-muted)"
                  stroke="var(--bg-canvas)"
                  strokeWidth={3.5}
                  paintOrder="stroke"
                  fontFamily="var(--font-mono)"
                  fontSize="11"
                  fontWeight="500"
                >
                  {formatNumber(y)}
                </text>
              );
            })}

            {originPxX > 20 &&
              originPxX < transform.width - 12 &&
              originPxY > 12 &&
              originPxY < transform.height - 20 && (
                <text
                  x={originPxX - 8}
                  y={originPxY + 15}
                  textAnchor="end"
                  fill="var(--ink-muted)"
                  stroke="var(--bg-canvas)"
                  strokeWidth={3.5}
                  paintOrder="stroke"
                  fontFamily="var(--font-mono)"
                  fontSize="11"
                  fontWeight="500"
                >
                  0
                </text>
              )}
          </g>

          {/* Clipped Curves, Asymptotes & Witness Highlights */}
          <g clipPath="url(#fx-plot-clip)">
            {transformedSample.asymptotes.map((asym) => {
              const strokeColor = colorCoded
                ? asym.param === 'h'
                  ? 'var(--param-h)'
                  : 'var(--param-k)'
                : 'var(--axis-line)';

              if (asym.axis === 'y') {
                const py = transform.mathToPxY(asym.value);
                if (py < -4 || py > transform.height + 4) return null;
                const labelY = py < 64 ? py + 15 : py - 7;
                return (
                  <g key={`asym-y-${asym.value}`} data-testid="asymptote-y">
                    <line
                      x1={0}
                      y1={py}
                      x2={transform.width}
                      y2={py}
                      stroke={strokeColor}
                      strokeWidth={1.5}
                      strokeDasharray="6 5"
                      strokeOpacity={0.85}
                    />
                    <text
                      x={transform.width - 14}
                      y={labelY}
                      textAnchor="end"
                      fill={strokeColor}
                      stroke="var(--bg-canvas)"
                      strokeWidth={3.5}
                      paintOrder="stroke"
                      fontFamily="var(--font-mono)"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {asym.labelLatex}
                    </text>
                  </g>
                );
              }
              const px = transform.mathToPxX(asym.value);
              if (px < -4 || px > transform.width + 4) return null;
              const alignEnd = px > transform.width - 76;
              return (
                <g key={`asym-x-${asym.value}`} data-testid="asymptote-x">
                  <line
                    x1={px}
                    y1={0}
                    x2={px}
                    y2={transform.height}
                    stroke={strokeColor}
                    strokeWidth={1.5}
                    strokeDasharray="6 5"
                    strokeOpacity={0.85}
                  />
                  <text
                    x={alignEnd ? px - 8 : px + 8}
                    y={62}
                    textAnchor={alignEnd ? 'end' : 'start'}
                    fill={strokeColor}
                    stroke="var(--bg-canvas)"
                    strokeWidth={3.5}
                    paintOrder="stroke"
                    fontFamily="var(--font-mono)"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {asym.labelLatex}
                  </text>
                </g>
              );
            })}

            {showGhost && ghostPath && (
              <path
                d={ghostPath}
                fill="none"
                stroke="var(--ghost-curve)"
                strokeWidth={2}
                strokeDasharray="6 5"
                strokeLinecap="round"
                strokeLinejoin="round"
                data-testid="ghost-curve"
              />
            )}

            {transformedPath && (
              <path
                d={transformedPath}
                fill="none"
                stroke="var(--ink-primary)"
                strokeWidth={2.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                data-testid="transformed-curve"
              />
            )}

            {transformedSample.closedPoints.map((pt, idx) => (
              <circle
                key={`closed-${idx}`}
                cx={transform.mathToPxX(pt.x)}
                cy={transform.mathToPxY(pt.y)}
                r={4.5}
                fill="var(--ink-primary)"
                stroke="var(--bg-canvas)"
                strokeWidth={1.75}
              />
            ))}

            {transformedSample.openPoints.map((pt, idx) => (
              <circle
                key={`open-${idx}`}
                cx={transform.mathToPxX(pt.x)}
                cy={transform.mathToPxY(pt.y)}
                r={4.5}
                fill="var(--bg-canvas)"
                stroke="var(--ink-primary)"
                strokeWidth={2}
              />
            ))}

            {/* Highlighted witness point from interactive table */}
            {activeWitness && (() => {
              const bx = transform.mathToPxX(activeWitness.base.x);
              const by = transform.mathToPxY(activeWitness.base.y);
              const baseLabel = `(${activeWitness.baseXLabel}, ${activeWitness.baseYLabel})`;
              const accent = colorCoded ? 'var(--param-h)' : 'var(--ink-primary)';

              if (!activeWitness.transformed) {
                return (
                  <g data-testid="witness-highlight" className="pointer-events-none">
                    <circle
                      cx={bx}
                      cy={by}
                      r={4.5}
                      fill="var(--bg-canvas)"
                      stroke="var(--axis-line)"
                      strokeWidth={2}
                    />
                  </g>
                );
              }

              const tx = transform.mathToPxX(activeWitness.transformed.x);
              const ty = transform.mathToPxY(activeWitness.transformed.y);
              const transLabel = `(${activeWitness.transformedXLabel}, ${activeWitness.transformedYLabel})`;
              const pillW = Math.max(58, transLabel.length * 7.2 + 14);
              const pillH = 22;
              const candidates = [
                { x: tx + 12, y: ty - pillH - 8 },
                { x: tx - 12 - pillW, y: ty - pillH - 8 },
                { x: tx + 12, y: ty + 10 },
                { x: tx - 12 - pillW, y: ty + 10 },
              ];
              const overlapsAnchor = (cx: number, cy: number) => {
                if (!tooltipPos) return false;
                return (
                  cx < tooltipPos.x + tooltipWidth + 4 &&
                  cx + pillW + 4 > tooltipPos.x &&
                  cy < tooltipPos.y + tooltipHeight + 4 &&
                  cy + pillH + 4 > tooltipPos.y
                );
              };
              const inBounds = (cx: number, cy: number) =>
                cx >= 8 &&
                cx + pillW <= transform.width - 8 &&
                cy >= 48 &&
                cy + pillH <= transform.height - 44;

              const chosen =
                candidates.find((c) => inBounds(c.x, c.y) && !overlapsAnchor(c.x, c.y)) ??
                candidates.find((c) => inBounds(c.x, c.y)) ?? {
                  x: Math.min(Math.max(8, tx + 12), transform.width - pillW - 8),
                  y: Math.min(Math.max(48, ty - pillH - 8), transform.height - pillH - 44),
                };
              const pillX = chosen.x;
              const pillY = chosen.y;

              return (
                <g data-testid="witness-highlight" className="pointer-events-none">
                  <line
                    x1={bx}
                    y1={by}
                    x2={tx}
                    y2={ty}
                    stroke={accent}
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    strokeOpacity={0.7}
                  />
                  <circle
                    cx={bx}
                    cy={by}
                    r={4.5}
                    fill="var(--bg-canvas)"
                    stroke="var(--axis-line)"
                    strokeWidth={2}
                    strokeDasharray="2 2"
                  />
                  <text
                    x={bx + 8}
                    y={by - 8}
                    fill="var(--ink-muted)"
                    stroke="var(--bg-canvas)"
                    strokeWidth={3.5}
                    paintOrder="stroke"
                    fontFamily="var(--font-mono)"
                    fontSize="10.5"
                    fontWeight="500"
                  >
                    {baseLabel}
                  </text>
                  <circle cx={tx} cy={ty} r={10} fill={accent} fillOpacity={0.18} />
                  <circle
                    cx={tx}
                    cy={ty}
                    r={5}
                    fill={accent}
                    stroke="var(--bg-canvas)"
                    strokeWidth={1.75}
                  />
                  <g transform={`translate(${pillX.toFixed(1)}, ${pillY.toFixed(1)})`}>
                    <rect
                      x={0}
                      y={0}
                      width={pillW}
                      height={22}
                      rx={6}
                      fill="var(--bg-elevated)"
                      stroke={accent}
                      strokeOpacity={0.5}
                      strokeWidth={1}
                    />
                    <text
                      x={pillW / 2}
                      y={15}
                      textAnchor="middle"
                      fill="var(--ink-primary)"
                      fontFamily="var(--font-mono)"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {transLabel}
                    </text>
                  </g>
                </g>
              );
            })()}

            {hoverInfo?.curvePoint && !isDraggingAnchor && !isPanning && (
              <g className="pointer-events-none">
                <line
                  x1={transform.mathToPxX(hoverInfo.curvePoint.x)}
                  y1={transform.mathToPxY(hoverInfo.curvePoint.y)}
                  x2={transform.mathToPxX(hoverInfo.curvePoint.x)}
                  y2={Math.min(Math.max(originPxY, 0), transform.height)}
                  stroke="var(--axis-line)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  strokeOpacity={0.55}
                />
                <circle
                  cx={transform.mathToPxX(hoverInfo.curvePoint.x)}
                  cy={transform.mathToPxY(hoverInfo.curvePoint.y)}
                  r={3.5}
                  fill="var(--ink-primary)"
                  stroke="var(--bg-canvas)"
                  strokeWidth={1.5}
                />
              </g>
            )}
          </g>

          {/* Direct Draggable Anchor Point + Color-Coded Coordinate Pill */}
          {anchor && anchorPx && anchorInView && tooltipPos && (
            <g
              data-testid="anchor-handle"
              role="slider"
              tabIndex={0}
              aria-label={`${anchor.label} en ${anchorCoordText}. Arrastra o usa las flechas para mover h y k.`}
              aria-valuetext={anchorCoordText}
              onPointerDown={handleAnchorPointerDown}
              onPointerMove={handleAnchorPointerMove}
              onPointerUp={handleAnchorPointerUp}
              onPointerCancel={handleAnchorPointerUp}
              onKeyDown={handleAnchorKeyDown}
              onPointerEnter={() => setIsHoveringAnchor(true)}
              onPointerLeave={() => setIsHoveringAnchor(false)}
              className={`focus:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                isDraggingAnchor ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <circle cx={anchorPx.x} cy={anchorPx.y} r={18} fill="transparent" />

              <circle
                cx={anchorPx.x}
                cy={anchorPx.y}
                r={isDraggingAnchor ? 13 : isHoveringAnchor ? 11.5 : 9.5}
                fill="var(--ink-primary)"
                fillOpacity={isDraggingAnchor ? 0.18 : 0.1}
              />

              {anchor.kind === 'center' ? (
                <g>
                  <circle
                    cx={anchorPx.x}
                    cy={anchorPx.y}
                    r={6.5}
                    fill="var(--bg-canvas)"
                    stroke="var(--ink-primary)"
                    strokeWidth={2}
                  />
                  <line
                    x1={anchorPx.x - 4}
                    y1={anchorPx.y}
                    x2={anchorPx.x + 4}
                    y2={anchorPx.y}
                    stroke={colorCoded ? 'var(--param-k)' : 'var(--ink-primary)'}
                    strokeWidth={1.5}
                  />
                  <line
                    x1={anchorPx.x}
                    y1={anchorPx.y - 4}
                    x2={anchorPx.x}
                    y2={anchorPx.y + 4}
                    stroke={colorCoded ? 'var(--param-h)' : 'var(--ink-primary)'}
                    strokeWidth={1.5}
                  />
                </g>
              ) : (
                <circle
                  cx={anchorPx.x}
                  cy={anchorPx.y}
                  r={isDraggingAnchor ? 5.5 : 4.75}
                  fill={anchor.kind === 'open' ? 'var(--bg-canvas)' : 'var(--ink-primary)'}
                  stroke={anchor.kind === 'open' ? 'var(--ink-primary)' : 'var(--bg-canvas)'}
                  strokeWidth={2}
                />
              )}

              <g
                className="pointer-events-none"
                transform={`translate(${tooltipPos.x.toFixed(1)}, ${tooltipPos.y.toFixed(1)})`}
              >
                <rect
                  x={0}
                  y={0}
                  width={tooltipWidth}
                  height={tooltipHeight}
                  rx={6}
                  fill="var(--bg-elevated)"
                  stroke="var(--border-hairline)"
                  strokeWidth={1}
                />
                <text
                  x={tooltipWidth / 2}
                  y={16}
                  textAnchor="middle"
                  fill="var(--ink-muted)"
                  fontFamily="var(--font-mono)"
                  fontSize="12"
                  fontWeight="600"
                >
                  (<tspan fill={anchorColorX}>{anchorXText}</tspan>,{' '}
                  <tspan fill={anchorColorY}>{anchorYText}</tspan>)
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Bottom-Left Zoom & Recenter Controls */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1 rounded-lg border border-hairline bg-surface/95 p-1 backdrop-blur-xs">
        <Tooltip delayDuration={180}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onZoom(0.8)}
              aria-label="Acercar plano"
            >
              <Plus size={14} weight="bold" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Acercar</TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={180}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onZoom(1.25)}
              aria-label="Alejar plano"
            >
              <Minus size={14} weight="bold" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Alejar</TooltipContent>
        </Tooltip>

        <div className="mx-0.5 h-4 w-px bg-hairline" aria-hidden="true" />

        <Tooltip delayDuration={180}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={isAtDefaultViewport ? 'ghost' : 'secondary'}
              size="sm"
              className="h-7 px-2 caption-4"
              onClick={onResetViewport}
              aria-label="Centrar plano en -10 a 10"
            >
              <Crosshair size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Centrar</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Restaurar vista [-10, 10]</TooltipContent>
        </Tooltip>
      </div>

      {/* Bottom-Right Live Coordinate Readout */}
      <div
        aria-live="off"
        className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-lg border border-hairline bg-surface/95 px-2.5 py-1 backdrop-blur-xs font-mono caption-4 tabular-nums text-ink-muted"
      >
        {isDraggingAnchor && anchor ? (
          <span className="text-ink">
            {anchor.label}:{' '}
            {piMode ? `(${anchorXText}, ${anchorYText})` : formatCoordPair(anchor.x, anchor.y)}
          </span>
        ) : hoverInfo?.curvePoint ? (
          <span>
            x ={' '}
            <span className="text-ink">
              {piMode
                ? formatPiPlain(hoverInfo.curvePoint.x)
                : formatNumber(hoverInfo.curvePoint.x)}
            </span>
            , g(x) = <span className="text-ink">{formatNumber(hoverInfo.curvePoint.y)}</span>
          </span>
        ) : hoverInfo ? (
          <span>
            ({piMode ? formatPiPlain(hoverInfo.cursor.x) : formatNumber(hoverInfo.cursor.x)},{' '}
            {formatNumber(hoverInfo.cursor.y)})
          </span>
        ) : (
          <span>Arrastra el punto ancla</span>
        )}
      </div>
    </section>
  );
});
