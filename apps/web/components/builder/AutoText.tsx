'use client';

import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

type AutoTextProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & {
  value: string;
  onChange: (value: string) => void;
};

/** Text edited in place: a borderless textarea as tall as its contents. */
export default function AutoText({ value, onChange, onKeyDown, className = '', ...rest }: AutoTextProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => {
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight}px`;
    };
    fit();
    // The wrapping changes with the width and once the theme's font loads.
    const observer = new ResizeObserver(fit);
    observer.observe(element.parentElement ?? element);
    void document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
      onKeyDown={(e) => {
        // Enter while composing (IME) picks a word; it is not ours.
        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
          e.preventDefault();
          e.currentTarget.blur();
        }
        onKeyDown?.(e);
      }}
      className={`ff-edit ${className}`}
      {...rest}
    />
  );
}
