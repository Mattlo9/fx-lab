import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { TopBar } from '@/components/layout/TopBar';
import { TooltipProvider } from '@/components/ui/tooltip';

describe('TopBar', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('renders full-bleed framed bar with f(x) monogram and without visible fx lab wordmark', async () => {
    const onSelectMode = vi.fn();
    const onToggleTheme = vi.fn();
    const onCopyShareUrl = vi.fn().mockResolvedValue(true);
    const onExportPng = vi.fn().mockResolvedValue(undefined);
    const onExportSvg = vi.fn();

    const { rerender } = render(
      <TooltipProvider delayDuration={0}>
        <TopBar
          mode="explore"
          theme="light"
          fn="quad"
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

    const header = document.querySelector('header');
    expect(header).toBeInTheDocument();
    expect(header).toHaveClass('w-full', 'border-b');
    expect(within(header as HTMLElement).getByLabelText('fx lab')).toHaveTextContent('f(x)');
    expect(within(header as HTMLElement).queryByText('fx lab')).not.toBeInTheDocument();

    const modeNav = screen.getByRole('tablist', { name: 'Modo de laboratorio' });
    const exploreTab = within(modeNav).getByTestId('mode-explore');
    const challengeTab = within(modeNav).getByTestId('mode-challenge');
    expect(exploreTab).toHaveAttribute('aria-selected', 'true');
    expect(challengeTab).toHaveAttribute('aria-selected', 'false');

    fireEvent.click(challengeTab);
    expect(onSelectMode).toHaveBeenCalledWith('challenge');

    fireEvent.click(screen.getByTestId('btn-share'));
    expect(onCopyShareUrl).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.getByTestId('btn-share')).toHaveAttribute('aria-label', 'Enlace copiado');
    });

    fireEvent.click(screen.getByTestId('btn-export'));
    const pngBtn = screen.getByTestId('export-png-3x');
    const svgBtn = screen.getByTestId('export-svg');
    expect(pngBtn).toHaveTextContent('PNG Alta Resolución (3×)');
    expect(svgBtn).toHaveTextContent('SVG Vectorial');

    fireEvent.click(pngBtn);
    await waitFor(() => expect(onExportPng).toHaveBeenCalledTimes(1));

    fireEvent.click(svgBtn);
    expect(onExportSvg).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Activar modo oscuro' }));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);

    rerender(
      <TooltipProvider delayDuration={0}>
        <TopBar
          mode="challenge"
          theme="dark"
          fn="sin"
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

    expect(screen.queryByRole('dialog', { name: 'Menú de acciones' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));

    const dialog = screen.getByRole('dialog', { name: 'Menú de acciones' });
    expect(within(dialog).getByLabelText('fx lab')).toHaveTextContent('f(x)');
    expect(within(dialog).queryByText('fx lab')).not.toBeInTheDocument();
    expect(within(dialog).getByTestId('mobile-btn-share')).toBeInTheDocument();
    expect(within(dialog).getByTestId('mobile-export-png-3x')).toBeInTheDocument();
    expect(within(dialog).getByTestId('mobile-export-svg')).toBeInTheDocument();
    expect(within(dialog).getByTestId('mobile-btn-theme')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Menú de acciones' })).not.toBeInTheDocument();
  });

  it('does not render any variant preview switcher in App', () => {
    render(<App />);

    expect(screen.queryByTestId('nav-variant-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-variant-2')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-variant-3')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-variant-4')).not.toBeInTheDocument();
  });
});
