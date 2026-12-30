import {
  DEFAULT_PARAMS,
  type BaseFnId,
  type ChallengeLevel,
  type ThemeMode,
  type TransformParams,
} from '@/math';
import type { LabMode } from '@/state/useLabState';
import { DEFAULT_NAV_VARIANT, type NavVariantId } from './navVariants';
import { NavClusters } from './nav-variants/NavClusters';
import { NavFramed } from './nav-variants/NavFramed';
import { NavIsland } from './nav-variants/NavIsland';
import { NavMinimal } from './nav-variants/NavMinimal';
import type { TopBarVariantProps } from './TopBarShared';
import { useTopBarActions } from './useTopBarActions';

export interface TopBarProps {
  variant?: NavVariantId;
  mode: LabMode;
  theme: ThemeMode;
  fn?: BaseFnId;
  params?: TransformParams;
  colorCoded?: boolean;
  piMode?: boolean;
  advancedMode?: boolean;
  challengeLevel?: ChallengeLevel;
  challengeStreak?: number;
  onSelectMode: (mode: LabMode) => void;
  onToggleTheme: () => void;
  onCopyShareUrl: () => Promise<boolean>;
  onExportPng: () => Promise<void>;
  onExportSvg: () => void;
}

export function TopBar({
  variant = DEFAULT_NAV_VARIANT,
  mode,
  theme,
  fn = 'quad',
  params = DEFAULT_PARAMS,
  colorCoded = true,
  piMode = false,
  advancedMode = false,
  challengeLevel = 1,
  challengeStreak = 0,
  onSelectMode,
  onToggleTheme,
  onCopyShareUrl,
  onExportPng,
  onExportSvg,
}: TopBarProps) {
  const actions = useTopBarActions({
    onCopyShareUrl,
    onExportPng,
    onExportSvg,
  });

  const sharedProps: TopBarVariantProps = {
    mode,
    theme,
    fn,
    params,
    colorCoded,
    piMode,
    advancedMode,
    challengeLevel,
    challengeStreak,
    onSelectMode,
    onToggleTheme,
    actions,
  };

  switch (variant) {
    case 'clusters':
      return <NavClusters {...sharedProps} />;
    case 'framed':
      return <NavFramed {...sharedProps} />;
    case 'minimal':
      return <NavMinimal {...sharedProps} />;
    case 'island':
    default:
      return <NavIsland {...sharedProps} />;
  }
}
