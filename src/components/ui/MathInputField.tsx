import { useCallback, useEffect, useRef, useState } from 'react';
import {
  conditionToMathLiveLatex,
  customSpecToLatex,
  exprToMathLiveLatex,
  latexToCustomCondition,
  latexToCustomExpr,
  parseCustomFunction,
} from '@/math';
import type { MathfieldElement } from 'mathlive';

export type MathFieldKind = 'expr' | 'cond';

export interface MathFieldHandle {
  insertSnippet: (latex: string, fallbackText: string, fallbackBackOffset?: number) => void;
  moveLeft: () => void;
  moveRight: () => void;
  backspace: () => void;
  clear: () => void;
  focus: () => void;
}

export interface MathInputFieldProps {
  value: string;
  kind: MathFieldKind;
  placeholder?: string;
  ariaLabel: string;
  ariaInvalid?: boolean;
  testId?: string;
  isTouchDevice?: boolean;
  compact?: boolean;
  className?: string;
  onChange: (nextCustomValue: string) => void;
  onPastePiecewise?: (rawPiecewise: string) => void;
  onActiveField?: (handle: MathFieldHandle, kind: MathFieldKind) => void;
  onTouchFocus?: () => void;
}

let mathLiveLoadPromise: Promise<typeof import('mathlive')> | null = null;

