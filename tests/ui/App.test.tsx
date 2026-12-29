import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '@/App';

function selectFunctionTab(name: string) {
  const tab = screen.getByRole('tab', { name });
  // Radix Tabs activates on pointer/mouse down + click in jsdom
  fireEvent.pointerDown(tab, { button: 0, ctrlKey: false });
  fireEvent.mouseDown(tab, { button: 0, ctrlKey: false });
  fireEvent.click(tab);
}

describe('App MVP lab', () => {
  it('renders the 5 MVP base functions and default quadratic equation', () => {
    render(<App />);

    expect(screen.getAllByRole('tab')).toHaveLength(5);
    expect(screen.getByRole('tab', { name: 'Cuadrática' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Valor absoluto' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Raíz cuadrada' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Exponencial' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Seno' })).toBeInTheDocument();

    expect(screen.getByRole('img', { name: 'g(x) = x^2' })).toBeInTheDocument();
    expect(screen.getByTestId('ghost-curve')).toBeInTheDocument();
    expect(screen.getByTestId('transformed-curve')).toBeInTheDocument();
  });

  it('switches to sqrt and exp and shows asymptote for exponential', () => {
    render(<App />);

    selectFunctionTab('Raíz cuadrada');
    expect(screen.getByRole('img', { name: 'g(x) = \\sqrt{x}' })).toBeInTheDocument();
    expect(screen.queryByTestId('asymptote-y')).not.toBeInTheDocument();

    selectFunctionTab('Exponencial');
    expect(screen.getByRole('img', { name: 'g(x) = 2^x' })).toBeInTheDocument();
    expect(screen.getByTestId('asymptote-y')).toBeInTheDocument();
  });

  it('toggles the ghost base curve f(x) visibility', () => {
    render(<App />);

    const ghostToggle = screen.getByRole('button', { name: /Curva base f\(x\)/i });
    expect(ghostToggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('ghost-curve')).toBeInTheDocument();

    fireEvent.click(ghostToggle);
    expect(ghostToggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByTestId('ghost-curve')).not.toBeInTheDocument();
  });

  it('supports inline numeric badge editing with validation and reset', () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('param-badge-a'));
    const input = screen.getByTestId('param-input-a');

    // Invalid input shows inline error
    fireEvent.change(input, { target: { value: 'abc' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByRole('alert')).toHaveTextContent('Ingresa un número válido');

    // Valid input updates equation and closes editor
    fireEvent.change(input, { target: { value: '-2' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'g(x) = -2x^2' })).toBeInTheDocument();

    // Reset restores identity g(x) = x^2
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(screen.getByRole('img', { name: 'g(x) = x^2' })).toBeInTheDocument();
  });

  it('updates restricted equation and shows constant badge when a = 0 on sqrt', () => {
    render(<App />);

    selectFunctionTab('Raíz cuadrada');

    fireEvent.click(screen.getByTestId('param-badge-a'));
    const inputA = screen.getByTestId('param-input-a');
    fireEvent.change(inputA, { target: { value: '0' } });
    fireEvent.keyDown(inputA, { key: 'Enter' });

    expect(screen.getByRole('img', { name: 'g(x) = 0 \\quad (x \\ge 0)' })).toBeInTheDocument();
    expect(screen.getByText('Constante')).toBeInTheDocument();
  });
});
