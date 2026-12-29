import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '@/App';

function selectFunctionTab(name: string) {
  const tab = screen.getByRole('tab', { name });
  fireEvent.pointerDown(tab, { button: 0, ctrlKey: false });
  fireEvent.mouseDown(tab, { button: 0, ctrlKey: false });
  fireEvent.click(tab);
}

function setParamViaBadge(paramKey: 'a' | 'h' | 'k', value: string) {
  fireEvent.click(screen.getByTestId(`param-badge-${paramKey}`));
  const input = screen.getByTestId(`param-input-${paramKey}`);
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: 'Enter' });
}

describe('App V1.5 lab', () => {
  it('renders all 7 base functions (MVP + V1.5) and default quadratic equation', () => {
    render(<App />);

    expect(screen.getAllByRole('tab')).toHaveLength(7);
    expect(screen.getByRole('tab', { name: 'Cuadrática' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Valor absoluto' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Raíz cuadrada' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Exponencial' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Seno' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Racional' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Logarítmica' })).toBeInTheDocument();

    expect(screen.getByRole('img', { name: 'g(x) = x^2' })).toBeInTheDocument();
    expect(screen.getByTestId('ghost-curve')).toBeInTheDocument();
    expect(screen.getByTestId('transformed-curve')).toBeInTheDocument();
  });

  it('toggles synchronized color coding in the live KaTeX equation', () => {
    render(<App />);

    setParamViaBadge('a', '-2');
    const colorToggle = screen.getByTestId('toggle-color-coded');
    expect(colorToggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('img', { name: /\\textcolor\{#E11D48\}\{-2\}x\^2/ })).toBeInTheDocument();

    fireEvent.click(colorToggle);
    expect(colorToggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('img', { name: 'g(x) = -2x^2' })).toBeInTheDocument();
  });

  it('shows dual asymptotes for 1/x and removes them with restriction when a = 0', () => {
    render(<App />);

    selectFunctionTab('Racional');
    expect(
      screen.getByRole('img', { name: 'g(x) = \\frac{\\textcolor{#E11D48}{1}}{x}' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('asymptote-x')).toBeInTheDocument();
    expect(screen.getByTestId('asymptote-y')).toBeInTheDocument();

    setParamViaBadge('a', '0');
    expect(screen.queryByTestId('asymptote-x')).not.toBeInTheDocument();
    expect(screen.queryByTestId('asymptote-y')).not.toBeInTheDocument();
    expect(screen.getByText('Constante')).toBeInTheDocument();
    const eqImg = within(screen.getByTestId('equation-card')).getByRole('img');
    expect(eqImg.getAttribute('aria-label')).toMatch(/x \\neq .*0/);
  });

  it('shows vertical asymptote and open domain for log2(x)', () => {
    render(<App />);

    selectFunctionTab('Logarítmica');
    expect(screen.getByRole('img', { name: 'g(x) = \\log_2(x)' })).toBeInTheDocument();
    expect(screen.getByTestId('asymptote-x')).toBeInTheDocument();
    expect(screen.queryByTestId('asymptote-y')).not.toBeInTheDocument();

    const domCard = screen.getByTestId('domain-range-card');
    expect(within(domCard).getByRole('img', { name: /Dominio:.*0.*\\infty/ })).toBeInTheDocument();
  });

  it('activates pi axis for sin(x), parses pi/2 in h badge, and toggles off cleanly', () => {
    render(<App />);

    expect(screen.queryByTestId('toggle-pi-axis')).not.toBeInTheDocument();
    selectFunctionTab('Seno');

    const piToggle = screen.getByTestId('toggle-pi-axis');
    expect(piToggle).toHaveAttribute('aria-pressed', 'true');

    setParamViaBadge('h', 'pi/2');
    expect(screen.getByTestId('param-badge-h')).toHaveTextContent('π/2');
    expect(screen.getByRole('img', { name: /\\frac\{\\pi\}\{2\}/ })).toBeInTheDocument();

    fireEvent.click(piToggle);
    expect(piToggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('param-badge-h')).toHaveTextContent('1.57');
  });

  it('renders 3 interactive witness points and highlights the hovered point on the plane', () => {
    render(<App />);

    const table = screen.getByTestId('witness-points-table');
    expect(within(table).getAllByRole('button')).toHaveLength(3);
    expect(screen.queryByTestId('witness-highlight')).not.toBeInTheDocument();

    const row = screen.getByTestId('witness-row-1');
    fireEvent.mouseEnter(row);
    expect(screen.getByTestId('witness-highlight')).toBeInTheDocument();

    fireEvent.mouseLeave(row);
    expect(screen.queryByTestId('witness-highlight')).not.toBeInTheDocument();
  });

  it('validates inline numeric input and resets to identity', () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('param-badge-a'));
    const input = screen.getByTestId('param-input-a');

    fireEvent.change(input, { target: { value: 'abc' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByRole('alert')).toHaveTextContent('Ingresa un número válido');

    fireEvent.change(input, { target: { value: '-2' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(screen.getByRole('img', { name: 'g(x) = x^2' })).toBeInTheDocument();
  });

  it('toggles the ghost base curve f(x) visibility', () => {
    render(<App />);

    const ghostToggle = screen.getByRole('button', { name: /Curva base f\(x\)/i });
    expect(ghostToggle).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(ghostToggle);
    expect(ghostToggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByTestId('ghost-curve')).not.toBeInTheDocument();
  });
});
