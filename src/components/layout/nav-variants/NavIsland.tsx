import {
  Check,
  Compass,
  DownloadSimple,
  Function as FunctionIcon,
  Link as LinkIcon,
  Moon,
  Sun,
  Target,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  ExportMenuContent,
  MobileMenuToggle,
  MobileNavDrawer,
  type TopBarVariantProps,
} from '../TopBarShared';

export function NavIsland({
  mode,
  theme,
  fn,
  challengeLevel,
  challengeStreak,
  onSelectMode,
  onToggleTheme,
  actions,
}: TopBarVariantProps) {
  const drawerId = 'nav-drawer-island';

  return (
    <header data-nav-variant="island" className="shrink-0 px-3 pt-3 sm:px-4">
      <div className="mx-auto flex w-fit max-w-full items-center gap-2 sm:gap-3 rounded-2xl border border-hairline bg-surface/85 p-2 backdrop-blur-md">
        {/* Brand */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-8 w-8 rounded-lg bg-ink text-canvas flex items-center justify-center shrink-0">
            <FunctionIcon size={16} weight="bold" aria-hidden="true" />
          </div>
          <span className="hidden sm:inline title-4 text-ink tracking-tight whitespace-nowrap">
            fx lab
          </span>
        </div>

        <span className="hidden sm:block h-4 w-px bg-hairline shrink-0" aria-hidden="true" />

        {/* Sliding Mode Switcher */}
        <nav
          aria-label="Modo de laboratorio"
          role="tablist"
          className="relative grid grid-cols-2 items-center rounded-lg border border-hairline bg-canvas p-0.5 shrink-0"
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-ink transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mode === 'challenge' ? 'translate-x-full' : 'translate-x-0'
            }`}
          />

          <button
            type="button"
            role="tab"
            data-testid="mode-explore"
            aria-selected={mode === 'explore'}
            onClick={() => onSelectMode('explore')}
            className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-md px-3 py-1 whitespace-nowrap cursor-pointer transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
              mode === 'explore' ? 'caption-3 text-canvas' : 'caption-4 text-ink-muted hover:text-ink'
            }`}
          >
            <Compass size={14} weight={mode === 'explore' ? 'bold' : 'regular'} aria-hidden="true" />
            <span>Explorar</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="mode-challenge"
            aria-selected={mode === 'challenge'}
            onClick={() => onSelectMode('challenge')}
            className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-md px-3 py-1 whitespace-nowrap cursor-pointer transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
              mode === 'challenge' ? 'caption-3 text-canvas' : 'caption-4 text-ink-muted hover:text-ink'
            }`}
          >
            <Target size={14} weight={mode === 'challenge' ? 'bold' : 'regular'} aria-hidden="true" />
            <span>Desafío</span>
          </button>
        </nav>

        <span className="hidden sm:block h-4 w-px bg-hairline shrink-0" aria-hidden="true" />

        {/* Desktop Utilities */}
        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <Tooltip delayDuration={180}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="btn-share"
                onClick={actions.handleShare}
                aria-label={actions.shared ? 'Enlace copiado' : 'Copiar enlace compartible'}
                className="h-8 rounded-lg px-2 caption-4"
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
                variant="secondary"
                size="sm"
                data-testid="btn-export"
                aria-label="Exportar gráfica"
                className="h-8 rounded-lg px-2 caption-4"
              >
                <DownloadSimple size={15} aria-hidden="true" />
                <span className="hidden md:inline">Exportar</span>
              </Button>
            </PopoverTrigger>
            <ExportMenuContent
              exportFeedback={actions.exportFeedback}
              exportError={actions.exportError}
              onExportPng={actions.handlePng}
              onExportSvg={actions.handleSvg}
            />
          </Popover>

          <Tooltip delayDuration={180}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onToggleTheme}
                aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
                className="h-8 w-8 rounded-lg"
              >
                {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
            </TooltipContent>
          </Tooltip>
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
        mode={mode}
        theme={theme}
        fn={fn}
        challengeLevel={challengeLevel}
        challengeStreak={challengeStreak}
        actions={actions}
        onToggleTheme={onToggleTheme}
      />
    </header>
  );
}
