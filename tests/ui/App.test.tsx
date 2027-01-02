import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { FunctionSelector } from '@/components/inspector/FunctionSelector';

function openInspectorTab(tab: 'transform' | 'function' | 'analysis') {
  fireEvent.click(screen.getByTestId(`inspector-tab-${tab}`));
}

function selectCategory(categoryId: 'algebraic' | 'transcendental' | 'graphical' | 'custom') {
  if (!screen.queryByTestId(`fn-category-${categoryId}`) && screen.queryByTestId('inspector-tab-function')) {
    openInspectorTab('function');
  }
  fireEvent.click(screen.getByTestId(`fn-category-${categoryId}`));
}

function selectFunctionTab(name: string) {
  if (screen.queryByTestId('inspector-tab-function') && !screen.queryByTestId('fn-category-algebraic')) {
    openInspectorTab('function');
  }
  const existing = screen.queryByRole('tab', { name });
  if (!existing) {
    if (
      ['Exponencial', 'Exponencial natural', 'Logarítmica', 'Logaritmo natural', 'Seno', 'Coseno', 'Tangente'].includes(
        name,
      )
    ) {
      selectCategory('transcendental');
    } else if (name === 'Poligonal') {
      selectCategory('graphical');
      return;
    } else {
      selectCategory('algebraic');
    }
  }
  const tab = screen.getByRole('tab', { name });
  fireEvent.pointerDown(tab, { button: 0, ctrlKey: false });
  fireEvent.mouseDown(tab, { button: 0, ctrlKey: false });
  fireEvent.click(tab);
}

function setParamViaBadge(paramKey: 'a' | 'b' | 'h' | 'k' | 'c', value: string) {
  if (!screen.queryByTestId(`param-badge-${paramKey}`) && screen.queryByTestId('inspector-tab-transform')) {
    openInspectorTab('transform');
  }
  fireEvent.click(screen.getByTestId(`param-badge-${paramKey}`));
  const input = screen.getByTestId(`param-input-${paramKey}`);
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: 'Enter' });
}

