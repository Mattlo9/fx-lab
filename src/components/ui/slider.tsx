import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';

export interface SliderProps
  extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  accentColor?: string;
}

export const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  SliderProps
>(({ className, accentColor = 'var(--ink-primary)', style, ...props }, ref) => {
  const mergedStyle = {
    '--slider-accent': accentColor,
    ...style,
  } as React.CSSProperties;

  return (
    <SliderPrimitive.Root
      ref={ref}
      style={mergedStyle}
      className={cn(
        'relative flex w-full touch-none select-none items-center py-1 cursor-pointer data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-hairline">
        <SliderPrimitive.Range
          className="absolute h-full rounded-full"
          style={{ backgroundColor: 'var(--slider-accent)' }}
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        className="block h-4 w-4 rounded-full border-2 border-canvas shadow-[0_0_0_1px_var(--border-hairline)] transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        style={
          {
            backgroundColor: 'var(--slider-accent)',
            '--tw-ring-color': 'var(--slider-accent)',
          } as React.CSSProperties
        }
      />
    </SliderPrimitive.Root>
  );
});
Slider.displayName = 'Slider';
