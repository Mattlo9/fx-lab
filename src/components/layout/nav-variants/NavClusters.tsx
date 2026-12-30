import {
  Check,
  Compass,
  DownloadSimple,
  Flame,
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
  FN_MONO_LABELS,
  MobileMenuToggle,
  MobileNavDrawer,
  type TopBarVariantProps,
} from '../TopBarShared';

export function NavClusters({
  mode,
  theme,
  fn,
  challengeLevel,
  challengeStreak,
  onSelectMode,
  onToggleTheme,
  actions,
}: TopBarVariantProps) {
  const drawerId = 'nav-drawer-clusters';

  return (
    <header
      data-nav-variant="clusters"
      className="shrink-0 px-3 pt-3 sm:px-4 flex items-center justify-between gap-2"
    >
      {/* Left Island: Brand + Live Context */}
      <div className="flex items-center gap-2 rounded-xl border border-hairline bg-surface p-1 sm:pr-3 min-w-0">
        <div className="h-8 w-8 rounded-lg border border-hairline bg-elevated flex items-center justify-center text-ink shrink-0">
          <FunctionIcon size={16} weight="bold" aria-hidden="true" />
        </div>
        <span className="hidden sm:inline title-4 text-ink tracking-tight whitespace-nowrap">
          fx lab
        </span>

        {mode === 'explore' ? (
          <span className="hidden md:inline-flex items-center gap-1 rounded-md border border-hairline bg-elevated px-2 py-0.5 font-mono caption-4 tabular-nums text-ink-muted whitespace-nowrap">
            f(x) = {FN_MONO_LABELS[fn]}
          </span>
        ) : (
          <span className="hidden md:inline-flex items-center gap-1 rounded-md border border-hairline bg-elevated px-2 py-0.5 font-mono caption-4 tabular-nums text-ink-muted whitespace-nowrap">
            <Flame
              size={12}
              weight={challengeStreak > 0 ? 'fill' : 'regular'}
              className={challengeStreak > 0 ? 'text-param-a' : 'text-ink-muted'}
              aria-hidden="true"
            />
            <span>
              Nivel {challengeLevel} · Racha {challengeStreak}
            </span>
          </span>
        )}
      </div>

      {/* Center Island: Mode Switcher */}
      <nav
        aria-label="Modo de laboratorio"
        role="tablist"
        className="inline-flex items-center gap-1 rounded-xl border border-hairline bg-surface p-1 shrink-0"
      >
        <button
          type="button"
          role="tab"
          data-testid="mode-explore"
          aria-selected={mode === 'explore'}
          onClick={() => onSelectMode('explore')}
          className={`inline-flex items-center gap-2 rounded-lg border px-2 sm:px-3 py-1 whitespace-nowrap transition-[color,background-color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
            mode === 'explore'
              ? 'border-hairline bg-elevated caption-3 text-ink'
              : 'border-transparent bg-transparent caption-4 text-ink-muted hover:bg-hover hover:text-ink'
          }`}
        >
          {mode === 'explore' ? (
            <span className="h-1.5 w-1.5 rounded-full bg-param-h shrink-0" aria-hidden="true" />
          ) : (
            <Compass size={14} aria-hidden="true" />
          )}
          <span>Explorar</span>
        </button>

        <button
          type="button"
          role="tab"
          data-testid="mode-challenge"
          aria-selected={mode === 'challenge'}
          onClick={() => onSelectMode('challenge')}
          className={`inline-flex items-center gap-2 rounded-lg border px-2 sm:px-3 py-1 whitespace-nowrap transition-[color,background-color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
            mode === 'challenge'
              ? 'border-hairline bg-elevated caption-3 text-ink'
              : 'border-transparent bg-transparent caption-4 text-ink-muted hover:bg-hover hover:text-ink'
          }`}
        >
          {mode === 'challenge' ? (
            <span className="h-1.5 w-1.5 rounded-full bg-param-a shrink-0" aria-hidden="true" />
          ) : (
            <Target size={14} aria-hidden="true" />
          )}
          <span>Desafío</span>
        </button>
      </nav>

      {/* Right Island: Utilities (Desktop) */}
      <div className="hidden sm:flex items-center gap-1 rounded-xl border border-hairline bg-surface p-1 shrink-0">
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
                  <span className="hidden xl:inline text-param-k">Copiado</span>
                </>
              ) : (
                <>
                  <LinkIcon size={15} aria-hidden="true" />
                  <span className="hidden xl:inline">Compartir</span>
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
              variant="ghost"
              size="sm"
              data-testid="btn-export"
              aria-label="Exportar gráfica"
              className="h-8 rounded-lg px-2 caption-4"
            >
              <DownloadSimple size={15} aria-hidden="true" />
              <span className="hidden xl:inline">Exportar</span>
            </Button>
          </PopoverTrigger>
          <ExportMenuContent
            exportFeedback={actions.exportFeedback}
            exportError={actions.exportError}
            onExportPng={actions.handlePng}
            onExportSvg={actions.handleSvg}
          />
        </Popover>

        <span className="mx-0.5 h-4 w-px bg-hairline shrink-0" aria-hidden="true" />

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

      {/* Right Island: Mobile Menu Toggle */}
      <div className="sm:hidden rounded-xl border border-hairline bg-surface p-1 shrink-0">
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
