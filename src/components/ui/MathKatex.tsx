import { memo, useMemo } from 'react';
import katex from 'katex';
import { cn } from '@/lib/utils';

export interface MathKatexProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
  ariaLabel?: string;
}

export const MathKatex = memo(function MathKatex({
  latex,
  displayMode = false,
  className,
  ariaLabel,
}: MathKatexProps) {
  const html = useMemo(() => {
    return katex.renderToString(latex, {
      throwOnError: false,
      displayMode,
      strict: false,
      trust: false,
    });
  }, [latex, displayMode]);

  return (
    <span
      className={cn(displayMode ? 'block' : 'inline-block', className)}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});
