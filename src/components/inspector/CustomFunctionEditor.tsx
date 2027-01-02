import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Plus, SlidersHorizontal, Trash } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { MathInputField, type MathFieldHandle, type MathFieldKind } from '@/components/ui/MathInputField';
import { MathKatex } from '@/components/ui/MathKatex';
import {
  CUSTOM_PRESETS,
  detectBaseFamilyTransform,
  parsePiecewiseBranches,
  serializePiecewiseBranches,
  type CustomParseResult,
  type DetectedFamilyTransform,
  type PiecewiseBranch,
} from '@/math';
import { MathKeypadDock } from './MathKeypadDock';

export interface CustomFunctionEditorProps {
  expr: string;
  parsed: CustomParseResult;
  piAxisEnabled?: boolean;
  onChangeExpr: (expr: string) => void;
  onApplyDetectedFamily?: (match: DetectedFamilyTransform) => void;
}

type EditorMode = 'expr' | 'piecewise';

interface QuickSymbolDef {
  id: string;
  ariaLabel: string;
  katex?: string;
  label?: string;
  latex: string;
  fallbackText: string;
  fallbackBackOffset?: number;
}

const MIN_BRANCHES = 2;
const MAX_BRANCHES = 4;

const EXPR_PRESETS = CUSTOM_PRESETS.filter((p) => p.category === 'expr');
const PIECEWISE_PRESETS = CUSTOM_PRESETS.filter((p) => p.category === 'piecewise');

const EXPR_QUICK_KEYS: readonly QuickSymbolDef[] = [
  { id: 'pow-2', ariaLabel: 'Al cuadrado', katex: 'x^2', latex: '^{2}', fallbackText: '^2' },
  { id: 'pow-n', ariaLabel: 'Exponente', katex: 'x^{\\square}', latex: '^{#?}', fallbackText: '^()', fallbackBackOffset: 1 },
  { id: 'frac', ariaLabel: 'Fracción', katex: '\\frac{a}{b}', latex: '\\frac{#?}{#?}', fallbackText: '()/()', fallbackBackOffset: 4 },
  { id: 'sqrt', ariaLabel: 'Raíz cuadrada', katex: '\\sqrt{\\square}', latex: '\\sqrt{#?}', fallbackText: 'sqrt()', fallbackBackOffset: 1 },
  { id: 'abs', ariaLabel: 'Valor absoluto', katex: '|x|', latex: '\\left|#?\\right|', fallbackText: '||', fallbackBackOffset: 1 },
  { id: 'pi', ariaLabel: 'Pi', katex: '\\pi', latex: '\\pi', fallbackText: 'pi' },
];

const PIECEWISE_QUICK_KEYS: readonly QuickSymbolDef[] = [
  { id: 'pow-2', ariaLabel: 'Al cuadrado', katex: 'x^2', latex: '^{2}', fallbackText: '^2' },
  { id: 'frac', ariaLabel: 'Fracción', katex: '\\frac{a}{b}', latex: '\\frac{#?}{#?}', fallbackText: '()/()', fallbackBackOffset: 4 },
  { id: 'sqrt', ariaLabel: 'Raíz cuadrada', katex: '\\sqrt{\\square}', latex: '\\sqrt{#?}', fallbackText: 'sqrt()', fallbackBackOffset: 1 },
  { id: 'lt', ariaLabel: 'Menor que', label: '<', latex: '<', fallbackText: '<' },
  { id: 'le', ariaLabel: 'Menor o igual que', label: '≤', latex: '\\le ', fallbackText: '<=' },
  { id: 'ge', ariaLabel: 'Mayor o igual que', label: '≥', latex: '\\ge ', fallbackText: '>=' },
];

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: coarse)').matches;
}

