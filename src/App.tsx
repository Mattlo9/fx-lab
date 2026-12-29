import { useEffect, useState } from 'react';
import { CheckCircle, Function as FunctionIcon, Moon, Sun } from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MathKatex } from '@/components/ui/MathKatex';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BASE_FUNCTIONS,
  DEFAULT_PARAMS,
  PARAM_COLORS_DARK,
  PARAM_COLORS_LIGHT,
  computeDomainRange,
  formatEquationLatex,
  formatFixed,
  type BaseFnId,
  type ThemeMode,
} from '@/math';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document === 'undefined') return 'light';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });
  const [fn, setFn] = useState<BaseFnId>('quad');
  const [a, setA] = useState(DEFAULT_PARAMS.a);
  const [h, setH] = useState(DEFAULT_PARAMS.h);
  const [k, setK] = useState(DEFAULT_PARAMS.k);
  const [colorCoded, setColorCoded] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('fx_lab_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const colors = theme === 'dark' ? PARAM_COLORS_DARK : PARAM_COLORS_LIGHT;
  const params = { a, b: 1, h, k };
  const equationLatex = formatEquationLatex(fn, params, { colorCoded, colors });
  const domRan = computeDomainRange(fn, params, { colorCoded, colors });

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="h-12 border-b border-hairline bg-surface px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-md border border-hairline bg-elevated flex items-center justify-center text-ink">
            <FunctionIcon size={16} weight="bold" aria-hidden="true" />
          </div>
          <span className="title-4 tracking-tight">fx lab</span>
          <Badge variant="neutral">Fase 1</Badge>
        </div>

        <Button
          variant="icon"
          size="icon"
          onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </Button>
      </header>

      <main className="mx-auto max-w-4xl p-6 flex flex-col gap-6">
        <section className="rounded-xl border border-hairline bg-surface p-6 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-param-k">
            <CheckCircle size={18} weight="fill" aria-hidden="true" />
            <span className="caption-3">Sistema de diseño y núcleo matemático listos</span>
          </div>
          <h1 className="heading-5 text-ink">Base técnica verificada para fx lab</h1>
          <p className="body-6 text-ink-muted max-w-[65ch]">
            Esta vista previa temporal valida los tokens de color claro y oscuro, los primitivos
            accesibles, el renderizado con KaTeX y el cálculo puro de ecuaciones, dominio y rango.
            El plano cartesiano interactivo se incorporará en la Fase 2.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 rounded-xl border border-hairline bg-elevated p-5 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <span className="title-4 text-ink">Ecuación viva (KaTeX)</span>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <span className="caption-4 text-ink-muted">Código de color</span>
                <Switch checked={colorCoded} onCheckedChange={setColorCoded} />
              </label>
            </div>

            <div className="rounded-lg border border-hairline bg-surface p-5 min-h-20 flex items-center justify-center overflow-x-auto">
              <MathKatex latex={equationLatex} displayMode className="text-2xl text-ink" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-hairline bg-surface p-3 flex flex-col gap-1">
                <span className="caption-4 text-ink-muted">Dominio</span>
                <MathKatex latex={domRan.domainLatex} className="text-base text-ink" />
              </div>
              <div className="rounded-lg border border-hairline bg-surface p-3 flex flex-col gap-1">
                <span className="caption-4 text-ink-muted">Rango</span>
                <MathKatex latex={domRan.rangeLatex} className="text-base text-ink" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge variant="a">a · Escala / Reflexión</Badge>
              <Badge variant="h">h · Horizontal</Badge>
              <Badge variant="k">k · Vertical</Badge>
              <Badge variant="b">b · Avanzado</Badge>
            </div>
          </div>

          <div className="md:col-span-5 rounded-xl border border-hairline bg-surface p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="title-4 text-ink">Función base</span>
              <Tabs value={fn} onValueChange={(v) => setFn(v as BaseFnId)}>
                <TabsList className="w-full grid grid-cols-4 gap-0.5 bg-elevated">
                  {BASE_FUNCTIONS.map((item) => (
                    <TabsTrigger key={item.id} value={item.id} className="px-1.5 py-1.5">
                      <MathKatex latex={item.labelLatex} className="text-sm" />
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            <div className="flex flex-col gap-3.5 pt-2 border-t border-hairline">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="caption-4 text-ink">a</span>
                  <span className="font-mono caption-3 tabular-nums text-param-a">
                    {formatFixed(a)}
                  </span>
                </div>
                <Slider
                  min={-4}
                  max={4}
                  step={0.25}
                  value={[a]}
                  onValueChange={([v]) => setA(v)}
                  accentColor="var(--param-a)"
                  aria-label="Parámetro a"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="caption-4 text-ink">h</span>
                  <span className="font-mono caption-3 tabular-nums text-param-h">
                    {formatFixed(h)}
                  </span>
                </div>
                <Slider
                  min={-8}
                  max={8}
                  step={0.5}
                  value={[h]}
                  onValueChange={([v]) => setH(v)}
                  accentColor="var(--param-h)"
                  aria-label="Parámetro h"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="caption-4 text-ink">k</span>
                  <span className="font-mono caption-3 tabular-nums text-param-k">
                    {formatFixed(k)}
                  </span>
                </div>
                <Slider
                  min={-8}
                  max={8}
                  step={0.5}
                  value={[k]}
                  onValueChange={([v]) => setK(v)}
                  accentColor="var(--param-k)"
                  aria-label="Parámetro k"
                />
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              className="mt-auto w-full"
              onClick={() => {
                setA(DEFAULT_PARAMS.a);
                setH(DEFAULT_PARAMS.h);
                setK(DEFAULT_PARAMS.k);
              }}
            >
              Reiniciar parámetros
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
