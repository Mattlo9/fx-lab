import { useEffect, useMemo, useState } from 'react';
import { MathKatex } from '@/components/ui/MathKatex';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BASE_FUNCTIONS,
  FUNCTION_CATEGORIES,
  POLY_VERTICES,
  formatNumber,
  getFunctionMeta,
  type BaseFnId,
  type BaseFunctionMeta,
  type CustomParseResult,
  type DetectedFamilyTransform,
  type FunctionCategory,
} from '@/math';
import { CustomFunctionEditor } from './CustomFunctionEditor';

export interface FunctionSelectorProps {
  value: BaseFnId;
  onChange: (fn: BaseFnId) => void;
  functions?: readonly BaseFunctionMeta[];
  customExpr?: string;
  parsedCustom?: CustomParseResult;
  piAxisEnabled?: boolean;
  onChangeCustomExpr?: (expr: string) => void;
  onApplyDetectedFamily?: (match: DetectedFamilyTransform) => void;
}

const CUSTOM_CATEGORY_TAB: { id: FunctionCategory; label: string } = {
  id: 'custom',
  label: 'Personalizada',
};

export function FunctionSelector({
  value,
  onChange,
  functions = BASE_FUNCTIONS,
  customExpr,
  parsedCustom,
  piAxisEnabled = true,
  onChangeCustomExpr,
  onApplyDetectedFamily,
}: FunctionSelectorProps) {
  const activeMeta = useMemo(() => getFunctionMeta(value), [value]);
  const [activeCategory, setActiveCategory] = useState<FunctionCategory>(activeMeta.category);

  // Sync visible category automatically whenever value changes externally (URL, detected family, etc.)
  useEffect(() => {
    setActiveCategory(activeMeta.category);
  }, [value, activeMeta.category]);

  const categories = useMemo(
    () => [...FUNCTION_CATEGORIES, CUSTOM_CATEGORY_TAB],
    [],
  );

  const categoryFunctions = useMemo(
    () => functions.filter((item) => item.category === activeCategory),
    [functions, activeCategory],
  );

  const isSevenLayout = categoryFunctions.length === 7;
  const gridColsClass = isSevenLayout
    ? 'grid-cols-12'
    : categoryFunctions.length === 5
      ? 'grid-cols-5'
      : categoryFunctions.length === 4
        ? 'grid-cols-4'
        : categoryFunctions.length <= 3
          ? 'grid-cols-3'
          : 'grid-cols-4';

  const handleSelectCategory = (category: FunctionCategory) => {
    setActiveCategory(category);
    if (category === 'custom') {
      if (value !== 'custom') {
        onChange('custom');
      }
      return;
    }
    const items = functions.filter((item) => item.category === category);
    if (items.length === 1 && items[0].id !== value) {
      onChange(items[0].id);
    }
  };

  return (
    <section aria-labelledby="heading-base-fn" className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="heading-base-fn" className="title-4 text-ink">
          Función base
        </h2>
        <span data-testid="active-fn-name" className="caption-4 text-ink-muted truncate">
          {activeMeta.nameEs}
        </span>
      </div>

      {/* Category Switcher */}
      <div
        role="group"
        aria-label="Categoría de función"
        className="grid grid-cols-4 gap-1 rounded-lg bg-surface p-1"
      >
        {categories.map((category) => {
          const isSelected = activeCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              data-testid={
                category.id === 'custom' ? 'fn-category-custom' : `fn-category-${category.id}`
              }
              aria-pressed={isSelected}
              onClick={() => handleSelectCategory(category.id)}
              className={`rounded-md border px-1 py-1.5 text-[11px] sm:caption-4 whitespace-nowrap transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink truncate ${
                isSelected
                  ? 'border-hairline/70 bg-elevated text-ink font-semibold shadow-2xs'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {category.label}
            </button>
          );
        })}
      </div>

      {/* Category Content */}
      {activeCategory === 'custom' ? (
        customExpr !== undefined &&
        parsedCustom &&
        onChangeCustomExpr && (
          <CustomFunctionEditor
            expr={customExpr}
            parsed={parsedCustom}
            piAxisEnabled={piAxisEnabled}
            onChangeExpr={onChangeCustomExpr}
            onApplyDetectedFamily={onApplyDetectedFamily}
          />
        )
      ) : activeCategory === 'graphical' ? (
        <div
          data-testid="poly-reference-card"
          className="rounded-lg bg-surface px-3 py-2.5 flex flex-col gap-1"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="caption-3 text-ink flex items-center gap-1.5">
              <MathKatex latex="f(x)" className="text-sm" />
              <span className="caption-5 text-ink-muted">sin fórmula</span>
            </span>
            <span className="caption-5 font-mono text-ink-muted">[-4, 4]</span>
          </div>
          <p className="font-mono caption-4 tabular-nums text-ink-muted leading-snug">
            {POLY_VERTICES.map((v) => `(${formatNumber(v.x)}, ${formatNumber(v.y)})`).join(' · ')}
          </p>
        </div>
      ) : (
        <Tabs value={value} onValueChange={(next) => onChange(next as BaseFnId)}>
          <TabsList
            aria-label="Selector de función base"
            className={`grid w-full border-transparent bg-surface gap-1 p-1 ${gridColsClass}`}
          >
            {categoryFunctions.map((item, idx) => {
              const spanClass = isSevenLayout ? (idx < 4 ? 'col-span-3' : 'col-span-4') : '';
              return (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  aria-label={item.nameEs}
                  title={item.nameEs}
                  className={`px-1.5 py-1.5 min-h-[38px] rounded-md data-[state=active]:border-ink data-[state=active]:bg-ink data-[state=active]:text-canvas ${spanClass}`}
                >
                  <MathKatex latex={item.labelLatex} className="text-sm" />
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      )}
    </section>
  );
}
