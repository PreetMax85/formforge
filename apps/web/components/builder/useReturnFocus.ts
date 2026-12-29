'use client';

import { useState } from 'react';

/**
 * For a dialog that is mounted while open and has no Radix trigger: remembers
 * what had focus and gives it back on close.
 */
export function useReturnFocus(): (event: Event) => void {
  const [opener] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)));
  return (event) => {
    event.preventDefault();
    opener?.focus();
  };
}
