import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { TooltipProvider } from '@/components/ui/tooltip';
import { TopBar } from '@/components/layout/TopBar';
import { NAV_VARIANTS } from '@/components/layout/navVariants';
import { DEFAULT_PARAMS } from '@/math';

describe('TopBar navigation variants', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    try {
      window.localStorage.clear();
    } catch {
      // Ignore storage failures in restricted contexts
    }
  });

  describe.each(NAV_VARIANTS)('variant $number ($id)', ({ id }) => {
    it('renders mode switcher, share, export popover, theme toggle, and mobile drawer', async () => {
      const onSelectMode = vi.fn();
      const onToggleTheme = vi.fn();
      const onCopyShareUrl = vi.fn().mockResolvedValue(true);
      const onExportPng = vi.fn().mockResolvedValue(undefined);
      const onExportSvg = vi.fn();

      const { rerender } = render(
        <TooltipProvider delayDuration={0}>
          <TopBar
            variant={id}
            mode="explore"
            theme="light"
            fn="quad"
            params={{ ...DEFAULT_PARAMS, a: -2, h: 1, k: 3 }}
            colorCoded={true}
            piMode={false}
            advancedMode={false}
            challengeLevel={1}
            challengeStreak={2}
            onSelectMode={onSelectMode}
            onToggleTheme={onToggleTheme}
            onCopyShareUrl={onCopyShareUrl}
            onExportPng={onExportPng}
            onExportSvg={onExportSvg}
          />
        </TooltipProvider>,
      );

      const header = document.querySelector(`header[data-nav-variant="${id}"]`);
      expect(header).toBeInTheDocument();

      const modeNav = screen.getByRole('tablist', { name: 'Modo de laboratorio' });
      const exploreTab = within(modeNav).getByTestId('mode-explore');
      const challengeTab = within(modeNav).getByTestId('mode-challenge');
      expect(exploreTab).toHaveAttribute('aria-selected', 'true');
      expect(challengeTab).toHaveAttribute('aria-selected', 'false');

      fireEvent.click(challengeTab);
      expect(onSelectMode).toHaveBeenCalledWith('challenge');

      // Share button feedback
      fireEvent.click(screen.getByTestId('btn-share'));
      expect(onCopyShareUrl).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(screen.getByTestId('btn-share')).toHaveAttribute('aria-label', 'Enlace copiado');
      });

      // Export popover PNG and SVG
      fireEvent.click(screen.getByTestId('btn-export'));
      const pngBtn = screen.getByTestId('export-png-3x');
      const svgBtn = screen.getByTestId('export-svg');
      expect(pngBtn).toHaveTextContent('PNG Alta Resolución (3×)');
      expect(svgBtn).toHaveTextContent('SVG Vectorial');

      fireEvent.click(pngBtn);
      await waitFor(() => expect(onExportPng).toHaveBeenCalledTimes(1));

      fireEvent.click(svgBtn);
      expect(onExportSvg).toHaveBeenCalledTimes(1);

      // Theme toggle (light -> dark)
      fireEvent.click(screen.getByRole('button', { name: 'Activar modo oscuro' }));
      expect(onToggleTheme).toHaveBeenCalledTimes(1);

      // Dark theme aria-label check
      rerender(
        <TooltipProvider delayDuration={0}>
          <TopBar
            variant={id}
            mode="challenge"
            theme="dark"
            fn="sin"
            params={DEFAULT_PARAMS}
            colorCoded={true}
            piMode={true}
            advancedMode={true}
            challengeLevel={2}
            challengeStreak={4}
            onSelectMode={onSelectMode}
            onToggleTheme={onToggleTheme}
            onCopyShareUrl={onCopyShareUrl}
            onExportPng={onExportPng}
            onExportSvg={onExportSvg}
          />
        </TooltipProvider>,
      );

      expect(screen.getByTestId('mode-challenge')).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByRole('button', { name: 'Activar modo claro' })).toBeInTheDocument();

      // Mobile drawer is unmounted by default, opens on click, and closes on Escape
      expect(screen.queryByRole('dialog', { name: 'Menú de acciones' })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));

      const dialog = screen.getByRole('dialog', { name: 'Menú de acciones' });
      expect(within(dialog).getByTestId('mobile-btn-share')).toBeInTheDocument();
      expect(within(dialog).getByTestId('mobile-export-png-3x')).toBeInTheDocument();
      expect(within(dialog).getByTestId('mobile-export-svg')).toBeInTheDocument();
      expect(within(dialog).getByTestId('mobile-btn-theme')).toBeInTheDocument();

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByRole('dialog', { name: 'Menú de acciones' })).not.toBeInTheDocument();
    });
  });

  it('switches between all 4 variants in App via buttons and Alt shortcuts', () => {
    render(<App />);

    expect(document.querySelector('header[data-nav-variant="island"]')).toBeInTheDocument();
    expect(screen.getByTestId('nav-variant-1')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByTestId('nav-variant-2'));
    expect(document.querySelector('header[data-nav-variant="clusters"]')).toBeInTheDocument();
    expect(screen.getByTestId('nav-variant-2')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByTestId('nav-variant-4'));
    expect(document.querySelector('header[data-nav-variant="minimal"]')).toBeInTheDocument();
    expect(screen.getByTestId('nav-variant-4')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.keyDown(window, { key: '3', altKey: true });
    expect(document.querySelector('header[data-nav-variant="framed"]')).toBeInTheDocument();
    expect(screen.getByTestId('nav-variant-3')).toHaveAttribute('aria-pressed', 'true');

    // Lab functionality stays intact after switching variants
    fireEvent.click(screen.getByTestId('mode-challenge'));
    expect(screen.getByTestId('challenge-panel')).toBeInTheDocument();
    expect(screen.getByTestId('target-curve')).toBeInTheDocument();
  });
});
