import { cn } from '../lib';

export function ScoreBar({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[color:var(--line-soft)]">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            score >= 80 ? 'bg-emerald-500' : score >= 65 ? 'bg-[color:var(--brand)]' : 'bg-amber-500',
          )}
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
      <div className="w-12 text-right text-sm font-semibold text-[color:var(--ink-soft)]">{score}</div>
    </div>
  );
}
