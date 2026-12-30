import {
  Check,
  FileImage,
  FileSvg,
  Flame,
  Function as FunctionIcon,
  Link as LinkIcon,
  Moon,
  Sun,
} from '@phosphor-icons/react';
import { PopoverContent } from '@/components/ui/popover';
import type { BaseFnId, ChallengeLevel, ThemeMode, TransformParams } from '@/math';
import type { LabMode } from '@/state/useLabState';
import type { TopBarActionsController } from './useTopBarActions';

export const FN_MONO_LABELS: Record<BaseFnId, string> = {
  quad: 'x²',
  abs: '|x|',
  sqrt: '√x',
  exp: '2ˣ',
  sin: 'sin(x)',
  inv: '1/x',
  log2: 'log₂(x)',
};

export interface TopBarVariantProps {
  mode: LabMode;
  theme: ThemeMode;
  fn: BaseFnId;
  params: TransformParams;
  colorCoded: boolean;
  piMode: boolean;
  advancedMode: boolean;
  challengeLevel: ChallengeLevel;
  challengeStreak: number;
  onSelectMode: (mode: LabMode) => void;
  onToggleTheme: () => void;
  actions: TopBarActionsController;
}

export interface ExportMenuContentProps {
  exportFeedback: string | null;
  exportError: string | null;
  onExportPng: () => Promise<void>;
  onExportSvg: () => void;
}

export function ExportMenuContent({
  exportFeedback,
  exportError,
  onExportPng,
  onExportSvg,
}: ExportMenuContentProps) {
  return (
    <PopoverContent align="end" className="w-64 p-2 flex flex-col gap-1">
      <button
        type="button"
        data-testid="export-png-3x"
        onClick={onExportPng}
        className="flex items-start gap-2 rounded-lg border border-transparent p-2 text-left transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-hairline hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer"
      >
        <FileImage size={18} className="shrink-0 text-ink" aria-hidden="true" />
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
        onClick={onExportSvg}
        className="flex items-start gap-2 rounded-lg border border-transparent p-2 text-left transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-hairline hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer"
      >
        <FileSvg size={18} className="shrink-0 text-ink" aria-hidden="true" />
        <span className="flex flex-col">
          <span className="caption-3 text-ink">SVG Vectorial</span>
          <span className="caption-5 text-ink-muted">Gráfico editable sin pérdida</span>
        </span>
      </button>

      {exportFeedback && (
        <div className="rounded-md border border-hairline bg-surface px-2 py-1 caption-4 text-param-k flex items-center gap-2">
          <Check size={14} weight="bold" aria-hidden="true" />
          <span>{exportFeedback}</span>
        </div>
      )}
      {exportError && (
        <div
          role="alert"
          className="rounded-md border border-param-a/30 bg-param-a-soft px-2 py-1 caption-5 text-param-a"
        >
          {exportError}
        </div>
      )}
    </PopoverContent>
  );
}

export interface MobileMenuToggleProps {
  open: boolean;
  controlsId: string;
  onClick: () => void;
  rounded?: 'lg' | 'full';
}

export function MobileMenuToggle({
  open,
  controlsId,
  onClick,
  rounded = 'lg',
}: MobileMenuToggleProps) {
  const radiusClass = rounded === 'full' ? 'rounded-full' : 'rounded-lg';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controlsId}
      aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
      className={`sm:hidden inline-flex h-8 w-8 shrink-0 items-center justify-center ${radiusClass} border border-hairline bg-elevated text-ink transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer`}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="overflow-visible"
      >
        <line
          x1="2.5"
          y1="5.5"
          x2="13.5"
          y2="5.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transformBox: 'fill-box',
            transformOrigin: 'center',
            transform: open ? 'translateY(2.5px) rotate(45deg)' : 'translateY(0) rotate(0deg)',
          }}
        />
        <line
          x1="2.5"
          y1="10.5"
          x2="13.5"
          y2="10.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transformBox: 'fill-box',
            transformOrigin: 'center',
            transform: open ? 'translateY(-2.5px) rotate(-45deg)' : 'translateY(0) rotate(0deg)',
          }}
        />
      </svg>
    </button>
  );
}

export interface MobileNavDrawerProps {
  id: string;
  open: boolean;
  onClose: () => void;
  mode: LabMode;
  theme: ThemeMode;
  fn: BaseFnId;
  challengeLevel: ChallengeLevel;
  challengeStreak: number;
  actions: TopBarActionsController;
  onToggleTheme: () => void;
}

