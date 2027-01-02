import { useMemo, useRef, useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { MathKatex } from '@/components/ui/MathKatex';
import {
  BASE_FUNCTIONS,
  CUSTOM_PRESETS,
  FUNCTION_CATEGORIES,
  customSpecToLatex,
  getFunctionMeta,
  type BaseFnId,
  type CustomParseResult,
  type DetectedFamilyTransform,
  type EquationForm,
  type ParamKey,
  type ParsedCustomFunction,
  type ThemeMode,
  type TransformParams,
  type WitnessPointRow,
} from '@/math';
import { DomainRangeCard } from './DomainRangeCard';
import { EquationCard } from './EquationCard';
import { FunctionSelector } from './FunctionSelector';
import { ParametersPanel } from './ParametersPanel';
import { WitnessPointsTable } from './WitnessPointsTable';

export type InspectorTab = 'transform' | 'function' | 'analysis';

const INSPECTOR_TABS: readonly { id: InspectorTab; label: string }[] = [
  { id: 'transform', label: 'Transformar' },
  { id: 'function', label: 'Función' },
  { id: 'analysis', label: 'Análisis' },
];

export interface InspectorPanelProps {
  fn: BaseFnId;
  customExpr: string;
  parsedCustom: CustomParseResult;
  customSpec: ParsedCustomFunction | null;
  params: TransformParams;
  colorCoded: boolean;
  theme: ThemeMode;
  piAxisEnabled: boolean;
  piMode: boolean;
  advancedMode: boolean;
  equationForm: EquationForm;
  showFormToggle: boolean;
  isAtDefaultParams: boolean;
  witnessRows: WitnessPointRow[];
  hoveredWitnessIndex: number | null;
  onChangeFn: (fn: BaseFnId) => void;
  onChangeCustomExpr: (expr: string) => void;
  onApplyDetectedFamily: (match: DetectedFamilyTransform) => void;
  onChangeParam: (key: ParamKey, value: number) => void;
  onChangeExpandedC: (c: number) => void;
  onChangeEquationForm: (form: EquationForm) => void;
  onToggleColorCoded: () => void;
  onToggleAdvancedMode: () => void;
  onResetParams: () => void;
  onHoverWitnessIndex: (index: number | null) => void;
}

export function InspectorPanel({
  fn,
  customExpr,
  parsedCustom,
  customSpec,
  params,
  colorCoded,
  theme,
  piAxisEnabled,
  piMode,
  advancedMode,
  equationForm,
  showFormToggle,
  isAtDefaultParams,
  witnessRows,
  hoveredWitnessIndex,
  onChangeFn,
  onChangeCustomExpr,
  onApplyDetectedFamily,
  onChangeParam,
  onChangeExpandedC,
  onChangeEquationForm,
  onToggleColorCoded,
  onToggleAdvancedMode,
  onResetParams,
  onHoverWitnessIndex,
}: InspectorPanelProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('transform');
  const tabRefs = useRef<Partial<Record<InspectorTab, HTMLButtonElement | null>>>({});

  const activeMeta = useMemo(() => getFunctionMeta(fn), [fn]);

  const matchedPreset = useMemo(() => {
    if (fn !== 'custom') return null;
    const trimmed = customExpr.trim();
    return CUSTOM_PRESETS.find((preset) => preset.expr === trimmed) ?? null;
  }, [fn, customExpr]);

  const summary = useMemo(() => {
    if (fn === 'custom') {
      if (!parsedCustom.ok) {
        return {
          eyebrow: 'Función base',
          title: 'Personalizada',
          detail: (
            <span className="caption-5 text-param-a truncate">Revisar expresión</span>
          ),
        };
      }
      if (customSpec?.kind === 'piecewise') {
        return {
          eyebrow: 'Personalizada',
          title: matchedPreset?.label ?? 'A trozos',
          detail: (
            <span className="caption-5 font-mono text-ink-muted shrink-0">
              {customSpec.cases.length} tramos
            </span>
          ),
        };
      }
      if (customSpec?.kind === 'expr') {
        const title = matchedPreset?.label ?? 'Personalizada';
        return {
          eyebrow: title === 'Personalizada' ? 'Función base' : 'Personalizada',
          title,
          detail: (
            <div className="min-w-0 overflow-hidden">
              <MathKatex
                latex={customSpecToLatex(customSpec)}
                className="text-xs text-ink-muted"
              />
            </div>
          ),
        };
      }
      return {
        eyebrow: 'Función base',
        title: 'Personalizada',
        detail: null,
      };
    }

    const categoryLabel =
      FUNCTION_CATEGORIES.find((cat) => cat.id === activeMeta.category)?.label ?? 'Función base';

    if (fn === 'poly') {
      return {
        eyebrow: categoryLabel,
        title: activeMeta.nameEs,
        detail: <span className="caption-5 font-mono text-ink-muted shrink-0">[-4, 4]</span>,
      };
    }

    return {
      eyebrow: categoryLabel,
      title: activeMeta.nameEs,
      detail: (
        <div className="min-w-0 overflow-hidden">
          <MathKatex latex={activeMeta.labelLatex} className="text-xs text-ink-muted" />
        </div>
      ),
    };
  }, [fn, parsedCustom.ok, customSpec, matchedPreset, activeMeta]);

  const handleSelectTab = (next: InspectorTab) => {
    setActiveTab(next);
    if (next !== 'analysis') {
      onHoverWitnessIndex(null);
    }
  };

  const handleApplyDetected = (match: DetectedFamilyTransform) => {
    onApplyDetectedFamily(match);
    handleSelectTab('transform');
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let targetIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      targetIndex = (index + 1) % INSPECTOR_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      targetIndex = (index - 1 + INSPECTOR_TABS.length) % INSPECTOR_TABS.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = INSPECTOR_TABS.length - 1;
    }
    if (targetIndex === null) return;
    event.preventDefault();
    const nextTab = INSPECTOR_TABS[targetIndex].id;
    handleSelectTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  return (
    <div className="rounded-xl border border-hairline bg-canvas flex flex-col flex-1 min-h-0 overflow-hidden">
      <EquationCard
        embedded
        fn={fn}
        customSpec={customSpec}
        params={params}
        colorCoded={colorCoded}
        theme={theme}
        piMode={piMode}
        equationForm={equationForm}
        showFormToggle={showFormToggle}
        onChangeEquationForm={onChangeEquationForm}
        onToggleColorCoded={onToggleColorCoded}
      />

      <div
        role="tablist"
        aria-label="Secciones del inspector"
        data-testid="inspector-tabs"
        className="grid grid-cols-3 border-b border-hairline bg-canvas shrink-0"
      >
        {INSPECTOR_TABS.map((tab, index) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              id={`inspector-tab-${tab.id}`}
              data-testid={`inspector-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`inspector-tabpanel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleSelectTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`py-2.5 caption-4 border-b-2 -mb-px transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink ${
                isActive
                  ? 'border-ink text-ink font-semibold'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`inspector-tabpanel-${activeTab}`}
        aria-labelledby={`inspector-tab-${activeTab}`}
        className="flex-1 min-h-0 lg:overflow-y-auto p-3.5"
      >
        {activeTab === 'transform' ? (
          <div className="flex flex-col gap-3.5">
            <div
              data-testid="active-fn-summary"
              className="rounded-lg bg-surface px-3 py-2 flex items-center justify-between gap-2.5"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="caption-5 text-ink-muted truncate">{summary.eyebrow}</span>
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    data-testid="active-fn-name"
                    className="caption-3 text-ink truncate shrink-0"
                  >
                    {summary.title}
                  </span>
                  {summary.detail}
                </div>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                data-testid="btn-edit-function"
                onClick={() => handleSelectTab('function')}
                className="h-7 px-2.5 caption-4 shrink-0"
              >
                <span>{fn === 'custom' ? 'Editar' : 'Cambiar'}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Button>
            </div>

            <ParametersPanel
              params={params}
              isAtDefaultParams={isAtDefaultParams}
              colorCoded={colorCoded}
              piMode={piMode}
              advancedMode={advancedMode}
              equationForm={equationForm}
              onChangeParam={onChangeParam}
              onChangeExpandedC={onChangeExpandedC}
              onToggleAdvancedMode={onToggleAdvancedMode}
              onReset={onResetParams}
            />

            <DomainRangeCard
              variant="compact"
              fn={fn}
              customSpec={customSpec}
              params={params}
              colorCoded={colorCoded}
              theme={theme}
              piMode={piMode}
            />
          </div>
        ) : activeTab === 'function' ? (
          <div className="flex flex-col gap-3.5">
            <FunctionSelector
              value={fn}
              onChange={onChangeFn}
              functions={BASE_FUNCTIONS}
              customExpr={customExpr}
              parsedCustom={parsedCustom}
              piAxisEnabled={piAxisEnabled}
              onChangeCustomExpr={onChangeCustomExpr}
              onApplyDetectedFamily={handleApplyDetected}
            />

            <Button
              type="button"
              variant="primary"
              size="sm"
              data-testid="btn-go-transform"
              onClick={() => handleSelectTab('transform')}
              className="w-full h-9 caption-3"
            >
              <span>Ir a Transformar</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <DomainRangeCard
              variant="spacious"
              fn={fn}
              customSpec={customSpec}
              params={params}
              colorCoded={colorCoded}
              theme={theme}
              piMode={piMode}
            />

            <WitnessPointsTable
              params={params}
              rows={witnessRows}
              colorCoded={colorCoded}
              advancedMode={advancedMode}
              hoveredIndex={hoveredWitnessIndex}
              onHoverIndex={onHoverWitnessIndex}
            />
          </div>
        )}
      </div>
    </div>
  );
}