describe('App V2 Classroom lab', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('renders categorized function selector (7 algebraic, 7 transcendental, 1 polygonal) and default quadratic equation', () => {
    render(<App />);

    expect(screen.getByTestId('inspector-tab-transform')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('active-fn-name')).toHaveTextContent('Cuadrática');
    expect(screen.getByRole('img', { name: 'g(x) = x^2' })).toBeInTheDocument();
    expect(screen.getByTestId('natural-language-summary')).toHaveTextContent(
      'Función base sin transformaciones activas.',
    );
    expect(screen.getByTestId('ghost-curve')).toBeInTheDocument();
    expect(screen.getByTestId('transformed-curve')).toBeInTheDocument();

    openInspectorTab('function');
    const fnList = screen.getByRole('tablist', { name: 'Selector de función base' });
    expect(within(fnList).getAllByRole('tab')).toHaveLength(7);
    expect(screen.getByTestId('fn-category-algebraic')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('active-fn-name')).toHaveTextContent('Cuadrática');
    expect(screen.getByRole('tab', { name: 'Cuadrática' })).toHaveAttribute('aria-selected', 'true');

    selectCategory('transcendental');
    const transList = screen.getByRole('tablist', { name: 'Selector de función base' });
    expect(within(transList).getAllByRole('tab')).toHaveLength(7);

    selectCategory('graphical');
    expect(screen.getByTestId('poly-reference-card')).toBeInTheDocument();
    expect(screen.getByTestId('active-fn-name')).toHaveTextContent('Poligonal');
    expect(screen.getByRole('img', { name: 'g(x) = f(x)' })).toBeInTheDocument();

    openInspectorTab('analysis');
    const witnessTable = screen.getByTestId('witness-points-table');
    expect(within(witnessTable).getAllByRole('button')).toHaveLength(5);
  });

  it('activates pi axis for sin, cos, and tan and renders multiple vertical asymptote legend for tan', () => {
    render(<App />);

    expect(screen.queryByTestId('toggle-pi-axis')).not.toBeInTheDocument();
    selectFunctionTab('Coseno');
    expect(screen.getByTestId('toggle-pi-axis')).toHaveAttribute('aria-pressed', 'true');

    selectFunctionTab('Tangente');
    expect(screen.getByTestId('toggle-pi-axis')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByTestId('asymptote-x').length).toBeGreaterThan(1);
    expect(screen.getByText('asínt. v.')).toBeInTheDocument();
  });

  it('toggles synchronized color coding in the live KaTeX equation', () => {
    render(<App />);

    setParamViaBadge('a', '-2');
    expect(screen.getByTestId('natural-language-summary')).toHaveTextContent(
      'Reflejada respecto al eje X y estirada verticalmente por factor 2.',
    );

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

    openInspectorTab('transform');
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

  it('toggles intermediate construction steps and displacement vector', () => {
    render(<App />);

    setParamViaBadge('a', '-2');
    setParamViaBadge('h', '2');
    setParamViaBadge('k', '3');

    expect(screen.queryByTestId('step-curve-horizontal')).not.toBeInTheDocument();
    const stepsToggle = screen.getByTestId('toggle-steps');
    fireEvent.click(stepsToggle);

    expect(stepsToggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('step-curve-horizontal')).toBeInTheDocument();
    expect(screen.getByTestId('step-curve-vertical-scale')).toBeInTheDocument();
    expect(screen.getByTestId('anchor-vector')).toBeInTheDocument();
  });

  it('toggles advanced mode for horizontal parameter b and resets b on disable', () => {
    render(<App />);

    selectFunctionTab('Raíz cuadrada');
    openInspectorTab('transform');
    expect(screen.queryByTestId('param-badge-b')).not.toBeInTheDocument();

    const advSwitch = screen.getByTestId('toggle-advanced-mode');
    fireEvent.click(advSwitch);
    expect(screen.getByTestId('param-badge-b')).toBeInTheDocument();

    setParamViaBadge('b', '-1');
    const domCard = screen.getByTestId('domain-range-card');
    const domImgNeg = within(domCard).getAllByRole('img')[0];
    expect(domImgNeg.getAttribute('aria-label')).toMatch(/Dominio:.*-\\infty.*0.*\]/);

    // Disabling advanced mode restores b = 1 and domain [0, inf)
    fireEvent.click(advSwitch);
    expect(screen.queryByTestId('param-badge-b')).not.toBeInTheDocument();
    const domImgPos = within(domCard).getAllByRole('img')[0];
    expect(domImgPos.getAttribute('aria-label')).toMatch(/Dominio:.*\[.*0.*\\infty\)/);
  });

  it('hydrates initial lab state from shareable URL query params and syncs category', () => {
    window.history.replaceState(null, '', '/?fn=ln&a=2&h=1&k=3&steps=1');
    render(<App />);

    expect(screen.getByTestId('active-fn-name')).toHaveTextContent('Logaritmo natural');
    expect(screen.getByTestId('param-badge-a')).toHaveTextContent('2.0');
    expect(screen.getByTestId('param-badge-h')).toHaveTextContent('1.0');
    expect(screen.getByTestId('param-badge-k')).toHaveTextContent('3.0');
    expect(screen.getByTestId('toggle-steps')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('step-curve-horizontal')).toBeInTheDocument();
    expect(screen.getByTestId('anchor-vector')).toBeInTheDocument();

    openInspectorTab('function');
    expect(screen.getByTestId('fn-category-transcendental')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('tab', { name: 'Logaritmo natural' })).toHaveAttribute('aria-selected', 'true');
  });

  it('opens the export popover showing PNG 3x and SVG options', () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('btn-export'));
    expect(screen.getByTestId('export-png-3x')).toHaveTextContent('PNG Alta Resolución (3×)');
    expect(screen.getByTestId('export-svg')).toHaveTextContent('SVG Vectorial');
  });

  it('renders 3 interactive witness points and highlights the hovered point on the plane', () => {
    render(<App />);

    openInspectorTab('analysis');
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

  it('does not render any Challenge mode controls anywhere in the lab', () => {
    render(<App />);

    expect(screen.queryByTestId('mode-challenge')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mode-explore')).not.toBeInTheDocument();
    expect(screen.queryByTestId('challenge-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('target-curve')).not.toBeInTheDocument();
    openInspectorTab('function');
    expect(screen.getByTestId('fn-category-custom')).toBeInTheDocument();
  });

  it('re-syncs FunctionSelector category when value changes externally within the same category', () => {
    const { rerender } = render(<FunctionSelector value="cube" onChange={() => {}} />);
    expect(screen.getByTestId('fn-category-algebraic')).toHaveAttribute('aria-pressed', 'true');

    // User browses Transcendental without picking a function
    selectCategory('transcendental');
    expect(screen.getByTestId('fn-category-transcendental')).toHaveAttribute('aria-pressed', 'true');

    // External update switches cube -> quad (still algebraic)
    rerender(<FunctionSelector value="quad" onChange={() => {}} />);
    expect(screen.getByTestId('fn-category-algebraic')).toHaveAttribute('aria-pressed', 'true');
  });

  it('toggles factored vs expanded form, shows algebraic bridge, and edits c bidirectionally', () => {
    render(<App />);

    expect(screen.queryByTestId('form-factored')).not.toBeInTheDocument();
    expect(screen.queryByTestId('form-expanded')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('toggle-advanced-mode'));
    const factoredBtn = screen.getByTestId('form-factored');
    const expandedBtn = screen.getByTestId('form-expanded');
    expect(factoredBtn).toHaveAttribute('aria-pressed', 'true');
    expect(expandedBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByTestId('algebraic-bridge')).not.toBeInTheDocument();

    setParamViaBadge('b', '2');
    setParamViaBadge('h', '3');

    // Algebraic bridge appears in factored mode too when b != 1 and h != 0
    expect(screen.getByTestId('algebraic-bridge')).toBeInTheDocument();

    // Switch to expanded mode: equation becomes (2x - 6)^2 and c badge shows -6.0
    fireEvent.click(expandedBtn);
    expect(expandedBtn).toHaveAttribute('aria-pressed', 'true');
    expect(factoredBtn).toHaveAttribute('aria-pressed', 'false');

    const eqImg = within(screen.getByTestId('equation-card')).getAllByRole('img')[0];
    expect(eqImg.getAttribute('aria-label')).toContain('2');
    expect(eqImg.getAttribute('aria-label')).toContain('6');
    expect(screen.getByTestId('param-badge-c')).toHaveTextContent('-6.0');
    expect(screen.getByText('h = 3')).toBeInTheDocument();

    const bridgeImg = within(screen.getByTestId('algebraic-bridge')).getByRole('img');
    expect(bridgeImg.getAttribute('aria-label')).toContain('\\tfrac');

    // Editing c updates h = -c/b bidirectionally
    setParamViaBadge('c', '4');
    expect(screen.getByText('h = -2')).toBeInTheDocument();
    expect(screen.getByTestId('natural-language-summary')).toHaveTextContent(
      'Comprimida horizontalmente por factor 2 y desplazada 2 unidades a la izquierda.',
    );

    // Setting b = 0 disables c input, exposes alert note, and uses domain-specific aria-label
    setParamViaBadge('b', '0');
    const cBadgeZero = screen.getByTestId('param-badge-c');
    expect(cBadgeZero).toBeDisabled();
    expect(cBadgeZero.getAttribute('aria-label')).toContain('h = −c/b no está definido cuando b = 0');
    expect(cBadgeZero.getAttribute('aria-label')).not.toContain('Bloqueado en este nivel');
    expect(screen.getByText('requiere b ≠ 0')).toBeInTheDocument();
    const zeroNote = screen.getByTestId('expanded-c-zero-note');
    expect(zeroNote).toHaveAttribute('role', 'alert');
    expect(zeroNote).toHaveTextContent('h = −c/b no está definido cuando b = 0.');
    expect(screen.queryByTestId('algebraic-bridge')).not.toBeInTheDocument();

    // Hiding algebraic bridge when a = 0 (constant function g(x) = k)
    setParamViaBadge('b', '2');
    setParamViaBadge('c', '-6');
    expect(screen.getByTestId('algebraic-bridge')).toBeInTheDocument();
    setParamViaBadge('a', '0');
    expect(screen.queryByTestId('algebraic-bridge')).not.toBeInTheDocument();
    setParamViaBadge('a', '1');

    // Disabling advanced mode resets form to factored and b to 1
    fireEvent.click(screen.getByTestId('toggle-advanced-mode'));
    expect(screen.queryByTestId('param-badge-c')).not.toBeInTheDocument();
    expect(screen.queryByTestId('form-expanded')).not.toBeInTheDocument();
    expect(screen.getByTestId('param-badge-h')).toHaveTextContent('3.0');
  });

  it('aligns expanded c slider bounds without dead zones and preserves pi/4 grid', () => {
    window.history.replaceState(null, '', '/?fn=quad&b=0.5&h=2&form=expanded');
    render(<App />);

    const getCSliderThumb = () =>
      within(screen.getByLabelText(/Parámetro c/)).getByRole('slider');

    const cSlider = getCSliderThumb();
    expect(Number(cSlider.getAttribute('aria-valuemin'))).toBeCloseTo(-4, 6);
    expect(Number(cSlider.getAttribute('aria-valuemax'))).toBeCloseTo(4, 6);

    // Clamping when editing c beyond bounds sets h = 8 -> c = -4
    setParamViaBadge('c', '-10');
    expect(screen.getByText('h = 8')).toBeInTheDocument();
    expect(screen.getByTestId('param-badge-c')).toHaveTextContent('-4.0');

    // In piMode, b = -1 -> [-2pi, 2pi] and b = 0.5 -> [-pi, pi]
    selectFunctionTab('Seno');
    setParamViaBadge('b', '-1');
    const cSliderSinNeg1 = getCSliderThumb();
    expect(Number(cSliderSinNeg1.getAttribute('aria-valuemin'))).toBeCloseTo(-2 * Math.PI, 5);
    expect(Number(cSliderSinNeg1.getAttribute('aria-valuemax'))).toBeCloseTo(2 * Math.PI, 5);

    setParamViaBadge('b', '0.5');
    const cSliderSinHalf = getCSliderThumb();
    expect(Number(cSliderSinHalf.getAttribute('aria-valuemin'))).toBeCloseTo(-Math.PI, 5);
    expect(Number(cSliderSinHalf.getAttribute('aria-valuemax'))).toBeCloseTo(Math.PI, 5);

    // Verify piMode expanded clamping works for cos and tan via isTrigFn
    selectFunctionTab('Tangente');
    setParamViaBadge('b', '2');
    setParamViaBadge('c', '-pi');
    expect(screen.getByText('h = π/2')).toBeInTheDocument();
    expect(screen.getByTestId('param-badge-c')).toHaveTextContent('-π');
  });

  it('copies expanded plain LaTeX and enforces factored form when adv=0 in URL', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    window.history.replaceState(null, '', '/?fn=quad&b=2&h=3&form=expanded');
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Copiar LaTeX de la ecuación' }));
    expect(writeText).toHaveBeenCalledWith('g(x) = (2x - 6)^2');
    unmount();

    // Explicit adv=0 with form=expanded keeps advancedMode off and resets equationForm to factored
    window.history.replaceState(null, '', '/?fn=quad&form=expanded&adv=0');
    render(<App />);
    expect(screen.queryByTestId('form-expanded')).not.toBeInTheDocument();
    expect(screen.queryByTestId('param-badge-c')).not.toBeInTheDocument();
    expect(window.location.search).not.toContain('form=expanded');
  });

  it('supports piMode in expanded form and hydrates form=expanded from URL', () => {
    window.history.replaceState(null, '', '/?fn=sin&b=2&h=pi/2&form=expanded');
    render(<App />);

    expect(screen.getByTestId('form-expanded')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('param-badge-c')).toHaveTextContent('-π');
    expect(screen.getByText('h = π/2')).toBeInTheDocument();

    const eqImg = within(screen.getByTestId('equation-card')).getAllByRole('img')[0];
    expect(eqImg.getAttribute('aria-label')).toMatch(/\\sin\(.*2.*x - .*\\pi\}?\)/);

    const bridgeImg = within(screen.getByTestId('algebraic-bridge')).getByRole('img');
    expect(bridgeImg.getAttribute('aria-label')).toContain('\\pi');

    openInspectorTab('function');
    expect(screen.getByRole('tab', { name: 'Seno' })).toHaveAttribute('aria-selected', 'true');
  });

  it('supports Custom Precalculus functions, validation, presets, piecewise editor, and expanded form', () => {
    render(<App />);

    // Open custom function editor from 4th category tab inside Función
    selectCategory('custom');
    expect(screen.getByTestId('fn-category-custom')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('custom-function-editor')).toBeInTheDocument();
    const input = screen.getByTestId('custom-expr-input') as HTMLInputElement;
    expect(input.value).toBe('sqrt(9 - x^2)');
    expect(screen.getByRole('img', { name: 'g(x) = \\sqrt{9 - x^2}' })).toBeInTheDocument();

    // Validation error feedback
    fireEvent.change(input, { target: { value: 't^2' } });
    expect(screen.getByTestId('custom-expr-error')).toHaveTextContent('Variable desconocida "t"');

    // Preset rational with detected vertical asymptote
    fireEvent.click(screen.getByTestId('custom-preset-rational-asymptote'));
    expect(screen.getByRole('img', { name: 'g(x) = \\frac{x + 1}{x - 2}' })).toBeInTheDocument();
    expect(screen.getByTestId('asymptote-x')).toHaveTextContent('x = 2');
    expect(screen.getByText('asínt. v.')).toBeInTheDocument();
    expect(screen.queryByText('x = h')).not.toBeInTheDocument();

    // Transform custom function -> shows g(x) = a f(...) + k, algebraic bridge, expanded form, and discrete base f(x) line
    openInspectorTab('transform');
    fireEvent.click(screen.getByTestId('toggle-advanced-mode'));
    setParamViaBadge('a', '2');
    setParamViaBadge('b', '2');
    setParamViaBadge('h', '3');
    setParamViaBadge('k', '1');
    expect(screen.getByTestId('custom-base-latex-line')).toBeInTheDocument();
    expect(within(screen.getByTestId('custom-base-latex-line')).getByRole('img')).toHaveAttribute(
      'aria-label',
      'f(x) = \\frac{x + 1}{x - 2}',
    );
    expect(screen.getByTestId('algebraic-bridge')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('form-expanded'));
    const expandedEqImg = within(screen.getByTestId('equation-card')).getAllByRole('img')[0];
    expect(expandedEqImg.getAttribute('aria-label')).toContain('f(');
    expect(expandedEqImg.getAttribute('aria-label')).toContain('6');

    // Switch to piecewise editor and apply jump preset
    openInspectorTab('function');
    fireEvent.click(screen.getByTestId('custom-mode-piecewise'));
    fireEvent.click(screen.getByTestId('custom-preset-piecewise-jump'));
    expect((screen.getByTestId('piecewise-expr-0') as HTMLInputElement).value).toBe('x^2');
    expect((screen.getByTestId('piecewise-cond-1') as HTMLInputElement).value).toBe('x >= 0');

    // Add a branch and edit it bidirectionally
    fireEvent.click(screen.getByTestId('btn-add-branch'));
    expect(screen.getByTestId('piecewise-expr-2')).toBeInTheDocument();
  });

  it('hydrates custom function expression from URL query params', () => {
    window.history.replaceState(null, '', '/?fn=custom&expr=x%5E3%20-%203x');
    render(<App />);

    expect(screen.getByRole('img', { name: 'g(x) = x^3 - 3x' })).toBeInTheDocument();
    openInspectorTab('function');
    expect(screen.getByTestId('fn-category-custom')).toHaveAttribute('aria-pressed', 'true');
    expect((screen.getByTestId('custom-expr-input') as HTMLInputElement).value).toBe('x^3 - 3x');
  });

  it('supports hybrid quick bar and floating GeoGebra-style keypad dock for expressions and conditions', () => {
    render(<App />);

    selectCategory('custom');
    const input = screen.getByTestId('custom-expr-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'x' } });

    // Inline quick bar inserts ^2 cleanly
    expect(screen.getByTestId('math-quick-bar')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('quick-key-pow-2'));
    expect((screen.getByTestId('custom-expr-input') as HTMLInputElement).value).toBe('x^2');

    // Keypad dock starts closed on desktop and opens via toggle button
    expect(screen.queryByTestId('math-keypad-dock')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('toggle-math-keypad'));
    expect(screen.getByTestId('math-keypad-dock')).toBeInTheDocument();

    // Switch keypad tab to f(x) and insert sin()
    fireEvent.click(screen.getByTestId('keypad-tab-fx'));
    fireEvent.click(screen.getByTestId('keypad-key-sin'));
    expect((screen.getByTestId('custom-expr-input') as HTMLInputElement).value).toContain('sin()');

    // Switch to piecewise mode and focus a condition cell -> auto-selects <= >= tab
    fireEvent.click(screen.getByTestId('custom-mode-piecewise'));
    const cond0 = screen.getByTestId('piecewise-cond-0') as HTMLInputElement;
    fireEvent.focus(cond0);
    expect(screen.getByTestId('keypad-tab-rel')).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByTestId('keypad-key-clear-rel'));
    fireEvent.click(screen.getByTestId('keypad-key-x-rel'));
    fireEvent.click(screen.getByTestId('keypad-key-le'));
    fireEvent.click(screen.getByTestId('keypad-key-n2-rel'));
    expect((screen.getByTestId('piecewise-cond-0') as HTMLInputElement).value).toBe('x<=2');

    // Close keypad dock cleanly
    fireEvent.click(screen.getByTestId('btn-close-keypad'));
    expect(screen.queryByTestId('math-keypad-dock')).not.toBeInTheDocument();
  });

  it('detects a base family transform and loads it into sliders in expanded form', () => {
    render(<App />);

    selectCategory('custom');
    const input = screen.getByTestId('custom-expr-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '-2*sqrt(4 - 2x) + 3' } });

    expect(screen.getByTestId('detected-family-banner')).toBeInTheDocument();
    expect(screen.getByTestId('detected-family-banner')).toHaveTextContent('√x');

    fireEvent.click(screen.getByTestId('btn-apply-detected-family'));

    expect(screen.getByTestId('inspector-tab-transform')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('active-fn-name')).toHaveTextContent('Raíz cuadrada');
    expect(screen.getByTestId('param-badge-a')).toHaveTextContent('-2.0');
    expect(screen.getByTestId('param-badge-b')).toHaveTextContent('-2.0');
    expect(screen.getByTestId('param-badge-c')).toHaveTextContent('4.0');
    expect(screen.getByTestId('param-badge-k')).toHaveTextContent('3.0');
    expect(screen.getByTestId('form-expanded')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('algebraic-bridge')).toBeInTheDocument();

    openInspectorTab('function');
    expect(screen.getByRole('tab', { name: 'Raíz cuadrada' })).toHaveAttribute('aria-selected', 'true');
  });

  it('preserves trailing spaces and empty rows while editing piecewise branches', () => {
    render(<App />);

    selectCategory('custom');
    fireEvent.click(screen.getByTestId('custom-mode-piecewise'));
    fireEvent.click(screen.getByTestId('custom-preset-piecewise-jump'));

    const cond0 = screen.getByTestId('piecewise-cond-0') as HTMLInputElement;
    fireEvent.change(cond0, { target: { value: 'x < ' } });
    expect(cond0.value).toBe('x < ');

    const expr1 = screen.getByTestId('piecewise-expr-1') as HTMLInputElement;
    const cond1 = screen.getByTestId('piecewise-cond-1') as HTMLInputElement;
    fireEvent.change(expr1, { target: { value: '' } });
    fireEvent.change(cond1, { target: { value: '' } });
    expect(screen.getByTestId('piecewise-expr-1')).toBeInTheDocument();
    expect(screen.getByTestId('piecewise-cond-1')).toBeInTheDocument();
  });

  it('navigates the 3-tab inspector flow with buttons, keyboard, and clears witness highlight', () => {
    render(<App />);

    const tabTransform = screen.getByTestId('inspector-tab-transform');
    const tabFunction = screen.getByTestId('inspector-tab-function');
    const tabAnalysis = screen.getByTestId('inspector-tab-analysis');

    expect(tabTransform).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('active-fn-summary')).toBeInTheDocument();
    expect(screen.getByTestId('param-badge-a')).toBeInTheDocument();
    expect(screen.getByTestId('domain-range-card')).toBeInTheDocument();
    expect(screen.queryByTestId('custom-function-editor')).not.toBeInTheDocument();
    expect(screen.queryByTestId('witness-points-table')).not.toBeInTheDocument();

    // Edit/Change button jumps to Función, CTA returns to Transformar
    fireEvent.click(screen.getByTestId('btn-edit-function'));
    expect(tabFunction).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('btn-go-transform')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('btn-go-transform'));
    expect(tabTransform).toHaveAttribute('aria-selected', 'true');

    // Keyboard navigation with wrap-around, Home, and End
    tabTransform.focus();
    fireEvent.keyDown(tabTransform, { key: 'ArrowRight' });
    expect(tabFunction).toHaveAttribute('aria-selected', 'true');
    expect(tabFunction).toHaveFocus();

    fireEvent.keyDown(tabFunction, { key: 'ArrowRight' });
    expect(tabAnalysis).toHaveAttribute('aria-selected', 'true');
    expect(tabAnalysis).toHaveFocus();

    fireEvent.keyDown(tabAnalysis, { key: 'ArrowRight' });
    expect(tabTransform).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabTransform, { key: 'ArrowLeft' });
    expect(tabAnalysis).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabAnalysis, { key: 'Home' });
    expect(tabTransform).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabTransform, { key: 'End' });
    expect(tabAnalysis).toHaveAttribute('aria-selected', 'true');

    // Hovering a witness row highlights on plane; switching away clears highlight
    fireEvent.mouseEnter(screen.getByTestId('witness-row-0'));
    expect(screen.getByTestId('witness-highlight')).toBeInTheDocument();

    openInspectorTab('transform');
    expect(screen.queryByTestId('witness-highlight')).not.toBeInTheDocument();
  });
});