export function MobileNavDrawer({
  id,
  open,
  onClose,
  mode,
  theme,
  fn,
  challengeLevel,
  challengeStreak,
  actions,
  onToggleTheme,
}: MobileNavDrawerProps) {
  if (!open) return null;

  const handleToggleTheme = () => {
    onToggleTheme();
    onClose();
  };

  return (
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label="Menú de acciones"
      className="sm:hidden fixed inset-0 z-50 flex flex-col justify-between bg-canvas/95 backdrop-blur-md p-4 animate-nav-drawer-panel"
    >
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-ink text-canvas flex items-center justify-center shrink-0">
              <FunctionIcon size={16} weight="bold" aria-hidden="true" />
            </div>
            <span className="title-4 text-ink tracking-tight">fx lab</span>
          </div>

          <MobileMenuToggle open={true} controlsId={id} onClick={onClose} />
        </div>

        <div className="flex flex-col gap-2">
          <div
            className="rounded-xl border border-hairline bg-surface p-3 flex items-center justify-between gap-2 animate-nav-drawer-item"
            style={{ animationDelay: '0ms' }}
          >
            <span className="caption-4 text-ink-muted">
              {mode === 'explore' ? 'Modo Explorar' : 'Modo Desafío'}
            </span>
            {mode === 'explore' ? (
              <span className="font-mono caption-3 text-ink tabular-nums">
                f(x) = {FN_MONO_LABELS[fn]}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-mono caption-3 text-ink tabular-nums">
                <Flame
                  size={13}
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

          <button
            type="button"
            data-testid="mobile-btn-share"
            onClick={actions.handleShare}
            className="flex items-center gap-3 rounded-xl border border-hairline bg-elevated p-3 text-left transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer animate-nav-drawer-item"
            style={{ animationDelay: '60ms' }}
          >
            {actions.shared ? (
              <Check size={18} weight="bold" className="shrink-0 text-param-k" aria-hidden="true" />
            ) : (
              <LinkIcon size={18} className="shrink-0 text-ink" aria-hidden="true" />
            )}
            <span className="flex flex-col">
              <span className={`button-sm ${actions.shared ? 'text-param-k' : 'text-ink'}`}>
                {actions.shared ? 'Enlace copiado' : 'Copiar enlace compartible'}
              </span>
              <span className="caption-5 text-ink-muted">
                Guarda la función y parámetros actuales
              </span>
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-export-png-3x"
            onClick={actions.handlePng}
            className="flex items-center gap-3 rounded-xl border border-hairline bg-elevated p-3 text-left transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer animate-nav-drawer-item"
            style={{ animationDelay: '120ms' }}
          >
            <FileImage size={18} className="shrink-0 text-ink" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="button-sm text-ink">Exportar PNG Alta Resolución (3×)</span>
              <span className="caption-5 text-ink-muted">
                Listo para exámenes y diapositivas
              </span>
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-export-svg"
            onClick={actions.handleSvg}
            className="flex items-center gap-3 rounded-xl border border-hairline bg-elevated p-3 text-left transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer animate-nav-drawer-item"
            style={{ animationDelay: '180ms' }}
          >
            <FileSvg size={18} className="shrink-0 text-ink" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="button-sm text-ink">Exportar SVG Vectorial</span>
              <span className="caption-5 text-ink-muted">Gráfico editable sin pérdida</span>
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-btn-theme"
            onClick={handleToggleTheme}
            className="flex items-center gap-3 rounded-xl border border-hairline bg-elevated p-3 text-left transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink cursor-pointer animate-nav-drawer-item"
            style={{ animationDelay: '240ms' }}
          >
            {theme === 'light' ? (
              <Moon size={18} className="shrink-0 text-ink" aria-hidden="true" />
            ) : (
              <Sun size={18} className="shrink-0 text-ink" aria-hidden="true" />
            )}
            <span className="button-sm text-ink">
              {theme === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            </span>
          </button>

          {actions.exportFeedback && (
            <div className="rounded-lg border border-hairline bg-surface px-3 py-2 caption-4 text-param-k flex items-center gap-2">
              <Check size={14} weight="bold" aria-hidden="true" />
              <span>{actions.exportFeedback}</span>
            </div>
          )}
          {actions.exportError && (
            <div
              role="alert"
              className="rounded-lg border border-param-a/30 bg-param-a-soft px-3 py-2 caption-5 text-param-a"
            >
              {actions.exportError}
            </div>
          )}
        </div>
      </div>

      <p className="caption-5 text-ink-muted text-center">
        Pulsa Escape para volver al laboratorio
      </p>
    </div>
  );
}
