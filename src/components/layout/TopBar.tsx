import {
  Check,
  DownloadSimple,
  Link as LinkIcon,
  Moon,
  Sun,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { BaseFnId, ThemeMode } from '@/math';
import { ExportMenuContent, MobileMenuToggle, MobileNavDrawer } from './TopBarShared';
import { useTopBarActions } from './useTopBarActions';

export interface TopBarProps {
  theme: ThemeMode;
  fn?: BaseFnId;
  onToggleTheme: () => void;
  onCopyShareUrl: () => Promise<boolean>;
  onExportPng: () => Promise<void>;
  onExportSvg: () => void;
}

export function TopBar({
  theme,
  fn = 'quad',
  onToggleTheme,
  onCopyShareUrl,
  onExportPng,
  onExportSvg,
}: TopBarProps) {
  const actions = useTopBarActions({
    onCopyShareUrl,
    onExportPng,
    onExportSvg,
  });

  const drawerId = 'nav-drawer';

  return (
    <header className="w-full shrink-0 border-b border-hairline bg-surface px-3 py-2 sm:px-4">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Monogram */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            aria-label="fx lab"
            className="h-8 w-8 rounded-lg bg-ink text-canvas flex items-center justify-center font-mono caption-3 shrink-0 select-none"
          >
            f(x)
          </div>
        </div>

        {/* Right: Utilities (Desktop) */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <Tooltip delayDuration={180}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="btn-share"
                onClick={actions.handleShare}
                aria-label={actions.shared ? 'Enlace copiado' : 'Copiar enlace compartible'}
                className="h-8 rounded-lg px-2 caption-4 text-ink"
              >
                {actions.shared ? (
                  <>
                    <Check size={15} weight="bold" className="text-param-k" aria-hidden="true" />
                    <span className="hidden md:inline text-param-k">Copiado</span>
                  </>
                ) : (
                  <>
                    <LinkIcon size={15} aria-hidden="true" />
                    <span className="hidden md:inline">Compartir</span>
                  </>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {actions.shared ? 'Enlace copiado' : 'Copiar enlace'}
            </TooltipContent>
          </Tooltip>

          <Popover open={actions.exportOpen} onOpenChange={actions.setExportOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="primary"
                size="sm"
                data-testid="btn-export"
                aria-label="Exportar gráfica"
                className="h-8 rounded-lg px-3 caption-3"
              >
                <DownloadSimple size={15} weight="bold" aria-hidden="true" />
                <span>Exportar</span>
              </Button>
            </PopoverTrigger>
            <ExportMenuContent
              exportFeedback={actions.exportFeedback}
              exportError={actions.exportError}
              onExportPng={actions.handlePng}
              onExportSvg={actions.handleSvg}
            />
          </Popover>

          <span className="h-5 w-px bg-hairline shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
            className="inline-flex items-center rounded-lg border border-hairline bg-canvas p-0.5 gap-0.5 cursor-pointer transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <span
              className={`h-7 w-7 rounded-md flex items-center justify-center transition-[color,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                theme === 'light'
                  ? 'border border-hairline bg-elevated text-ink'
                  : 'border border-transparent text-ink-muted dark:text-ink/70'
              }`}
              aria-hidden="true"
            >
              <Sun size={14} weight={theme === 'light' ? 'bold' : 'regular'} />
            </span>
            <span
              className={`h-7 w-7 rounded-md flex items-center justify-center transition-[color,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                theme === 'dark'
                  ? 'border border-hairline bg-elevated text-ink'
                  : 'border border-transparent text-ink-muted dark:text-ink/70'
              }`}
              aria-hidden="true"
            >
              <Moon size={14} weight={theme === 'dark' ? 'bold' : 'regular'} />
            </span>
          </button>
        </div>

        {/* Mobile Toggle */}
        <MobileMenuToggle
          open={actions.mobileMenuOpen}
          controlsId={drawerId}
          onClick={() => actions.setMobileMenuOpen(!actions.mobileMenuOpen)}
        />
      </div>

      <MobileNavDrawer
        id={drawerId}
        open={actions.mobileMenuOpen}
        onClose={() => actions.setMobileMenuOpen(false)}
        theme={theme}
        fn={fn}
        actions={actions}
        onToggleTheme={onToggleTheme}
      />
    </header>
  );
}
