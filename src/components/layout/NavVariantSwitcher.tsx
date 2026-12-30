import { useEffect, useState } from 'react';
import { Layout, Minus } from '@phosphor-icons/react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  NAV_VARIANTS,
  getNavVariantMeta,
  parseNavVariant,
  type NavVariantId,
} from './navVariants';

export interface NavVariantSwitcherProps {
  value: NavVariantId;
  onChange: (variant: NavVariantId) => void;
}

export function NavVariantSwitcher({ value, onChange }: NavVariantSwitcherProps) {
  const [collapsed, setCollapsed] = useState(false);
  const activeMeta = getNavVariantMeta(value);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const next = parseNavVariant(event.key);
      if (!next) return;
      event.preventDefault();
      onChange(next);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onChange]);

  if (collapsed) {
    return (
      <div className="fixed bottom-3 right-3 z-40">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Mostrar selector de variantes"
          className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated/95 px-3 py-2 backdrop-blur-md caption-3 text-ink transition-[color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer"
        >
          <Layout size={14} weight="bold" aria-hidden="true" />
          <span className="font-mono tabular-nums">Nav {activeMeta.number}/4</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-3 right-3 z-40 max-w-[calc(100vw-24px)] rounded-xl border border-hairline bg-elevated/95 p-1 backdrop-blur-md flex items-center gap-1">
      <span className="hidden sm:inline caption-4 text-ink-muted px-2 whitespace-nowrap">
        Nav
      </span>

      <div
        role="group"
        aria-label="Selector de variante de navegación"
        className="flex items-center gap-1"
      >
        {NAV_VARIANTS.map((item) => {
          const isActive = value === item.id;
          return (
            <Tooltip key={item.id} delayDuration={180}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  data-testid={`nav-variant-${item.number}`}
                  aria-pressed={isActive}
                  onClick={() => onChange(item.id)}
                  className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 md:px-3 whitespace-nowrap transition-[color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer ${
                    isActive
                      ? 'bg-ink text-canvas caption-3'
                      : 'text-ink-muted hover:bg-hover hover:text-ink caption-4'
                  }`}
                >
                  <span className="font-mono tabular-nums">{item.number}</span>
                  <span className="hidden md:inline">{item.shortName}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="caption-3 text-ink">
                    {item.label} (Alt+{item.number})
                  </span>
                  <span className="caption-5 text-ink-muted">{item.description}</span>
                </div>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      <span className="h-4 w-px bg-hairline shrink-0" aria-hidden="true" />

      <Tooltip delayDuration={180}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Minimizar selector de variantes"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-[color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover hover:text-ink active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer"
          >
            <Minus size={14} weight="bold" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top">Minimizar vista previa</TooltipContent>
      </Tooltip>
    </div>
  );
}
