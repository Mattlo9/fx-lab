import { ArrowCounterClockwise } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { ParamKey, TransformParams } from '@/math';
import { PARAM_BOUNDS } from '@/state/useLabState';
import { ParameterSlider } from './ParameterSlider';

export interface ParametersPanelProps {
  params: TransformParams;
  isAtDefaultParams: boolean;
  onChangeParam: (key: ParamKey, value: number) => void;
  onReset: () => void;
}

export function ParametersPanel({
  params,
  isAtDefaultParams,
  onChangeParam,
  onReset,
}: ParametersPanelProps) {
  return (
    <section aria-labelledby="heading-params" className="flex flex-col gap-3.5">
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
            Restablecer a=1, h=0, k=0 y centrar plano (R)
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="flex flex-col gap-3">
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
          onChange={(next) => onChangeParam('a', next)}
        />
        <ParameterSlider
          paramKey="h"
          symbol="h"
          label="Desplazamiento horizontal"
          value={params.h}
          defaultValue={0}
          min={PARAM_BOUNDS.h.min}
          max={PARAM_BOUNDS.h.max}
          step={PARAM_BOUNDS.h.step}
          accentVar="var(--param-h)"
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
          onChange={(next) => onChangeParam('k', next)}
        />
      </div>
    </section>
  );
}
