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
        'border border-[color:var(--line)] bg-[color:var(--surface)]',
        className,
      )}
    >
      {children}
    </div>
  );
}
