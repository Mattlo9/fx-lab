export type NavVariantId = 'island' | 'clusters' | 'framed' | 'minimal';

export interface NavVariantMeta {
  id: NavVariantId;
  number: 1 | 2 | 3 | 4;
  shortName: string;
  label: string;
  description: string;
}

export const NAV_VARIANTS: readonly NavVariantMeta[] = [
  {
    id: 'island',
    number: 1,
    shortName: 'Isla',
    label: 'Isla flotante',
    description: 'Cápsula flotante centrada con desenfoque y selector deslizante',
  },
  {
    id: 'clusters',
    number: 2,
    shortName: 'Islas',
    label: 'Islas de herramienta',
    description: 'Tres módulos flotantes separados al estilo del plano cartesiano',
  },
  {
    id: 'framed',
    number: 3,
    shortName: 'Enmarcada',
    label: 'Barra enmarcada',
    description: 'Encabezado alineado al grid con pestañas subrayadas y CTA Exportar',
  },
  {
    id: 'minimal',
    number: 4,
    shortName: 'Minimal',
    label: 'Minimalista',
    description: 'Sin marco exterior, telemetría viva de parámetros y botones píldora',
  },
] as const;

export const DEFAULT_NAV_VARIANT: NavVariantId = 'island';

const STORAGE_KEY = 'fx_lab_nav_variant';

const NUMBER_TO_VARIANT: Record<string, NavVariantId> = {
  '1': 'island',
  '2': 'clusters',
  '3': 'framed',
  '4': 'minimal',
};

const ID_SET = new Set<string>(NAV_VARIANTS.map((v) => v.id));

export function parseNavVariant(raw: string | null | undefined): NavVariantId | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized in NUMBER_TO_VARIANT) {
    return NUMBER_TO_VARIANT[normalized];
  }
  if (ID_SET.has(normalized)) {
    return normalized as NavVariantId;
  }
  return null;
}

export function readNavVariantFromHash(hash: string): NavVariantId | null {
  const cleaned = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!cleaned) return null;
  const params = new URLSearchParams(cleaned);
  return parseNavVariant(params.get('nav'));
}

export function readInitialNavVariant(): NavVariantId {
  if (typeof window === 'undefined') return DEFAULT_NAV_VARIANT;

  const fromHash = readNavVariantFromHash(window.location.hash);
  if (fromHash) return fromHash;

  try {
    const fromSearch = parseNavVariant(new URLSearchParams(window.location.search).get('nav'));
    if (fromSearch) return fromSearch;
  } catch {
    // Ignore malformed search strings
  }

  try {
    const fromStorage = parseNavVariant(window.localStorage.getItem(STORAGE_KEY));
    if (fromStorage) return fromStorage;
  } catch {
    // Ignore storage errors in restricted environments
  }

  return DEFAULT_NAV_VARIANT;
}

export function saveNavVariant(variant: NavVariantId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, variant);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getNavVariantMeta(id: NavVariantId): NavVariantMeta {
  return NAV_VARIANTS.find((item) => item.id === id) ?? NAV_VARIANTS[0];
}
