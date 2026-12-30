import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Compass,
  DownloadSimple,
  FileImage,
  FileSvg,
  Function as FunctionIcon,
  Link as LinkIcon,
  Moon,
  Sun,
  Target,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { ThemeMode } from '@/math';
import type { LabMode } from '@/state/useLabState';

export interface TopBarProps {
  mode: LabMode;
  theme: ThemeMode;
  onSelectMode: (mode: LabMode) => void;
  onToggleTheme: () => void;
  onCopyShareUrl: () => Promise<boolean>;
  onExportPng: () => Promise<void>;
  onExportSvg: () => void;
}

export function TopBar({
  mode,
  theme,
  onSelectMode,
  onToggleTheme,
  onCopyShareUrl,
  onExportPng,
  onExportSvg,
}: TopBarProps) {
  const [shared, setShared] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const exportTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
    };
  }, []);

  const handleShare = async () => {
    const ok = await onCopyShareUrl();
    if (!ok) return;
    setShared(true);
    if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
    shareTimerRef.current = window.setTimeout(() => setShared(false), 1800);
  };

  const handlePng = async () => {
    setExportError(null);
    try {
      await onExportPng();
      setExportFeedback('PNG descargado');
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = window.setTimeout(() => {
        setExportFeedback(null);
        setExportOpen(false);
      }, 900);
    } catch {
      setExportError('No se pudo exportar el PNG.');
    }
  };

  const handleSvg = () => {
    setExportError(null);
    try {
      onExportSvg();
      setExportFeedback('SVG descargado');
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = window.setTimeout(() => {
        setExportFeedback(null);
        setExportOpen(false);
      }, 900);
    } catch {
      setExportError('No se pudo exportar el SVG.');
    }
  };

  return (
    <header className="h-12 shrink-0 border-b border-hairline bg-surface px-2.5 sm:px-4 flex items-center justify-between gap-2">
      {/* Brand */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="h-7 w-7 shrink-0 rounded-md border border-hairline bg-elevated flex items-center justify-center text-ink">
          <FunctionIcon size={16} weight="bold" aria-hidden="true" />
        </div>
        <div className="hidden sm:flex items-baseline gap-2 truncate">
          <span className="title-4 text-ink tracking-tight">fx lab</span>
          <span className="hidden md:inline caption-5 text-ink-muted truncate">
            Transformaciones de funciones
          </span>
        </div>
      </div>

      {/* Mode Switcher (Explorar / Desafío) */}
      <nav
        aria-label="Modo de laboratorio"
        role="tablist"
        className="inline-flex items-center rounded-lg border border-hairline bg-canvas p-0.5 gap-0.5 shrink-0"
      >
        <button
          type="button"
          role="tab"
          data-testid="mode-explore"
          aria-selected={mode === 'explore'}
          onClick={() => onSelectMode('explore')}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 sm:px-2.5 py-1 transition-weighted transition-[color,background-color,border-color] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
            mode === 'explore'
              ? 'border-hairline bg-surface caption-3 text-ink'
              : 'border-transparent caption-4 text-ink-muted hover:text-ink hover:bg-hover/60'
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
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 sm:px-2.5 py-1 transition-weighted transition-[color,background-color,border-color] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink select-none ${
            mode === 'challenge'
              ? 'border-hairline bg-surface caption-3 text-ink'
              : 'border-transparent caption-4 text-ink-muted hover:text-ink hover:bg-hover/60'
          }`}
        >
          <Target size={14} weight={mode === 'challenge' ? 'bold' : 'regular'} aria-hidden="true" />
          <span>Desafío</span>
        </button>
      </nav>

      {/* Utilities */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <Tooltip delayDuration={180}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-testid="btn-share"
              onClick={handleShare}
              aria-label={shared ? 'Enlace copiado' : 'Copiar enlace compartible'}
              className="h-8 px-2 sm:px-2.5 caption-4"
            >
              {shared ? (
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
            {shared ? 'Enlace copiado' : 'Copiar enlace'}
          </TooltipContent>
        </Tooltip>

        <Popover open={exportOpen} onOpenChange={setExportOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-testid="btn-export"
              aria-label="Exportar gráfica"
              className="h-8 px-2 sm:px-2.5 caption-4"
            >
              <DownloadSimple size={15} aria-hidden="true" />
              <span className="hidden md:inline">Exportar</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64 p-1.5 flex flex-col gap-1">
            <button
              type="button"
              data-testid="export-png-3x"
              onClick={handlePng}
              className="flex items-start gap-2.5 rounded-lg border border-transparent p-2 text-left transition-colors duration-200 hover:border-hairline hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer"
            >
              <FileImage size={18} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
              <span className="flex flex-col">
                <span className="caption-3 text-ink">PNG Alta Resolución (3×)</span>
                <span className="caption-5 text-ink-muted">
                  Listo para exámenes y diapositivas
                </span>
              </span>
            </button>

            <button
              type="button"
              data-testid="export-svg"
              onClick={handleSvg}
              className="flex items-start gap-2.5 rounded-lg border border-transparent p-2 text-left transition-colors duration-200 hover:border-hairline hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer"
            >
              <FileSvg size={18} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
              <span className="flex flex-col">
                <span className="caption-3 text-ink">SVG Vectorial</span>
                <span className="caption-5 text-ink-muted">Gráfico editable sin pérdida</span>
              </span>
            </button>

            {exportFeedback && (
              <div className="px-2 py-1 caption-4 text-param-k flex items-center gap-1.5 border-t border-hairline mt-0.5 pt-1.5">
                <Check size={13} weight="bold" aria-hidden="true" />
                <span>{exportFeedback}</span>
              </div>
            )}
            {exportError && (
              <div
                role="alert"
                className="px-2 py-1 caption-5 text-param-a border-t border-hairline mt-0.5 pt-1.5"
              >
                {exportError}
              </div>
            )}
          </PopoverContent>
        </Popover>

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
