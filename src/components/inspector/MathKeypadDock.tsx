import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Backspace,
  X,
} from '@phosphor-icons/react';
import { MathKatex } from '@/components/ui/MathKatex';
import type { MathFieldHandle } from '@/components/ui/MathInputField';

export type KeypadTab = '123' | 'fx' | 'rel';

export interface MathKeypadDockProps {
  open: boolean;
  activeKind: 'expr' | 'cond';
  activeFieldRef: React.RefObject<MathFieldHandle | null>;
  onClose: () => void;
}

interface KeypadKeyDef {
  id: string;
  ariaLabel: string;
  label?: string;
  katex?: string;
  action: 'insert' | 'left' | 'right' | 'backspace' | 'clear';
  latex?: string;
  fallbackText?: string;
  fallbackBackOffset?: number;
  variant?: 'default' | 'num' | 'accent' | 'action';
  span?: 2;
}

const TAB_123_TOP: readonly KeypadKeyDef[] = [
  { id: 'var-x', ariaLabel: 'Variable x', katex: 'x', action: 'insert', latex: 'x', fallbackText: 'x', variant: 'accent' },
  { id: 'pow-2', ariaLabel: 'Al cuadrado', katex: '\\square^2', action: 'insert', latex: '^{2}', fallbackText: '^2' },
  { id: 'pow-n', ariaLabel: 'Exponente', katex: '\\square^{\\square}', action: 'insert', latex: '^{#?}', fallbackText: '^()', fallbackBackOffset: 1 },
  { id: 'frac', ariaLabel: 'Fracción', katex: '\\frac{\\square}{\\square}', action: 'insert', latex: '\\frac{#?}{#?}', fallbackText: '()/()', fallbackBackOffset: 4 },
  { id: 'sqrt', ariaLabel: 'Raíz cuadrada', katex: '\\sqrt{\\square}', action: 'insert', latex: '\\sqrt{#?}', fallbackText: 'sqrt()', fallbackBackOffset: 1 },
  { id: 'cbrt', ariaLabel: 'Raíz cúbica', katex: '\\sqrt[3]{\\square}', action: 'insert', latex: '\\sqrt[3]{#?}', fallbackText: 'cbrt()', fallbackBackOffset: 1 },
  { id: 'abs', ariaLabel: 'Valor absoluto', katex: '|\\square|', action: 'insert', latex: '\\left|#?\\right|', fallbackText: '||', fallbackBackOffset: 1 },
  { id: 'parens', ariaLabel: 'Paréntesis', label: '( )', action: 'insert', latex: '(#?)', fallbackText: '()', fallbackBackOffset: 1 },
];

const TAB_123_GRID: readonly KeypadKeyDef[] = [
  { id: 'n7', ariaLabel: '7', label: '7', action: 'insert', latex: '7', fallbackText: '7', variant: 'num' },
  { id: 'n8', ariaLabel: '8', label: '8', action: 'insert', latex: '8', fallbackText: '8', variant: 'num' },
  { id: 'n9', ariaLabel: '9', label: '9', action: 'insert', latex: '9', fallbackText: '9', variant: 'num' },
  { id: 'div', ariaLabel: 'Dividir', label: '÷', action: 'insert', latex: '\\div', fallbackText: '/' },
  { id: 'left', ariaLabel: 'Mover cursor a la izquierda', action: 'left', variant: 'action' },

  { id: 'n4', ariaLabel: '4', label: '4', action: 'insert', latex: '4', fallbackText: '4', variant: 'num' },
  { id: 'n5', ariaLabel: '5', label: '5', action: 'insert', latex: '5', fallbackText: '5', variant: 'num' },
  { id: 'n6', ariaLabel: '6', label: '6', action: 'insert', latex: '6', fallbackText: '6', variant: 'num' },
  { id: 'mul', ariaLabel: 'Multiplicar', label: '×', action: 'insert', latex: '\\cdot', fallbackText: '*' },
  { id: 'right', ariaLabel: 'Mover cursor a la derecha', action: 'right', variant: 'action' },

  { id: 'n1', ariaLabel: '1', label: '1', action: 'insert', latex: '1', fallbackText: '1', variant: 'num' },
  { id: 'n2', ariaLabel: '2', label: '2', action: 'insert', latex: '2', fallbackText: '2', variant: 'num' },
  { id: 'n3', ariaLabel: '3', label: '3', action: 'insert', latex: '3', fallbackText: '3', variant: 'num' },
  { id: 'sub', ariaLabel: 'Restar o negativo', label: '−', action: 'insert', latex: '-', fallbackText: '-' },
  { id: 'back', ariaLabel: 'Borrar', action: 'backspace', variant: 'action' },

  { id: 'n0', ariaLabel: '0', label: '0', action: 'insert', latex: '0', fallbackText: '0', variant: 'num' },
  { id: 'dot', ariaLabel: 'Punto decimal', label: '.', action: 'insert', latex: '.', fallbackText: '.', variant: 'num' },
  { id: 'pi', ariaLabel: 'Pi', katex: '\\pi', action: 'insert', latex: '\\pi', fallbackText: 'pi' },
  { id: 'add', ariaLabel: 'Sumar', label: '+', action: 'insert', latex: '+', fallbackText: '+' },
  { id: 'clear', ariaLabel: 'Limpiar campo', label: 'C', action: 'clear', variant: 'action' },
];

