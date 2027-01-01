import { PencilSimple } from '@phosphor-icons/react';
import { MathKatex } from '@/components/ui/MathKatex';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BASE_FUNCTIONS,
  type BaseFnId,
  type BaseFunctionMeta,
  type CustomParseResult,
} from '@/math';
import { CustomFunctionEditor } from './CustomFunctionEditor';

export interface FunctionSelectorProps {
  value: BaseFnId;
  onChange: (fn: BaseFnId) => void;
  functions?: readonly BaseFunctionMeta[];
  hideCustom?: boolean;
  customExpr?: string;
  parsedCustom?: CustomParseResult;
  onChangeCustomExpr?: (expr: string) => void;
}

export function FunctionSelector({
  value,
  onChange,
  functions = BASE_FUNCTIONS,
  hideCustom = false,
  customExpr,
  parsedCustom,
  onChangeCustomExpr,
}: FunctionSelectorProps) {
  const isSevenLayout = functions.length === 7;
  const isCustomActive = value === 'custom';

  return (
    <section aria-labelledby="heading-base-fn" className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="heading-base-fn" className="title-4 text-ink">
          Función base
        </h2>

        {!hideCustom && (
          <button
            type="button"
            data-testid="btn-custom-fn"
            aria-pressed={isCustomActive}
            onClick={() => onChange('custom')}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 caption-4 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
              isCustomActive
                ? 'border-ink bg-ink text-canvas font-semibold'
                : 'border-hairline bg-elevated text-ink-muted hover:bg-hover hover:text-ink'
            }`}
          >
            <PencilSimple size={12} weight={isCustomActive ? 'bold' : 'regular'} aria-hidden="true" />
            <span>Personalizada</span>
          </button>
        )}
      </div>

      <Tabs value={value} onValueChange={(next) => onChange(next as BaseFnId)}>
        <TabsList
          aria-label="Selector de función base"
          className={`grid w-full bg-elevated gap-0.5 p-0.5 ${
            isSevenLayout ? 'grid-cols-12' : 'grid-cols-5'
          }`}
        >
          {functions.map((item, idx) => {
            const spanClass = isSevenLayout ? (idx < 4 ? 'col-span-3' : 'col-span-4') : '';
            return (
              <TabsTrigger
                key={item.id}
                value={item.id}
                aria-label={item.nameEs}
                title={item.nameEs}
                className={`px-1.5 py-1.5 min-h-[34px] ${spanClass}`}
              >
                <MathKatex latex={item.labelLatex} className="text-sm" />
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      {isCustomActive && !hideCustom && customExpr !== undefined && parsedCustom && onChangeCustomExpr && (
        <CustomFunctionEditor
          expr={customExpr}
          parsed={parsedCustom}
          onChangeExpr={onChangeCustomExpr}
        />
      )}
    </section>
  );
}
