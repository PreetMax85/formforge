import type { ReactNode } from 'react';

interface PanelProps {
  title: string;
  /** Sits at the right end of the title row: a link or a control. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** A titled box on a dashboard page, in the builder's colours. */
export default function Panel({ title, action, className = '', children }: PanelProps) {
  return (
    <section className={`min-w-0 rounded-xl border border-[#26262c] bg-[#17171a] p-5 ${className}`}>
      <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#ededf0]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Holds a panel's place while its data loads. */
export function PanelSkeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`min-h-56 animate-pulse rounded-xl border border-[#26262c] bg-[#17171a] motion-reduce:animate-none ${className}`} />;
}

export function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-[13px] leading-6 text-[#a9a9b4]">{children}</p>;
}
