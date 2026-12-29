import { MathKatex } from '@/components/ui/MathKatex';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_FUNCTIONS, type BaseFnId, type BaseFunctionMeta } from '@/math';

export interface FunctionSelectorProps {
  value: BaseFnId;
  onChange: (fn: BaseFnId) => void;
  functions?: readonly BaseFunctionMeta[];
}

export function FunctionSelector({
  value,
  onChange,
  functions = BASE_FUNCTIONS,
}: FunctionSelectorProps) {
  const isSevenLayout = functions.length === 7;

  return (
    <section aria-labelledby="heading-base-fn" className="flex flex-col gap-1.5">
      <h2 id="heading-base-fn" className="title-4 text-ink">
        Función base
      </h2>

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
    </section>
  );
}