const TAB_FX_GRID: readonly KeypadKeyDef[] = [
  { id: 'sin', ariaLabel: 'Seno', label: 'sin', action: 'insert', latex: '\\sin(#?)', fallbackText: 'sin()', fallbackBackOffset: 1 },
  { id: 'cos', ariaLabel: 'Coseno', label: 'cos', action: 'insert', latex: '\\cos(#?)', fallbackText: 'cos()', fallbackBackOffset: 1 },
  { id: 'tan', ariaLabel: 'Tangente', label: 'tan', action: 'insert', latex: '\\tan(#?)', fallbackText: 'tan()', fallbackBackOffset: 1 },
  { id: 'sqrt-fx', ariaLabel: 'Raíz cuadrada', katex: '\\sqrt{\\square}', action: 'insert', latex: '\\sqrt{#?}', fallbackText: 'sqrt()', fallbackBackOffset: 1 },
  { id: 'cbrt-fx', ariaLabel: 'Raíz cúbica', katex: '\\sqrt[3]{\\square}', action: 'insert', latex: '\\sqrt[3]{#?}', fallbackText: 'cbrt()', fallbackBackOffset: 1 },

  { id: 'asin', ariaLabel: 'Arcoseno', label: 'arcsin', action: 'insert', latex: '\\sin^{-1}(#?)', fallbackText: 'arcsin()', fallbackBackOffset: 1 },
  { id: 'acos', ariaLabel: 'Arcocoseno', label: 'arccos', action: 'insert', latex: '\\cos^{-1}(#?)', fallbackText: 'arccos()', fallbackBackOffset: 1 },
  { id: 'atan', ariaLabel: 'Arcotangente', label: 'arctan', action: 'insert', latex: '\\tan^{-1}(#?)', fallbackText: 'arctan()', fallbackBackOffset: 1 },
  { id: 'floor', ariaLabel: 'Parte entera (piso)', katex: '\\lfloor x \\rfloor', action: 'insert', latex: '\\lfloor #? \\rfloor', fallbackText: 'floor()', fallbackBackOffset: 1 },
  { id: 'ceil', ariaLabel: 'Función techo', katex: '\\lceil x \\rceil', action: 'insert', latex: '\\lceil #? \\rceil', fallbackText: 'ceil()', fallbackBackOffset: 1 },

  { id: 'ln', ariaLabel: 'Logaritmo natural', label: 'ln', action: 'insert', latex: '\\ln(#?)', fallbackText: 'ln()', fallbackBackOffset: 1 },
  { id: 'log10', ariaLabel: 'Logaritmo base 10', label: 'log', action: 'insert', latex: '\\log(#?)', fallbackText: 'log()', fallbackBackOffset: 1 },
  { id: 'log2', ariaLabel: 'Logaritmo base 2', katex: '\\log_2', action: 'insert', latex: '\\log_2(#?)', fallbackText: 'log2()', fallbackBackOffset: 1 },
  { id: 'exp', ariaLabel: 'Exponencial natural e a la x', katex: 'e^{\\square}', action: 'insert', latex: 'e^{#?}', fallbackText: 'e^()', fallbackBackOffset: 1 },
  { id: 'euler', ariaLabel: 'Constante e', katex: 'e', action: 'insert', latex: 'e', fallbackText: 'e' },

  { id: 'pi-fx', ariaLabel: 'Pi', katex: '\\pi', action: 'insert', latex: '\\pi', fallbackText: 'pi' },
  { id: 'abs-fx', ariaLabel: 'Valor absoluto', katex: '|\\square|', action: 'insert', latex: '\\left|#?\\right|', fallbackText: '||', fallbackBackOffset: 1 },
  { id: 'left-fx', ariaLabel: 'Mover cursor a la izquierda', action: 'left', variant: 'action' },
  { id: 'right-fx', ariaLabel: 'Mover cursor a la derecha', action: 'right', variant: 'action' },
  { id: 'back-fx', ariaLabel: 'Borrar', action: 'backspace', variant: 'action' },
];

