import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 caption-4 tabular-nums transition-colors duration-200',
  {
    variants: {
      variant: {
        neutral: 'border-hairline bg-surface text-ink-muted',
        a: 'border-param-a/30 bg-param-a-soft text-param-a',
        h: 'border-param-h/30 bg-param-h-soft text-param-h',
        k: 'border-param-k/30 bg-param-k-soft text-param-k',
        b: 'border-param-b/30 bg-param-b-soft text-param-b',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
