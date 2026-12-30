'use client';

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { THEME_REGISTRY, resolveAccent, themeCssVariables, type ThemeKey, type ThemeSettings } from '@repo/shared';
import { EFFECTS, createEffectEngine, type EffectEngine, type Point, type Rect } from '~/lib/effects';

export interface ThemeStageHandle {
  /** Plays the finale from a point in viewport coordinates (the Submit button). */
  playFinale(from?: Point): void;
  /** Returns to the ambient effect, so the finale can be watched again. */
  resetFinale(): void;
}

interface ThemeStageProps {
  theme:    ThemeKey;
  settings: ThemeSettings;
  /** Respondent progress from 0 to 1. */
  progress: number;
  /** Animate even when the system asks for reduced motion. See ThemeDemo. */
  ignoreReducedMotion?: boolean;
  children: ReactNode;
  ref?:     Ref<ThemeStageHandle>;
}

const PHONE = 640;

/**
 * Paints a theme's background and effect behind its children, and scrolls them.
 * Fills its parent. Elements marked `data-keep="column"` (wide screens) or
 * `data-keep="card"` (phones) are kept clear of particles.
 */
export default function ThemeStage({ theme, settings, progress, ignoreReducedMotion = false, children, ref }: ThemeStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<EffectEngine | null>(null);
  const [failed, setFailed] = useState(false);

  const accent = resolveAccent(theme, settings.accent);
  const factory = settings.effect ? EFFECTS[theme] : undefined;

  // The engine reads the latest values when it is created, without restarting for them.
  const latest = useRef({ accent, progress });
  latest.current = { accent, progress };

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!factory || !root || !canvas) return;
    setFailed(false);

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let engine: EffectEngine | null = null;
    let lastRects = '';
    // A stage scrolled out of view (the landing page demo) need not animate.
    let onScreen = true;
    let visibilityChanged = () => {};

    function measure(): void {
      const box = root!.getBoundingClientRect();
      const kind = box.width < PHONE ? 'card' : 'column';
      const rects: Rect[] = [...root!.querySelectorAll(`[data-keep="${kind}"]`)].map((element) => {
        const r = element.getBoundingClientRect();
        return { left: r.left - box.left, top: r.top - box.top, width: r.width, height: r.height };
      });
      const key = JSON.stringify(rects);
      if (key === lastRects) return;
      lastRects = key;
      engine?.setKeepClear(rects);
    }

    function resize(): void {
      lastRects = '';
      measure();
      engine?.resize(root!.clientWidth, root!.clientHeight, window.devicePixelRatio);
    }

    function create(): void {
      engine?.destroy();
      engine = createEffectEngine({
        canvas: canvas!,
        factory: factory!,
        accent: latest.current.accent,
        progress: latest.current.progress,
        host: {
          requestFrame: (callback) => window.requestAnimationFrame(callback),
          cancelFrame: (handle) => window.cancelAnimationFrame(handle),
          isHidden: () => document.hidden || !onScreen,
          onVisibilityChange: (callback) => {
            visibilityChanged = callback;
            document.addEventListener('visibilitychange', callback);
            return () => document.removeEventListener('visibilitychange', callback);
          },
          reducedMotion: motion.matches,
        },
        ignoreReducedMotion,
        onError: (error) => {
          console.error('Theme effect stopped', error);
          setFailed(true);
        },
      });
      engineRef.current = engine;
      resize();
    }

    const viewport = new IntersectionObserver(([entry]) => {
      onScreen = entry!.isIntersecting;
      visibilityChanged();
    });
    viewport.observe(root);
    create();
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    // Content moves as questions change and the page scrolls.
    const timer = window.setInterval(measure, 150);
    root.addEventListener('scroll', measure, { capture: true, passive: true });
    motion.addEventListener('change', create);

    return () => {
      motion.removeEventListener('change', create);
      root.removeEventListener('scroll', measure, { capture: true });
      window.clearInterval(timer);
      observer.disconnect();
      viewport.disconnect();
      engine?.destroy();
      engineRef.current = null;
    };
  }, [factory, theme, ignoreReducedMotion]);

  useEffect(() => {
    engineRef.current?.setProgress(progress);
    // Going back below full progress means the form was started again.
    if (progress < 1) engineRef.current?.resetFinale();
  }, [progress]);

  useEffect(() => {
    engineRef.current?.setAccent(accent);
  }, [accent]);

  useImperativeHandle(ref, () => ({
    resetFinale() {
      engineRef.current?.resetFinale();
    },
    playFinale(from) {
      const box = rootRef.current?.getBoundingClientRect();
      if (!box) return;
      engineRef.current?.playFinale(
        from ? { x: from.x - box.left, y: from.y - box.top } : { x: box.width / 2, y: box.height * 0.62 },
      );
    },
  }), []);

  return (
    <div
      ref={rootRef}
      data-theme={theme}
      data-scheme={THEME_REGISTRY[theme].scheme}
      data-ignore-reduced-motion={ignoreReducedMotion || undefined}
      className="ff-stage @container relative isolate h-full w-full overflow-hidden"
      style={themeCssVariables(theme, accent)}
    >
      {factory && (
        <canvas
          // A fresh canvas per effect, so nothing of the last one lingers.
          key={theme}
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
          style={{ visibility: failed ? 'hidden' : 'visible' }}
        />
      )}
      <div className="absolute inset-0 overflow-y-auto overflow-x-hidden">{children}</div>
    </div>
  );
}
