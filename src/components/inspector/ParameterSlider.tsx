import { useEffect, useRef, useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { clamp, formatFixed, type ParamKey } from '@/math';

export type SliderKey = ParamKey | 'c';

export interface ParameterSliderProps {
  paramKey: SliderKey;
  symbol: string;
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  accentVar: string;
  colorCoded?: boolean;
  formatDisplay?: (value: number) => string;
  parseDraft?: (raw: string) => number | null;
  hintTag?: string;
  alwaysShowHint?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onChange: (value: number) => void;
}

function defaultFormatBadge(value: number): string {
  const hasHundredths = Math.abs(value * 10 - Math.round(value * 10)) > 1e-4;
  return formatFixed(value, hasHundredths ? 2 : 1);
}

function defaultParseDraft(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (normalized === '') return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function ParameterSlider({
  paramKey,
  symbol,
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  accentVar,
  colorCoded = true,
  formatDisplay = defaultFormatBadge,
  parseDraft = defaultParseDraft,
  hintTag,
  alwaysShowHint = false,
  disabled = false,
  disabledReason = 'Bloqueado en este nivel',
  onChange,
}: ParameterSliderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const effectiveAccent = colorCoded ? accentVar : 'var(--ink-primary)';
  const displayText = formatDisplay(value);

  useEffect(() => {
    if (disabled && isEditing) {
      setIsEditing(false);
      setError(null);
    }
  }, [disabled, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = () => {
    if (disabled) return;
    setDraft(displayText);
    setError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setError(null);
  };

  const commitDraft = () => {
    const parsed = parseDraft(draft);
    if (parsed === null || !Number.isFinite(parsed)) {
      setError('Ingresa un número válido');
      return;
    }
    const clamped = clamp(parsed, min, max);
    onChange(clamped);
    setIsEditing(false);
    setError(null);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitDraft();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEditing();
    }
  };

  const defaultPercent = ((defaultValue - min) / (max - min)) * 100;

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onDoubleClick={() => {
            if (!disabled) onChange(defaultValue);
          }}
          title={
            disabled
              ? disabledReason
              : `Doble clic para restablecer ${symbol} a ${defaultValue}`
          }
          className="inline-flex items-center gap-2 text-left min-w-0 cursor-default"
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: effectiveAccent }}
            aria-hidden="true"
          />
          <span className="font-mono title-4 text-ink shrink-0">{symbol}</span>
          <span className="caption-4 text-ink-muted truncate">{label}</span>
          {hintTag && (
            <span
              className={`${alwaysShowHint ? 'inline-flex' : 'hidden sm:inline-flex'} shrink-0 rounded border border-hairline bg-elevated px-1 py-0 caption-5 text-ink-muted font-mono`}
            >
              {hintTag}
            </span>
          )}
        </button>

        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            inputMode={parseDraft !== defaultParseDraft ? 'text' : 'decimal'}
            value={draft}
            aria-label={`Editar valor de ${symbol}`}
            aria-invalid={error !== null}
            data-testid={`param-input-${paramKey}`}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleInputKeyDown}
            onBlur={commitDraft}
            className={`w-20 rounded-md border bg-elevated px-2 py-0.5 text-right font-mono caption-3 tabular-nums text-ink focus-visible:outline-none focus-visible:ring-2 ${
              error
                ? 'border-param-a focus-visible:ring-param-a'
                : 'border-hairline focus-visible:ring-ink'
            }`}
          />
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={startEditing}
            data-testid={`param-badge-${paramKey}`}
            aria-label={`Valor de ${symbol}: ${displayText}.${disabled ? ` ${disabledReason}.` : ' Clic para editar.'}`}
            title={disabled ? disabledReason : 'Clic para escribir un valor exacto'}
            className="min-w-[54px] rounded-md border border-hairline bg-elevated px-2 py-0.5 text-right font-mono caption-3 tabular-nums text-ink transition-colors duration-200 hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-55 disabled:cursor-not-allowed disabled:hover:bg-elevated cursor-pointer"
          >
            {displayText}
          </button>
        )}
      </div>

      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-px bg-axis-line/70 z-0"
          style={{ left: `${defaultPercent}%` }}
        />
        <Slider
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={[value]}
          onValueChange={([next]) => {
            if (isEditing) cancelEditing();
            onChange(next);
          }}
          accentColor={effectiveAccent}
          aria-label={`Parámetro ${symbol} (${label})`}
          className="relative z-10"
        />
      </div>

      {error && (
        <span role="alert" className="caption-5 text-param-a text-right">
          {error}
        </span>
      )}
    </div>
  );
}
