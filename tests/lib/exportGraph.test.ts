import { describe, expect, it } from 'vitest';
import { THEME_EXPORT_TOKENS, buildStandaloneSvgString } from '@/lib/exportGraph';

describe('exportGraph', () => {
  it('resolves CSS variables into concrete hex colors for light and dark exports', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 600 400');
    svg.innerHTML =
      '<path d="M0 0 L100 100" stroke="var(--ink-primary)" /><line stroke="var(--param-b)" />';

    const lightXml = buildStandaloneSvgString(svg, {
      theme: 'light',
      titleText: 'g(x) = x^2',
      subtitleText: 'Función base sin transformaciones activas.',
    });
    expect(lightXml).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(lightXml).toContain('width="600" height="456"');
    expect(lightXml).toContain(THEME_EXPORT_TOKENS.light['--ink-primary']);
    expect(lightXml).toContain(THEME_EXPORT_TOKENS.light['--param-b']);
    expect(lightXml).not.toContain('var(--');
    expect(lightXml).toContain('g(x) = x^2');
    expect(lightXml).toContain('fx lab');

    const darkXml = buildStandaloneSvgString(svg, {
      theme: 'dark',
      titleText: 'g(x) = -√(x - 2)',
    });
    expect(darkXml).toContain(THEME_EXPORT_TOKENS.dark['--bg-canvas']);
    expect(darkXml).toContain(THEME_EXPORT_TOKENS.dark['--param-b']);
    expect(darkXml).not.toContain('var(--');
  });

  it('escapes XML special characters in title and subtitle', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '500');
    svg.setAttribute('height', '500');

    const xml = buildStandaloneSvgString(svg, {
      theme: 'light',
      titleText: 'a < 0 & b > 0',
      subtitleText: '"Prueba"',
    });
    expect(xml).toContain('a &lt; 0 &amp; b &gt; 0');
    expect(xml).toContain('&quot;Prueba&quot;');
  });
});
