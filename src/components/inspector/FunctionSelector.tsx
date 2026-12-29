import { MathKatex } from '@/components/ui/MathKatex';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_FUNCTIONS, type BaseFnId, type BaseFunctionMeta } from '@/math';

const DEFAULT_MVP_FUNCTIONS = BASE_FUNCTIONS.filter((item) => item.tier === 'mvp');

export interface FunctionSelectorProps {
  value: BaseFnId;
  onChange: (fn: BaseFnId) => void;
  functions?: readonly BaseFunctionMeta[];
}

export function FunctionSelector({
  value,
  onChange,
  functions = DEFAULT_MVP_FUNCTIONS,
}: FunctionSelectorProps) {
  return (
    <section aria-labelledby="heading-base-fn" className="flex flex-col gap-2">
      <h2 id="heading-base-fn" className="title-4 text-ink">
        Función base
      </h2>

      <Tabs value={value} onValueChange={(next) => onChange(next as BaseFnId)}>
        <TabsList
          aria-label="Selector de función base"
          className="grid grid-cols-5 w-full bg-elevated"
        >
          {functions.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              aria-label={item.nameEs}
              title={item.nameEs}
              className="px-1.5 py-2"
            >
              <MathKatex latex={item.labelLatex} className="text-sm sm:text-base" />
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </section>
  );
}
