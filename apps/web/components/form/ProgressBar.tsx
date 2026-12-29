'use client';

interface ProgressBarProps {
  /** 0 to 1. */
  progress: number;
  /** Current step, e.g. "Question 3 of 7". */
  label: string;
}

/** Thin progress line for the public form, coloured by the theme. */
export function ProgressBar({ progress, label }: ProgressBarProps) {
  const percent = Math.round(Math.max(0, Math.min(1, progress)) * 100);

  return (
    <div className="mt-5">
      <div
        role="progressbar"
        aria-label="Form progress"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={label}
        className="h-0.5 w-full overflow-hidden rounded-full"
        style={{ background: 'color-mix(in srgb, var(--text-secondary) 25%, transparent)' }}
      >
        <div
          className="h-full transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${percent}%`, background: 'var(--text-accent)' }}
        />
      </div>
    </div>
  );
}
