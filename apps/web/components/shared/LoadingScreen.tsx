import { Loader2 } from 'lucide-react';

export interface LoadingScreenProps {
  /** `fullscreen` covers the page; `inline` sits inside a panel. */
  readonly variant:  'fullscreen' | 'inline';
  readonly message?: string;
}

/** A spinner and a line of text. */
export default function LoadingScreen({ variant, message = 'Loading…' }: LoadingScreenProps) {
  const place = variant === 'fullscreen' ? 'fixed inset-0 z-[200] bg-[#101013]' : 'min-h-[200px] w-full';
  return (
    <div role="status" className={`flex items-center justify-center gap-2.5 text-sm text-[#a9a9b4] ${place}`}>
      <Loader2 size={16} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      {message}
    </div>
  );
}