export function CustomFunctionEditor({
  expr,
  parsed,
  piAxisEnabled = true,
  onChangeExpr,
  onApplyDetectedFamily,
}: CustomFunctionEditorProps) {
  const [editorMode, setEditorMode] = useState<EditorMode>(() =>
    expr.trim().startsWith('{') ? 'piecewise' : 'expr',
  );
  const [branches, setBranches] = useState<PiecewiseBranch[]>(() => {
    const initial = parsePiecewiseBranches(expr);
    if (initial.length < MIN_BRANCHES) {
      return [...initial, { exprText: 'x + 1', condText: 'x >= 0' }];
    }
    return initial.slice(0, MAX_BRANCHES);
  });

  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(detectTouchDevice);
  const [keypadOpen, setKeypadOpen] = useState<boolean>(false);
  const [activeKind, setActiveKind] = useState<MathFieldKind>('expr');

  const activeFieldRef = useRef<MathFieldHandle | null>(null);
  const lastEmittedRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouchDevice(mq.matches);
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Sync visual piecewise editor only when expression changes externally (URL, preset, Expresión tab)
  useEffect(() => {
    if (expr === lastEmittedRef.current) return;
    if (expr.trim().startsWith('{')) {
      const next = parsePiecewiseBranches(expr);
      setBranches((prev) => {
        if (
          prev.length === next.length &&
          prev.every((b, i) => b.exprText === next[i].exprText && b.condText === next[i].condText)
        ) {
          return prev;
        }
        return next.length > 0 ? next.slice(0, MAX_BRANCHES) : prev;
      });
    }
  }, [expr]);

  const handleActiveField = useCallback((handle: MathFieldHandle, kind: MathFieldKind) => {
    activeFieldRef.current = handle;
    setActiveKind(kind);
  }, []);

  const handleTouchFocus = useCallback(() => {
    setKeypadOpen(true);
  }, []);

  const emitBranches = (next: PiecewiseBranch[]) => {
    setBranches(next);
    const serialized = serializePiecewiseBranches(next);
    lastEmittedRef.current = serialized;
    onChangeExpr(serialized);
  };

  const handleSelectMode = (nextMode: EditorMode) => {
    if (nextMode === editorMode) return;
    setEditorMode(nextMode);
    if (nextMode === 'expr') {
      setActiveKind('expr');
    } else if (!expr.trim().startsWith('{')) {
      const seed = parsePiecewiseBranches(expr);
      const bounded =
        seed.length >= MIN_BRANCHES
          ? seed.slice(0, MAX_BRANCHES)
          : [...seed, { exprText: 'x + 1', condText: 'x >= 0' }];
      emitBranches(bounded);
    }
  };

  const handlePastePiecewise = useCallback(
    (rawPiecewise: string) => {
      const parsedBranches = parsePiecewiseBranches(rawPiecewise);
      if (parsedBranches.length === 0) return;
      const bounded =
        parsedBranches.length >= MIN_BRANCHES
          ? parsedBranches.slice(0, MAX_BRANCHES)
          : [...parsedBranches, { exprText: '0', condText: 'else' }];
      setEditorMode('piecewise');
      lastEmittedRef.current = rawPiecewise;
      setBranches(bounded);
      onChangeExpr(rawPiecewise);
    },
    [onChangeExpr],
  );

  const handleBranchChange = (
    index: number,
    field: 'exprText' | 'condText',
    value: string,
  ) => {
    const next = branches.map((b, i) => (i === index ? { ...b, [field]: value } : b));
    emitBranches(next);
  };

  const handleAddBranch = () => {
    if (branches.length >= MAX_BRANCHES) return;
    const next: PiecewiseBranch[] = [
      ...branches,
      { exprText: '0', condText: 'else' },
    ];
    emitBranches(next);
  };

  const handleRemoveBranch = (index: number) => {
    if (branches.length <= MIN_BRANCHES) return;
    const next = branches.filter((_, i) => i !== index);
    emitBranches(next);
  };

  const handlePickPreset = (presetExpr: string, category: EditorMode) => {
    setEditorMode(category);
    if (category === 'piecewise') {
      lastEmittedRef.current = presetExpr;
      setBranches(parsePiecewiseBranches(presetExpr).slice(0, MAX_BRANCHES));
    } else {
      lastEmittedRef.current = null;
      setActiveKind('expr');
    }
    onChangeExpr(presetExpr);
  };

  const detectedFamily = useMemo<DetectedFamilyTransform | null>(() => {
    if (editorMode !== 'expr' || !parsed.ok) return null;
    return detectBaseFamilyTransform(parsed.spec, { piAxisEnabled });
  }, [editorMode, parsed, piAxisEnabled]);

  const handleApplyDetected = () => {
    if (!detectedFamily || !onApplyDetectedFamily) return;
    setKeypadOpen(false);
    onApplyDetectedFamily(detectedFamily);
  };

  const visiblePresets = editorMode === 'expr' ? EXPR_PRESETS : PIECEWISE_PRESETS;
  const quickKeys = editorMode === 'expr' ? EXPR_QUICK_KEYS : PIECEWISE_QUICK_KEYS;

  return (
    <div
      data-testid="custom-function-editor"
      className="rounded-lg border border-hairline bg-elevated p-2.5 flex flex-col gap-2"
    >
      {/* Mini mode switch: Expresión | A trozos */}
      <div
        role="group"
        aria-label="Tipo de función personalizada"
        className="grid grid-cols-2 gap-0.5 rounded-md border border-hairline bg-surface p-0.5"
      >
        <button
          type="button"
          data-testid="custom-mode-expr"
          aria-pressed={editorMode === 'expr'}
          onClick={() => handleSelectMode('expr')}
          className={`rounded px-2 py-1 caption-4 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
            editorMode === 'expr'
              ? 'bg-elevated text-ink border border-hairline font-semibold'
              : 'bg-transparent text-ink-muted border border-transparent hover:text-ink'
          }`}
        >
          Expresión
        </button>
        <button
          type="button"
          data-testid="custom-mode-piecewise"
          aria-pressed={editorMode === 'piecewise'}
          onClick={() => handleSelectMode('piecewise')}
          className={`rounded px-2 py-1 caption-4 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
            editorMode === 'piecewise'
              ? 'bg-elevated text-ink border border-hairline font-semibold'
              : 'bg-transparent text-ink-muted border border-transparent hover:text-ink'
          }`}
        >
          A trozos
        </button>
      </div>

      {editorMode === 'expr' ? (
        <div className="flex flex-col gap-1.5">
          <div
            className={`flex items-center gap-1.5 rounded-md border bg-surface px-2.5 py-2 min-h-[42px] focus-within:ring-2 focus-within:ring-ink transition-colors duration-200 ${
              parsed.ok ? 'border-hairline' : 'border-param-a'
            }`}
          >
            <span className="font-mono caption-3 text-ink-muted shrink-0 select-none">
              f(x) =
            </span>
            <MathInputField
              value={expr}
              kind="expr"
              testId="custom-expr-input"
              ariaLabel="Expresión personalizada f(x)"
              ariaInvalid={!parsed.ok}
              placeholder="sqrt(9 - x^2)"
              isTouchDevice={isTouchDevice}
              onChange={onChangeExpr}
              onPastePiecewise={handlePastePiecewise}
              onActiveField={handleActiveField}
              onTouchFocus={handleTouchFocus}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {branches.map((branch, idx) => (
            <div
              key={idx}
              className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-1.5"
            >
              <div className="rounded-md border border-hairline bg-surface px-2 py-1.5 min-h-[34px] flex items-center focus-within:ring-2 focus-within:ring-ink">
                <MathInputField
                  value={branch.exprText}
                  kind="expr"
                  compact
                  testId={`piecewise-expr-${idx}`}
                  ariaLabel={`Expresión del tramo ${idx + 1}`}
                  placeholder="x^2"
                  isTouchDevice={isTouchDevice}
                  onChange={(next) => handleBranchChange(idx, 'exprText', next)}
                  onActiveField={handleActiveField}
                  onTouchFocus={handleTouchFocus}
                />
              </div>
              <span className="caption-5 text-ink-muted select-none">si</span>
              <div className="rounded-md border border-hairline bg-surface px-2 py-1.5 min-h-[34px] flex items-center focus-within:ring-2 focus-within:ring-ink">
                <MathInputField
                  value={branch.condText}
                  kind="cond"
                  compact
                  testId={`piecewise-cond-${idx}`}
                  ariaLabel={`Condición del tramo ${idx + 1}`}
                  placeholder="x < 0"
                  isTouchDevice={isTouchDevice}
                  onChange={(next) => handleBranchChange(idx, 'condText', next)}
                  onActiveField={handleActiveField}
                  onTouchFocus={handleTouchFocus}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                disabled={branches.length <= MIN_BRANCHES}
                onClick={() => handleRemoveBranch(idx)}
                aria-label={`Quitar tramo ${idx + 1}`}
              >
                <Trash size={13} aria-hidden="true" />
              </Button>
            </div>
          ))}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="caption-5 text-ink-muted">
              Usa <span className="font-mono">x &lt; 0</span>,{' '}
              <span className="font-mono">-1 ≤ x ≤ 1</span>,{' '}
              <span className="font-mono">else</span>
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-testid="btn-add-branch"
              disabled={branches.length >= MAX_BRANCHES}
              onClick={handleAddBranch}
              className="h-7 px-2 caption-4 shrink-0"
            >
              <Plus size={12} weight="bold" aria-hidden="true" />
              <span>Tramo</span>
            </Button>
          </div>
        </div>
      )}

      {/* Hybrid inline quick-insert bar + floating keypad toggle */}
      <div
        role="toolbar"
        aria-label="Símbolos matemáticos rápidos"
        data-testid="math-quick-bar"
        className="flex items-center gap-1"
      >
        <div className="grid grid-cols-6 gap-1 flex-1 min-w-0">
          {quickKeys.map((key) => (
            <button
              key={key.id}
              type="button"
              data-testid={`quick-key-${key.id}`}
              aria-label={key.ariaLabel}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() =>
                activeFieldRef.current?.insertSnippet(
                  key.latex,
                  key.fallbackText,
                  key.fallbackBackOffset,
                )
              }
              className="h-7 rounded-md border border-hairline bg-surface text-ink hover:bg-hover flex items-center justify-center font-mono caption-4 transition-colors duration-150 active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              {key.katex ? (
                <MathKatex latex={key.katex} className="text-xs leading-none" />
              ) : (
                <span className="leading-none">{key.label}</span>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          data-testid="toggle-math-keypad"
          aria-pressed={keypadOpen}
          aria-label={keypadOpen ? 'Ocultar teclado matemático' : 'Mostrar teclado matemático'}
          title={keypadOpen ? 'Ocultar teclado matemático' : 'Abrir teclado matemático'}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => setKeypadOpen((prev) => !prev)}
          className={`h-7 w-9 shrink-0 rounded-md border flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
            keypadOpen
              ? 'border-ink bg-ink text-canvas'
              : 'border-hairline bg-surface text-ink-muted hover:text-ink hover:bg-hover'
          }`}
        >
          <Keyboard size={15} weight={keypadOpen ? 'bold' : 'regular'} aria-hidden="true" />
        </button>
      </div>

      {/* Detected base family chip ("Cargar en sliders") */}
      {detectedFamily && onApplyDetectedFamily && (
        <div
          data-testid="detected-family-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-param-h/40 bg-param-h-soft px-2.5 py-1.5"
        >
          <span className="caption-5 text-ink min-w-0 leading-snug">
            Equivale a <span className="font-mono font-semibold">{detectedFamily.summaryLabel}</span>
          </span>
          <button
            type="button"
            data-testid="btn-apply-detected-family"
            onClick={handleApplyDetected}
            className="inline-flex items-center gap-1 shrink-0 rounded-md border border-param-h bg-param-h px-2.5 py-1 caption-4 font-semibold text-canvas hover:opacity-90 transition-opacity duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <SlidersHorizontal size={12} weight="bold" aria-hidden="true" />
            <span>Cargar en sliders</span>
          </button>
        </div>
      )}

      {!parsed.ok && (
        <p
          role="alert"
          data-testid="custom-expr-error"
          className="rounded-md border border-param-a/30 bg-param-a-soft px-2 py-1 caption-5 text-param-a leading-snug"
        >
          {parsed.error}
        </p>
      )}

      {/* Preset chips */}
      <div
        aria-label="Ejemplos clásicos de precálculo"
        className="flex flex-wrap gap-1 pt-0.5"
      >
        {visiblePresets.map((preset) => {
          const isActive = expr.trim() === preset.expr;
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.description}
              data-testid={`custom-preset-${preset.id}`}
              onClick={() => handlePickPreset(preset.expr, preset.category)}
              className={`rounded-md border px-2 py-0.5 caption-5 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                isActive
                  ? 'border-ink bg-ink text-canvas font-medium'
                  : 'border-hairline bg-surface text-ink-muted hover:bg-hover hover:text-ink'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <MathKeypadDock
        open={keypadOpen}
        activeKind={activeKind}
        activeFieldRef={activeFieldRef}
        onClose={() => setKeypadOpen(false)}
      />
    </div>
  );
}
