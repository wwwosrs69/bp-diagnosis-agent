import type { PropsWithChildren } from 'react';
import { cn } from '../lib';

export function Panel({
  children,
  className,
}: PropsWithChildren<{
  className?: string;
}>) {
  return (
    <div
      className={cn(
        'rounded-[28px] border border-[color:var(--line)] bg-[color:var(--surface)] shadow-[0_20px_60px_rgba(77,54,34,0.08)] backdrop-blur',
        className,
      )}
    >
      {children}
    </div>
  );
}
