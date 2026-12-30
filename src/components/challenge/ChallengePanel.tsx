import {
  ArrowRight,
  CheckCircle,
  Flame,
  Lightbulb,
  Shuffle,
  Trophy,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ChallengeLevel, ChallengeProgress, ChallengeSpec } from '@/math';

export interface ChallengePanelProps {
  level: ChallengeLevel;
  challenge: ChallengeSpec;
  matched: boolean;
  hintStage: 0 | 1 | 2;
  progress: ChallengeProgress;
  onSelectLevel: (level: ChallengeLevel) => void;
  onRevealHint: () => void;
  onNextChallenge: () => void;
  onRandomChallenge: () => void;
}

const LEVELS: readonly ChallengeLevel[] = [1, 2, 3];

export function ChallengePanel({
  level,
  challenge,
  matched,
  hintStage,
  progress,
  onSelectLevel,
  onRevealHint,
  onNextChallenge,
  onRandomChallenge,
}: ChallengePanelProps) {
  const totalSolved =
    progress.solvedByLevel[1] + progress.solvedByLevel[2] + progress.solvedByLevel[3];

  const hintLabel =
    hintStage === 0 ? 'Ver pista' : hintStage === 1 ? 'Pista 2/2' : 'Pistas (2/2)';

  return (
    <section
      aria-label="Modo desafío"
      data-testid="challenge-panel"
      className="rounded-xl border border-hairline bg-surface p-2.5 flex flex-col gap-2 shrink-0"
    >
      {/* Row 1: Level tabs + Streak / Solved */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Nivel de desafío"
          className="inline-flex items-center rounded-lg border border-hairline bg-elevated p-0.5 gap-0.5"
        >
          {LEVELS.map((lvl) => {
            const isSelected = level === lvl;
            return (
              <button
                key={lvl}
                type="button"
                role="tab"
                data-testid={`level-tab-${lvl}`}
                aria-selected={isSelected}
                onClick={() => onSelectLevel(lvl)}
                className={`rounded-md border px-2 py-1 caption-4 transition-weighted transition-[color,background-color,border-color] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                  isSelected
                    ? 'border-hairline bg-surface text-ink font-semibold'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                Nivel {lvl}
              </button>
            );
          })}
        </div>

        <div
          data-testid="challenge-streak"
          className="inline-flex items-center gap-2 font-mono caption-5 tabular-nums text-ink-muted"
        >
          <span className="inline-flex items-center gap-1" title="Racha actual">
            <Flame
              size={13}
              weight={progress.streak > 0 ? 'fill' : 'regular'}
              className={progress.streak > 0 ? 'text-param-a' : 'text-ink-muted'}
              aria-hidden="true"
            />
            <span className={progress.streak > 0 ? 'text-ink font-semibold' : ''}>
              Racha {progress.streak}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1" title="Retos resueltos">
            <Trophy size={13} aria-hidden="true" />
            <span>{totalSolved}</span>
          </span>
        </div>
      </div>

      {/* Row 2: Status + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div data-testid="challenge-status" className="min-w-0">
          {matched ? (
            <Badge variant="k" className="py-1 font-medium">
              <CheckCircle size={13} weight="fill" aria-hidden="true" />
              <span>Objetivo logrado</span>
            </Badge>
          ) : (
            <span className="caption-4 text-ink-muted">Iguala la curva Meta</span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-testid="btn-hint"
            disabled={hintStage >= 2}
            onClick={onRevealHint}
            className="h-7 px-2 caption-4"
          >
            <Lightbulb size={13} aria-hidden="true" />
            <span>{hintLabel}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="btn-random-challenge"
            onClick={onRandomChallenge}
            title="Generar un reto aleatorio nuevo"
            aria-label="Nuevo reto aleatorio"
            className="h-7 px-2 caption-4"
          >
            <Shuffle size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Nuevo</span>
          </Button>

          <Button
            type="button"
            variant={matched ? 'primary' : 'secondary'}
            size="sm"
            data-testid="btn-next-challenge"
            onClick={onNextChallenge}
            className="h-7 px-2 caption-4"
          >
            <span>Siguiente</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Progressive hints */}
      {hintStage >= 1 && (
        <div
          data-testid="challenge-hint-box"
          className="rounded-lg border border-hairline bg-elevated px-2.5 py-1.5 flex flex-col gap-1 caption-5 text-ink"
        >
          <p>
            <span className="font-semibold text-ink">Pista 1:</span> {challenge.hint1}
          </p>
          {hintStage >= 2 && (
            <p className="border-t border-hairline pt-1">
              <span className="font-semibold text-ink">Pista 2:</span> {challenge.hint2}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
