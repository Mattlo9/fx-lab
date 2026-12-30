import type { ThemeMode } from '@/math';

export interface ExportGraphOptions {
  theme: ThemeMode;
  titleText: string;
  subtitleText?: string;
}

export const THEME_EXPORT_TOKENS: Record<ThemeMode, Record<string, string>> = {
  light: {
    '--bg-canvas': '#FFFFFF',
    '--bg-surface': '#F8FAFC',
    '--bg-elevated': '#FFFFFF',
    '--bg-hover': '#F1F5F9',
    '--border-hairline': '#E2E8F0',
    '--ink-primary': '#0F172A',
    '--ink-muted': '#475569',
    '--grid-line': '#E2E8F0',
    '--axis-line': '#94A3B8',
    '--ghost-curve': '#CBD5E1',
    '--param-a': '#E11D48',
    '--param-h': '#2563EB',
    '--param-k': '#16A34A',
    '--param-b': '#7C3AED',
    '--font-sans': 'Geist, system-ui, -apple-system, sans-serif',
    '--font-mono': 'Geist Mono, ui-monospace, SFMono-Regular, monospace',
  },
  dark: {
    '--bg-canvas': '#000000',
    '--bg-surface': '#181818',
    '--bg-elevated': '#1F1F1F',
    '--bg-hover': '#272727',
    '--border-hairline': '#313131',
    '--ink-primary': '#F8FAFC',
    '--ink-muted': '#A1A1AA',
    '--grid-line': '#272727',
    '--axis-line': '#71717A',
    '--ghost-curve': '#52525B',
    '--param-a': '#FB7185',
    '--param-h': '#60A5FA',
    '--param-k': '#4ADE80',
    '--param-b': '#A78BFA',
    '--font-sans': 'Geist, system-ui, -apple-system, sans-serif',
    '--font-mono': 'Geist Mono, ui-monospace, SFMono-Regular, monospace',
  },
};

const HEADER_HEIGHT = 56;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function readSvgDimensions(svgEl: SVGSVGElement): { width: number; height: number } {
  const vb = svgEl.getAttribute('viewBox');
  if (vb) {
    const parts = vb.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3]) && parts[2] > 0 && parts[3] > 0) {
      return { width: Math.round(parts[2]), height: Math.round(parts[3]) };
    }
  }
  const w = Number(svgEl.getAttribute('width')) || 640;
  const h = Number(svgEl.getAttribute('height')) || 640;
  return { width: Math.round(w), height: Math.round(h) };
}

function resolveCssVars(xml: string, tokens: Record<string, string>): string {
  return xml.replace(/var\((--[a-z0-9-]+)\)/gi, (match, token: string) => tokens[token] ?? match);
}

export function buildStandaloneSvgString(
  svgEl: SVGSVGElement,
  options: ExportGraphOptions,
): string {
  const { theme, titleText, subtitleText } = options;
  const tokens = THEME_EXPORT_TOKENS[theme];
  const { width, height } = readSvgDimensions(svgEl);
  const totalHeight = height + HEADER_HEIGHT;

  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  const innerContent = resolveCssVars(clone.innerHTML, tokens);

  const safeTitle = escapeXml(titleText);
  const safeSubtitle = subtitleText ? escapeXml(subtitleText) : '';

  const subtitleNode = safeSubtitle
    ? `<text x="20" y="43" fill="${tokens['--ink-muted']}" font-family="${tokens['--font-sans']}" font-size="12" font-weight="400">${safeSubtitle}</text>`
    : '';

  const titleY = safeSubtitle ? 24 : 33;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${totalHeight}" viewBox="0 0 ${width} ${totalHeight}">`,
    `<rect x="0" y="0" width="${width}" height="${totalHeight}" fill="${tokens['--bg-canvas']}" />`,
    `<rect x="0" y="0" width="${width}" height="${HEADER_HEIGHT}" fill="${tokens['--bg-surface']}" />`,
    `<line x1="0" y1="${HEADER_HEIGHT}" x2="${width}" y2="${HEADER_HEIGHT}" stroke="${tokens['--border-hairline']}" stroke-width="1" />`,
    `<text x="20" y="${titleY}" fill="${tokens['--ink-primary']}" font-family="${tokens['--font-mono']}" font-size="15" font-weight="600">${safeTitle}</text>`,
    subtitleNode,
    `<text x="${width - 20}" y="33" text-anchor="end" fill="${tokens['--ink-muted']}" font-family="${tokens['--font-sans']}" font-size="12" font-weight="600">fx lab</text>`,
    `<g transform="translate(0, ${HEADER_HEIGHT})">${innerContent}</g>`,
    `</svg>`,
  ].join('');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportGraphAsSvg(
  svgEl: SVGSVGElement,
  options: ExportGraphOptions,
  filename = 'fx-lab-grafica.svg',
): void {
  const svgString = buildStandaloneSvgString(svgEl, options);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, filename);
}

export function exportGraphAsPng(
  svgEl: SVGSVGElement,
  options: ExportGraphOptions,
  filename = 'fx-lab-grafica-3x.png',
  scale = 3,
): Promise<void> {
  const svgString = buildStandaloneSvgString(svgEl, options);
  const { width, height } = readSvgDimensions(svgEl);
  const totalHeight = height + HEADER_HEIGHT;

  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(totalHeight * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('No se pudo inicializar el lienzo de exportación.'));
          return;
        }
        ctx.scale(scale, scale);
        ctx.fillStyle = THEME_EXPORT_TOKENS[options.theme]['--bg-canvas'];
        ctx.fillRect(0, 0, width, totalHeight);
        ctx.drawImage(img, 0, 0, width, totalHeight);
        URL.revokeObjectURL(url);

        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('No se pudo generar la imagen PNG.'));
            return;
          }
          triggerDownload(blob, filename);
          resolve();
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo renderizar el SVG para exportar PNG.'));
    };

    img.src = url;
  });
}