const TAB_REL_GRID: readonly KeypadKeyDef[] = [
  { id: 'x-rel', ariaLabel: 'Variable x', katex: 'x', action: 'insert', latex: 'x', fallbackText: 'x', variant: 'accent' },
  { id: 'lt', ariaLabel: 'Menor que', label: '<', action: 'insert', latex: '<', fallbackText: '<' },
  { id: 'le', ariaLabel: 'Menor o igual que', label: '≤', action: 'insert', latex: '\\le ', fallbackText: '<=' },
  { id: 'gt', ariaLabel: 'Mayor que', label: '>', action: 'insert', latex: '>', fallbackText: '>' },
  { id: 'ge', ariaLabel: 'Mayor o igual que', label: '≥', action: 'insert', latex: '\\ge ', fallbackText: '>=' },

  { id: 'eq', ariaLabel: 'Igual a', label: '=', action: 'insert', latex: '=', fallbackText: '=' },
  { id: 'ne', ariaLabel: 'Distinto de', label: '≠', action: 'insert', latex: '\\neq ', fallbackText: '!=' },
  { id: 'else', ariaLabel: 'En otro caso', label: 'else', action: 'insert', latex: '\\text{en otro caso}', fallbackText: 'else', span: 2 },
  { id: 'back-rel', ariaLabel: 'Borrar', action: 'backspace', variant: 'action' },

  { id: 'n0-rel', ariaLabel: '0', label: '0', action: 'insert', latex: '0', fallbackText: '0', variant: 'num' },
  { id: 'n1-rel', ariaLabel: '1', label: '1', action: 'insert', latex: '1', fallbackText: '1', variant: 'num' },
  { id: 'n2-rel', ariaLabel: '2', label: '2', action: 'insert', latex: '2', fallbackText: '2', variant: 'num' },
  { id: 'sub-rel', ariaLabel: 'Negativo o resta', label: '−', action: 'insert', latex: '-', fallbackText: '-' },
  { id: 'add-rel', ariaLabel: 'Suma', label: '+', action: 'insert', latex: '+', fallbackText: '+' },

  { id: 'frac-rel', ariaLabel: 'Fracción', katex: '\\frac{\\square}{\\square}', action: 'insert', latex: '\\frac{#?}{#?}', fallbackText: '()/()', fallbackBackOffset: 4 },
  { id: 'pi-rel', ariaLabel: 'Pi', katex: '\\pi', action: 'insert', latex: '\\pi', fallbackText: 'pi' },
  { id: 'left-rel', ariaLabel: 'Mover cursor a la izquierda', action: 'left', variant: 'action' },
  { id: 'right-rel', ariaLabel: 'Mover cursor a la derecha', action: 'right', variant: 'action' },
  { id: 'clear-rel', ariaLabel: 'Limpiar campo', label: 'C', action: 'clear', variant: 'action' },
];

const KEYPAD_TABS: readonly { id: KeypadTab; label: string }[] = [
  { id: '123', label: '123' },
  { id: 'fx', label: 'f(x)' },
  { id: 'rel', label: '≤ ≥' },
];

