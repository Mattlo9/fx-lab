---
name: "Mini-laboratorio de Transformaciones de Funciones"
description: "Minimalist academic light-mode design system inspired by Linear and Desmos for interactive algebra and precalculus."
---

## Overview

A crisp, focused academic minimalism design system built for interactive mathematical exploration. Inspired by Linear's structural precision and Desmos's graphical clarity, the interface pairs a pure white canvas and subtle slate surfaces with a strict three-color parameter coding system (`a` in crimson, `h` in royal blue, `k` in emerald green). Generous whitespace, 1px hairline borders, and zero decorative gradients keep the user's attention on the live equation and Cartesian plane.

## Colors

Pure white (`#FFFFFF`) serves as the primary canvas, with subtle cool-gray cards (`#F8FAFC`) separated by 1px neutral borders (`#E2E8F0`) and dark slate typography (`#0F172A`). Three synchronized accent colors map directly to the transformation parameters `a`, `h`, and `k` across sliders, the live focal equation, and domain/range notation.

```yaml
colors:
  canvas: "#FFFFFF"
  on-canvas: "#0F172A"
  surface: "#F8FAFC"
  on-surface: "#0F172A"
  on-surface-muted: "#475569"
  border: "#E2E8F0"
  primary: "#0F172A"
  on-primary: "#FFFFFF"
  param-a: "#E11D48"
  param-a-soft: "#FFF1F2"
  param-h: "#2563EB"
  param-h-soft: "#EFF6FF"
  param-k: "#16A34A"
  param-k-soft: "#F0FDF4"
  grid-line: "#E2E8F0"
  axis-line: "#94A3B8"
  ghost-curve: "#CBD5E1"
```

## Typography

A dual-font academic hierarchy: **Commissioner** provides clean geometric legibility for UI labels, segmented controls, and buttons; **Crimson Pro** delivers crisp mathematical serif styling for live equations, function notation, and interval notation; **Source Code Pro** ensures tabular alignment for numeric parameter readouts and coordinate values.

```yaml
typography:
  math-display:
    fontFamily: "Crimson Pro"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 44px
    letterSpacing: -0.2px
  math-display-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
    letterSpacing: -0.1px
  math-lg:
    fontFamily: "Crimson Pro"
    fontSize: 20px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0px
  math-md:
    fontFamily: "Crimson Pro"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Commissioner"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop-first single-screen application locked to 100% viewport height (`min-h-screen`) with no page scrolling. A slim top bar sits above a strict 2-column grid (30% left control panel, 70% right visual stage) built on an 8px spacing rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  page-margin: 24px
```

## Elevation & Depth

Flat, low-contrast structural clarity. Hierarchy is established exclusively through 1px neutral borders (`#E2E8F0`) and subtle surface contrast (`#FFFFFF` vs. `#F8FAFC`), with no heavy drop shadows and no decorative gradients.

## Shapes

Clean, restrained corner radii: `6px` for segmented pills and compact buttons, `8px` for inner cards and badges, and `12px` for primary panel containers.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Instant, crisp feedback that never distracts from mathematical observation. Button and segmented control transitions complete in `120ms`, while graph updates and vertex tooltips respond synchronously with slider movement.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

Academic, concise, and written in Spanish. Labels use exact mathematical terminology (`Función base`, `Parámetros`, `Dominio y Rango`) without marketing fluff. Numeric values use fixed decimal precision (`2.0`, `1.5`, `-1.0`) in tabular monospace, while equations and intervals use standard mathematical notation.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Slider** → `@components/slider.html` — `slider-continuous`, `slider-discrete`, `slider-range`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
