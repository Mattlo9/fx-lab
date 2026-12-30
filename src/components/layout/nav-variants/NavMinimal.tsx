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
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatNumber, formatPiPlain } from '@/math';
import {
  ExportMenuContent,
  FN_MONO_LABELS,
  MobileMenuToggle,
  MobileNavDrawer,
  type TopBarVariantProps,
} from '../TopBarShared';

export function NavMinimal({
  mode,
  theme,
  fn,
  params,
  colorCoded,
  piMode,
  advancedMode,
  challengeLevel,
  challengeStreak,
  onSelectMode,
  onToggleTheme,
  actions,
}: TopBarVariantProps) {
  const drawerId = 'nav-drawer-minimal';
  const hLabel = piMode ? formatPiPlain(params.h) : formatNumber(params.h);

  return (
    <header
      data-nav-variant="minimal"
      className="shrink-0 px-3 pt-2 sm:px-4 flex items-center justify-between gap-2"
    >
      {/* Left: Minimal Brand + Pill Mode Switcher */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-8 w-8 rounded-full border border-hairline bg-surface flex items-center justify-center text-ink shrink-0">
            <FunctionIcon size={15} weight="bold" aria-hidden="true" />
          </div>
          <span className="hidden sm:inline title-4 text-ink tracking-tight whitespace-nowrap">
            fx lab
          </span>
        </div>

        <nav
          aria-label="Modo de laboratorio"
          role="tablist"
          className="inline-flex items-center rounded-full border border-hairline bg-surface p-0.5 gap-0.5 shrink-0"
        >
          <button
            type="button"
            role="tab"
            data-testid="mode-explore"
            aria-selected={mode === 'explore'}
            onClick={() => onSelectMode('explore')}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 whitespace-nowrap transition-[color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
              mode === 'explore'
                ? 'bg-ink text-canvas caption-3'
                : 'bg-transparent text-ink-muted caption-4 hover:text-ink'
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
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 whitespace-nowrap transition-[color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
              mode === 'challenge'
                ? 'bg-ink text-canvas caption-3'
                : 'bg-transparent text-ink-muted caption-4 hover:text-ink'
            }`}
          >
            <Target size={14} weight={mode === 'challenge' ? 'bold' : 'regular'} aria-hidden="true" />
            <span>Desafío</span>
          </button>
        </nav>
      </div>

      {/* Center: Live Parameter Telemetry */}
      <div
        aria-live="off"
        className="hidden lg:flex items-center gap-2 font-mono caption-4 tabular-nums text-ink-muted whitespace-nowrap"
      >
        {mode === 'explore' ? (
          <>
            <span className="text-ink font-medium">{FN_MONO_LABELS[fn]}</span>
            <span aria-hidden="true">·</span>
            <span className={colorCoded ? 'text-param-a' : 'text-ink'}>
              a = {formatNumber(params.a)}
            </span>
            {advancedMode && (
              <>
                <span aria-hidden="true">·</span>
                <span className={colorCoded ? 'text-param-b' : 'text-ink'}>
                  b = {formatNumber(params.b)}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className={colorCoded ? 'text-param-h' : 'text-ink'}>h = {hLabel}</span>
            <span aria-hidden="true">·</span>
            <span className={colorCoded ? 'text-param-k' : 'text-ink'}>
              k = {formatNumber(params.k)}
            </span>
          </>
        ) : (
          <span className="inline-flex items-center gap-2">
            <span className="text-ink font-medium">Nivel {challengeLevel}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Flame
                size={13}
                weight={challengeStreak > 0 ? 'fill' : 'regular'}
                className={challengeStreak > 0 ? 'text-param-a' : 'text-ink-muted'}
                aria-hidden="true"
              />
              <span>Racha {challengeStreak}</span>
            </span>
          </span>
        )}
      </div>

      {/* Right: Pill Action Buttons (Desktop) */}
      <div className="hidden sm:flex items-center gap-1 shrink-0">
        <Tooltip delayDuration={180}>
          <TooltipTrigger asChild>
            <button
              type="button"
              data-testid="btn-share"
              onClick={actions.handleShare}
              aria-label={actions.shared ? 'Enlace copiado' : 'Copiar enlace compartible'}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-hairline bg-surface px-3 caption-4 text-ink transition-[color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer whitespace-nowrap"
            >
              {actions.shared ? (
                <>
                  <Check size={14} weight="bold" className="text-param-k" aria-hidden="true" />
                  <span className="hidden md:inline text-param-k">Copiado</span>
                </>
              ) : (
                <>
                  <LinkIcon size={14} aria-hidden="true" />
                  <span className="hidden md:inline">Compartir</span>
                </>
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {actions.shared ? 'Enlace copiado' : 'Copiar enlace'}
          </TooltipContent>
        </Tooltip>

        <Popover open={actions.exportOpen} onOpenChange={actions.setExportOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              data-testid="btn-export"
              aria-label="Exportar gráfica"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-hairline bg-surface px-3 caption-4 text-ink transition-[color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer whitespace-nowrap"
            >
              <DownloadSimple size={14} aria-hidden="true" />
              <span className="hidden md:inline">Exportar</span>
            </button>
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
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-surface text-ink-muted transition-[color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover hover:text-ink active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Mobile Toggle */}
      <MobileMenuToggle
        rounded="full"
        open={actions.mobileMenuOpen}
        controlsId={drawerId}
        onClick={() => actions.setMobileMenuOpen(!actions.mobileMenuOpen)}
      />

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
