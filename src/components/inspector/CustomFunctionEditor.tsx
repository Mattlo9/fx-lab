import { useEffect, useRef, useState } from 'react';
import { Plus, Trash } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import {
  CUSTOM_PRESETS,
  parsePiecewiseBranches,
  serializePiecewiseBranches,
  type CustomParseResult,
  type PiecewiseBranch,
} from '@/math';

export interface CustomFunctionEditorProps {
  expr: string;
  parsed: CustomParseResult;
  onChangeExpr: (expr: string) => void;
}

type EditorMode = 'expr' | 'piecewise';

const MIN_BRANCHES = 2;
const MAX_BRANCHES = 4;

const EXPR_PRESETS = CUSTOM_PRESETS.filter((p) => p.category === 'expr');
const PIECEWISE_PRESETS = CUSTOM_PRESETS.filter((p) => p.category === 'piecewise');

export function CustomFunctionEditor({
  expr,
  parsed,
  onChangeExpr,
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

  const lastEmittedRef = useRef<string | null>(null);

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

  const emitBranches = (next: PiecewiseBranch[]) => {
    setBranches(next);
    const serialized = serializePiecewiseBranches(next);
    lastEmittedRef.current = serialized;
    onChangeExpr(serialized);
  };

  const handleSelectMode = (nextMode: EditorMode) => {
    if (nextMode === editorMode) return;
    setEditorMode(nextMode);
    if (nextMode === 'piecewise' && !expr.trim().startsWith('{')) {
      const seed = parsePiecewiseBranches(expr);
      const bounded =
        seed.length >= MIN_BRANCHES
          ? seed.slice(0, MAX_BRANCHES)
          : [...seed, { exprText: 'x + 1', condText: 'x >= 0' }];
      emitBranches(bounded);
    }
  };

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
    }
    onChangeExpr(presetExpr);
  };

  const visiblePresets = editorMode === 'expr' ? EXPR_PRESETS : PIECEWISE_PRESETS;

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
            className={`flex items-center gap-1.5 rounded-md border bg-surface px-2 py-1.5 focus-within:ring-2 focus-within:ring-ink transition-colors duration-200 ${
              parsed.ok ? 'border-hairline' : 'border-param-a'
            }`}
          >
            <span className="font-mono caption-3 text-ink-muted shrink-0 select-none">
              f(x) =
            </span>
            <input
              type="text"
              data-testid="custom-expr-input"
              aria-label="Expresión personalizada f(x)"
              aria-invalid={!parsed.ok}
              value={expr}
              onChange={(e) => onChangeExpr(e.target.value)}
              placeholder="sqrt(9 - x^2)"
              spellCheck={false}
              autoComplete="off"
              className="w-full min-w-0 bg-transparent font-mono caption-3 text-ink placeholder:text-ink-muted/60 focus:outline-none"
            />
          </div>

          <p className="caption-5 text-ink-muted leading-tight">
            Usa <span className="font-mono">x</span>, <span className="font-mono">|x|</span>,{' '}
            <span className="font-mono">√(x)</span>, <span className="font-mono">pi</span>,{' '}
            <span className="font-mono">e</span>, <span className="font-mono">sin</span>,{' '}
            <span className="font-mono">floor</span>…
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {branches.map((branch, idx) => (
            <div
              key={idx}
              className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-1.5"
            >
              <input
                type="text"
                data-testid={`piecewise-expr-${idx}`}
                aria-label={`Expresión del tramo ${idx + 1}`}
                value={branch.exprText}
                onChange={(e) => handleBranchChange(idx, 'exprText', e.target.value)}
                placeholder="x^2"
                spellCheck={false}
                autoComplete="off"
                className="w-full min-w-0 rounded-md border border-hairline bg-surface px-2 py-1 font-mono caption-4 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-ink"
              />
              <span className="caption-5 text-ink-muted select-none">si</span>
              <input
                type="text"
                data-testid={`piecewise-cond-${idx}`}
                aria-label={`Condición del tramo ${idx + 1}`}
                value={branch.condText}
                onChange={(e) => handleBranchChange(idx, 'condText', e.target.value)}
                placeholder="x < 0"
                spellCheck={false}
                autoComplete="off"
                className="w-full min-w-0 rounded-md border border-hairline bg-surface px-2 py-1 font-mono caption-4 text-ink placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-ink"
              />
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
              Condiciones: <span className="font-mono">x &lt; 0</span>,{' '}
              <span className="font-mono">-1 &lt;= x &lt;= 1</span>,{' '}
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
    </div>
  );
}