function keyButtonClasses(variant: KeypadKeyDef['variant'] = 'default', span?: 2): string {
  const base =
    'h-10 rounded-lg border flex items-center justify-center font-mono text-sm select-none transition-colors duration-150 active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink';
  const spanCls = span === 2 ? 'col-span-2' : '';

  switch (variant) {
    case 'num':
      return `${base} ${spanCls} border-hairline bg-elevated text-ink font-semibold hover:bg-hover`;
    case 'accent':
      return `${base} ${spanCls} border-param-h/60 bg-elevated text-param-h font-semibold hover:bg-hover`;
    case 'action':
      return `${base} ${spanCls} border-hairline bg-hover/70 text-ink-muted hover:text-ink hover:bg-hover`;
    default:
      return `${base} ${spanCls} border-hairline bg-canvas text-ink hover:bg-hover`;
  }
}

export function MathKeypadDock({
  open,
  activeKind,
  activeFieldRef,
  onClose,
}: MathKeypadDockProps) {
  const [tab, setTab] = useState<KeypadTab>(() => (activeKind === 'cond' ? 'rel' : '123'));

  useEffect(() => {
    setTab(activeKind === 'cond' ? 'rel' : '123');
  }, [activeKind]);

  if (!open || typeof document === 'undefined') return null;

  const runKey = (key: KeypadKeyDef) => {
    const field = activeFieldRef.current;
    if (!field) return;
    switch (key.action) {
      case 'insert':
        if (key.latex !== undefined && key.fallbackText !== undefined) {
          field.insertSnippet(key.latex, key.fallbackText, key.fallbackBackOffset);
        }
        break;
      case 'left':
        field.moveLeft();
        break;
      case 'right':
        field.moveRight();
        break;
      case 'backspace':
        field.backspace();
        break;
      case 'clear':
        field.clear();
        break;
    }
  };

  const renderKey = (key: KeypadKeyDef) => (
    <button
      key={key.id}
      type="button"
      data-testid={`keypad-key-${key.id}`}
      aria-label={key.ariaLabel}
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => runKey(key)}
      className={keyButtonClasses(key.variant, key.span)}
    >
      {key.action === 'left' ? (
        <ArrowLeft size={15} weight="bold" aria-hidden="true" />
      ) : key.action === 'right' ? (
        <ArrowRight size={15} weight="bold" aria-hidden="true" />
      ) : key.action === 'backspace' ? (
        <Backspace size={16} aria-hidden="true" />
      ) : key.katex ? (
        <MathKatex latex={key.katex} className="text-sm leading-none" />
      ) : (
        <span className="leading-none">{key.label}</span>
      )}
    </button>
  );

  return createPortal(
    <section
      role="region"
      aria-label="Teclado matemático"
      data-testid="math-keypad-dock"
      className="fixed bottom-0 inset-x-0 sm:bottom-20 sm:left-4 sm:right-auto sm:w-[432px] z-40 rounded-t-xl sm:rounded-xl border border-hairline bg-surface/95 backdrop-blur-md shadow-lg p-2.5 flex flex-col gap-2"
    >
      {/* Header: Category tabs + Close */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Pestañas del teclado matemático"
          className="inline-flex items-center rounded-lg border border-hairline bg-elevated p-0.5 gap-0.5"
        >
          {KEYPAD_TABS.map((item) => {
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                data-testid={`keypad-tab-${item.id}`}
                aria-selected={isActive}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => setTab(item.id)}
                className={`rounded-md px-3 py-1 font-mono caption-4 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                  isActive
                    ? 'bg-ink text-canvas font-semibold'
                    : 'text-ink-muted hover:text-ink hover:bg-hover'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="btn-close-keypad"
          aria-label="Cerrar teclado matemático"
          onPointerDown={(e) => e.preventDefault()}
          onClick={onClose}
          className="h-7 w-7 rounded-md border border-hairline bg-elevated text-ink-muted hover:text-ink hover:bg-hover flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          <X size={14} weight="bold" aria-hidden="true" />
        </button>
      </div>

      {/* Keys */}
      {tab === '123' ? (
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-8 gap-1">
            {TAB_123_TOP.map(renderKey)}
          </div>
          <div className="grid grid-cols-5 gap-1">
            {TAB_123_GRID.map(renderKey)}
          </div>
        </div>
      ) : tab === 'fx' ? (
        <div className="grid grid-cols-5 gap-1">
          {TAB_FX_GRID.map(renderKey)}
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-1">
          {TAB_REL_GRID.map(renderKey)}
        </div>
      )}
    </section>,
    document.body,
  );
}
