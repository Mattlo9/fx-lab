import { Compass, Function as FunctionIcon, Moon, Sun, Target } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { ThemeMode } from '@/math';

export interface TopBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function TopBar({ theme, onToggleTheme }: TopBarProps) {
  return (
    <header className="h-12 shrink-0 border-b border-hairline bg-surface px-3 sm:px-4 flex items-center justify-between gap-3">
      {/* Brand */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="h-7 w-7 shrink-0 rounded-md border border-hairline bg-elevated flex items-center justify-center text-ink">
          <FunctionIcon size={16} weight="bold" aria-hidden="true" />
        </div>
        <div className="flex items-baseline gap-2 truncate">
          <span className="title-4 text-ink tracking-tight">fx lab</span>
          <span className="hidden md:inline caption-5 text-ink-muted truncate">
            Transformaciones de funciones
          </span>
        </div>
      </div>

      {/* Mode Switcher (Explorar active; Desafío queued for Phase 5) */}
      <nav
        aria-label="Modo de laboratorio"
        className="inline-flex items-center rounded-lg border border-hairline bg-canvas p-0.5 gap-0.5"
      >
        <span
          aria-current="page"
          className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-surface px-2.5 py-1 caption-3 text-ink select-none"
        >
          <Compass size={14} weight="bold" aria-hidden="true" />
          <span>Explorar</span>
        </span>

        <Tooltip delayDuration={180}>
          <TooltipTrigger asChild>
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1 caption-4 text-ink-muted opacity-55 cursor-not-allowed select-none"
            >
              <Target size={14} aria-hidden="true" />
              <span>Desafío</span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Modo desafío disponible en la Fase 5</TooltipContent>
        </Tooltip>
      </nav>

      {/* Utilities */}
      <div className="flex items-center gap-1.5">
        <Tooltip delayDuration={180}>
          <TooltipTrigger asChild>
            <Button
              variant="icon"
              size="icon"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
          </TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
