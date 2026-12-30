import { ArrowCounterClockwise } from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  formatPiPlain,
  parseNumericOrPi,
  type ParamKey,
  type TransformParams,
} from '@/math';
import { PARAM_BOUNDS, PI_H_BOUNDS } from '@/state/useLabState';
import { ParameterSlider } from './ParameterSlider';

export interface ParametersPanelProps {
  params: TransformParams;
  isAtDefaultParams: boolean;
  colorCoded: boolean;
  piMode: boolean;
  advancedMode: boolean;
  lockA?: boolean;
  hideAdvanced?: boolean;
  onChangeParam: (key: ParamKey, value: number) => void;
  onToggleAdvancedMode: () => void;
  onReset: () => void;
}

export function ParametersPanel({
  params,
  isAtDefaultParams,
  colorCoded,
  piMode,
  advancedMode,
  lockA = false,
  hideAdvanced = false,
  onChangeParam,
  onToggleAdvancedMode,
  onReset,
}: ParametersPanelProps) {
  return (
    <section aria-labelledby="heading-params" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 id="heading-params" className="title-4 text-ink">
          Parámetros
        </h2>

        <Tooltip delayDuration={180}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onReset}
              disabled={isAtDefaultParams}
              className="h-7 px-2.5 caption-4"
            >
              <ArrowCounterClockwise size={13} aria-hidden="true" />
              <span>Reiniciar</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">
            Restablecer parámetros y centrar plano (R)
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="flex flex-col gap-2">
        <ParameterSlider
          paramKey="a"
          symbol="a"
          label="Escala y reflexión"
          value={params.a}
          defaultValue={1}
          min={PARAM_BOUNDS.a.min}
          max={PARAM_BOUNDS.a.max}
          step={PARAM_BOUNDS.a.step}
          accentVar="var(--param-a)"
          colorCoded={colorCoded}
          disabled={lockA}
          hintTag={lockA ? 'fijo en Nivel 1' : undefined}
          onChange={(next) => onChangeParam('a', next)}
        />

        {advancedMode && !hideAdvanced && (
          <ParameterSlider
            paramKey="b"
            symbol="b"
            label="Escala y reflexión horizontal"
            value={params.b}
            defaultValue={1}
            min={PARAM_BOUNDS.b.min}
            max={PARAM_BOUNDS.b.max}
            step={PARAM_BOUNDS.b.step}
            accentVar="var(--param-b)"
            colorCoded={colorCoded}
            onChange={(next) => onChangeParam('b', next)}
          />
        )}

        <ParameterSlider
          paramKey="h"
          symbol="h"
          label="Desplazamiento horizontal"
          value={params.h}
          defaultValue={0}
          min={piMode ? PI_H_BOUNDS.min : PARAM_BOUNDS.h.min}
          max={piMode ? PI_H_BOUNDS.max : PARAM_BOUNDS.h.max}
          step={piMode ? PI_H_BOUNDS.step : PARAM_BOUNDS.h.step}
          accentVar="var(--param-h)"
          colorCoded={colorCoded}
          formatDisplay={piMode ? formatPiPlain : undefined}
          parseDraft={piMode ? parseNumericOrPi : undefined}
          hintTag={piMode ? 'paso π/4' : undefined}
          onChange={(next) => onChangeParam('h', next)}
        />

        <ParameterSlider
          paramKey="k"
          symbol="k"
          label="Desplazamiento vertical"
          value={params.k}
          defaultValue={0}
          min={PARAM_BOUNDS.k.min}
          max={PARAM_BOUNDS.k.max}
          step={PARAM_BOUNDS.k.step}
          accentVar="var(--param-k)"
          colorCoded={colorCoded}
          onChange={(next) => onChangeParam('k', next)}
        />
      </div>

      {!hideAdvanced && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline">
          <div className="flex items-center gap-2 min-w-0">
            <span className="caption-4 text-ink-muted">Modo avanzado</span>
            <Badge variant="b" className="px-1.5 py-0 font-mono">
              b
            </Badge>
          </div>

          <Switch
            checked={advancedMode}
            onCheckedChange={onToggleAdvancedMode}
            data-testid="toggle-advanced-mode"
            aria-label="Activar modo avanzado con parámetro b"
          />
        </div>
      )}
    </section>
  );
}