function canUseMathLive(): boolean {
  if (typeof window === 'undefined' || typeof customElements === 'undefined') {
    return false;
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  return !/jsdom/i.test(ua);
}

function loadMathLive(): Promise<typeof import('mathlive')> {
  if (!mathLiveLoadPromise) {
    mathLiveLoadPromise = Promise.all([
      import('mathlive'),
      import('mathlive/fonts.css'),
    ]).then(([ml]) => {
      ml.MathfieldElement.fontsDirectory = null;
      ml.MathfieldElement.soundsDirectory = null;
      return ml;
    });
  }
  return mathLiveLoadPromise;
}

function translateFromLatex(latex: string, kind: MathFieldKind): string {
  return kind === 'cond' ? latexToCustomCondition(latex) : latexToCustomExpr(latex);
}

function translateToLatex(rawValue: string, kind: MathFieldKind): string {
  return kind === 'cond'
    ? conditionToMathLiveLatex(rawValue)
    : exprToMathLiveLatex(rawValue);
}

export function MathInputField({
  value,
  kind,
  placeholder,
  ariaLabel,
  ariaInvalid = false,
  testId,
  isTouchDevice = false,
  compact = false,
  className = '',
  onChange,
  onPastePiecewise,
  onActiveField,
  onTouchFocus,
}: MathInputFieldProps) {
  const [useMathLive, setUseMathLive] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mfRef = useRef<MathfieldElement | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const lastEmittedRef = useRef<string | null>(null);
  const onChangeRef = useRef(onChange);
  const onPastePiecewiseRef = useRef(onPastePiecewise);
  const onActiveFieldRef = useRef(onActiveField);
  const onTouchFocusRef = useRef(onTouchFocus);
  const valueRef = useRef(value);
  const kindRef = useRef(kind);

  onChangeRef.current = onChange;
  onPastePiecewiseRef.current = onPastePiecewise;
  onActiveFieldRef.current = onActiveField;
  onTouchFocusRef.current = onTouchFocus;
  valueRef.current = value;
  kindRef.current = kind;

  // Attempt lazy-load of MathLive on real browsers only
  useEffect(() => {
    if (!canUseMathLive()) return;
    let active = true;
    loadMathLive()
      .then(() => {
        if (active) setUseMathLive(true);
      })
      .catch(() => {
        // Keep accessible text <input> fallback if chunk loading fails
      });
    return () => {
      active = false;
    };
  }, []);

  const buildFallbackHandle = useCallback(
    (): MathFieldHandle => ({
      insertSnippet: (_latex, fallbackText, fallbackBackOffset = 0) => {
        const input = fallbackInputRef.current;
        const current = valueRef.current;
        const start = input?.selectionStart ?? current.length;
        const end = input?.selectionEnd ?? current.length;
        const next = `${current.slice(0, start)}${fallbackText}${current.slice(end)}`;
        const nextCursor = start + fallbackText.length - fallbackBackOffset;
        onChangeRef.current(next);
        if (input) {
          requestAnimationFrame(() => {
            input.focus();
            input.setSelectionRange(nextCursor, nextCursor);
          });
        }
      },
      moveLeft: () => {
        const input = fallbackInputRef.current;
        if (!input) return;
        const pos = Math.max(0, (input.selectionStart ?? valueRef.current.length) - 1);
        input.focus();
        input.setSelectionRange(pos, pos);
      },
      moveRight: () => {
        const input = fallbackInputRef.current;
        if (!input) return;
        const pos = Math.min(valueRef.current.length, (input.selectionEnd ?? 0) + 1);
        input.focus();
        input.setSelectionRange(pos, pos);
      },
      backspace: () => {
        const input = fallbackInputRef.current;
        const current = valueRef.current;
        const start = input?.selectionStart ?? current.length;
        const end = input?.selectionEnd ?? current.length;
        if (start !== end) {
          const next = `${current.slice(0, start)}${current.slice(end)}`;
          onChangeRef.current(next);
          return;
        }
        if (start === 0) return;
        const next = `${current.slice(0, start - 1)}${current.slice(end)}`;
        onChangeRef.current(next);
        if (input) {
          requestAnimationFrame(() => {
            input.focus();
            input.setSelectionRange(start - 1, start - 1);
          });
        }
      },
      clear: () => {
        onChangeRef.current('');
        fallbackInputRef.current?.focus();
      },
      focus: () => {
        fallbackInputRef.current?.focus();
      },
    }),
    [],
  );

  const fallbackHandleRef = useRef<MathFieldHandle | null>(null);
  if (!fallbackHandleRef.current) {
    fallbackHandleRef.current = buildFallbackHandle();
  }

  // Register fallback handle initially so quick-bar / keypad work even before manual focus
  useEffect(() => {
    if (!useMathLive && fallbackHandleRef.current) {
      onActiveFieldRef.current?.(fallbackHandleRef.current, kind);
    }
  }, [useMathLive, kind]);

  // Mount and wire <math-field> imperatively once MathLive has lazy-loaded
  useEffect(() => {
    if (!useMathLive || !hostRef.current) return;
    const host = hostRef.current;
    const mf = document.createElement('math-field') as MathfieldElement;

    // Set attributes and append to DOM first so connectedCallback initializes _mathfield
    mf.setAttribute('math-virtual-keyboard-policy', 'manual');
    if (placeholder) {
      mf.setAttribute('placeholder', placeholder);
    }
    mf.setAttribute('aria-label', ariaLabel);
    if (ariaInvalid) {
      mf.setAttribute('aria-invalid', 'true');
    }
    if (testId) {
      mf.setAttribute('data-testid', testId);
    }
    if (isTouchDevice) {
      mf.setAttribute('inputmode', 'none');
    }
    if (compact) {
      mf.style.fontSize = '0.9rem';
    }

    host.innerHTML = '';
    host.appendChild(mf);

    mf.mathVirtualKeyboardPolicy = 'manual';
    mf.menuItems = [];
    mf.smartFence = true;
    mf.smartSuperscript = true;
    mf.inlineShortcuts = {
      ...mf.inlineShortcuts,
      log2: '\\log_2(#?)',
      floor: '\\lfloor #? \\rfloor',
      ceil: '\\lceil #? \\rceil',
      abs: '\\left|#?\\right|',
      '<=': '\\le',
      '>=': '\\ge',
      '!=': '\\neq',
    };

    const initialLatex = translateToLatex(valueRef.current, kindRef.current);
    mf.setValue(initialLatex, { silenceNotifications: true });
    lastEmittedRef.current = valueRef.current;

    const emitCurrentValue = () => {
      const nextCustom = translateFromLatex(mf.value, kindRef.current);
      if (nextCustom !== lastEmittedRef.current) {
        lastEmittedRef.current = nextCustom;
        onChangeRef.current(nextCustom);
      }
    };

    const handle: MathFieldHandle = {
      insertSnippet: (latex) => {
        mf.focus();
        mf.insert(latex, { selectionMode: 'placeholder' });
        emitCurrentValue();
      },
      moveLeft: () => {
        mf.focus();
        mf.executeCommand('moveToPreviousChar');
      },
      moveRight: () => {
        mf.focus();
        mf.executeCommand('moveToNextChar');
      },
      backspace: () => {
        mf.focus();
        mf.executeCommand('deleteBackward');
        emitCurrentValue();
      },
      clear: () => {
        mf.setValue('', { silenceNotifications: true });
        lastEmittedRef.current = '';
        onChangeRef.current('');
        mf.focus();
      },
      focus: () => {
        mf.focus();
      },
    };

    const onInput = () => {
      emitCurrentValue();
    };

    const onFocus = () => {
      onActiveFieldRef.current?.(handle, kindRef.current);
      if (isTouchDevice) {
        onTouchFocusRef.current?.();
      }
    };

    const onPaste = (event: Event) => {
      const clipEvent = event as ClipboardEvent;
      const pasted = clipEvent.clipboardData?.getData('text/plain')?.trim();
      if (!pasted) return;

      if (kindRef.current === 'expr') {
        if (pasted.startsWith('{') && pasted.includes(';') && onPastePiecewiseRef.current) {
          clipEvent.preventDefault();
          onPastePiecewiseRef.current(pasted);
          return;
        }
        const parsed = parseCustomFunction(pasted);
        if (parsed.ok && parsed.spec.kind === 'expr') {
          clipEvent.preventDefault();
          mf.insert(customSpecToLatex(parsed.spec), { selectionMode: 'after' });
          emitCurrentValue();
        }
        return;
      }

      if (kindRef.current === 'cond') {
        const condLatex = conditionToMathLiveLatex(pasted);
        if (condLatex) {
          clipEvent.preventDefault();
          mf.insert(condLatex, { selectionMode: 'after' });
          emitCurrentValue();
        }
      }
    };

    mf.addEventListener('input', onInput);
    mf.addEventListener('focus', onFocus);
    mf.addEventListener('paste', onPaste);

    mfRef.current = mf;
    onActiveFieldRef.current?.(handle, kindRef.current);

    return () => {
      mf.removeEventListener('input', onInput);
      mf.removeEventListener('focus', onFocus);
      mf.removeEventListener('paste', onPaste);
      host.innerHTML = '';
      mfRef.current = null;
    };
  }, [useMathLive, isTouchDevice, compact]);

  // Keep dynamic ARIA / test attributes in sync without remounting MathLive
  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.setAttribute('aria-label', ariaLabel);
    if (ariaInvalid) {
      mf.setAttribute('aria-invalid', 'true');
    } else {
      mf.removeAttribute('aria-invalid');
    }
    if (testId) {
      mf.setAttribute('data-testid', testId);
    }
    if (placeholder) {
      mf.setAttribute('placeholder', placeholder);
    }
  }, [ariaLabel, ariaInvalid, testId, placeholder]);

  // Sync external updates (presets, URL hydration, mode switches) into MathLive without clobbering typing
  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return;
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    mf.setValue(translateToLatex(value, kind), { silenceNotifications: true });
  }, [value, kind]);

  if (useMathLive) {
    return (
      <div
        ref={hostRef}
        className={`w-full min-w-0 flex items-center ${className}`}
      />
    );
  }

  return (
    <input
      ref={fallbackInputRef}
      type="text"
      data-testid={testId}
      aria-label={ariaLabel}
      aria-invalid={ariaInvalid}
      value={value}
      placeholder={placeholder}
      spellCheck={false}
      autoComplete="off"
      inputMode={isTouchDevice ? 'none' : undefined}
      onFocus={() => {
        if (fallbackHandleRef.current) {
          onActiveFieldRef.current?.(fallbackHandleRef.current, kind);
        }
        if (isTouchDevice) {
          onTouchFocusRef.current?.();
        }
      }}
      onChange={(e) => {
        const next = e.target.value;
        if (kind === 'expr' && next.trim().startsWith('{') && next.includes(';') && onPastePiecewise) {
          onPastePiecewise(next);
          return;
        }
        onChange(next);
      }}
      className={`w-full min-w-0 bg-transparent font-mono text-ink placeholder:text-ink-muted/60 focus:outline-none ${
        compact ? 'caption-4' : 'caption-3'
      } ${className}`}
    />
  );
}
