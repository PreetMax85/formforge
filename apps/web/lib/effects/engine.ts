import type { Effect, EffectFactory, EffectFrame, Point, Rect } from './types';

/** The browser pieces the engine needs, passed in so it can be tested. */
export interface EngineHost {
  requestFrame(callback: (timeMs: number) => void): number;
  cancelFrame(handle: number): void;
  isHidden(): boolean;
  /** Calls `callback` when page visibility changes; returns an unsubscribe. */
  onVisibilityChange(callback: () => void): () => void;
  reducedMotion: boolean;
}

export interface EffectEngine {
  resize(width: number, height: number, pixelRatio: number): void;
  setProgress(progress: number): void;
  setAccent(accent: string): void;
  setKeepClear(rects: readonly Rect[]): void;
  playFinale(origin: Point): void;
  resetFinale(): void;
  destroy(): void;
}

interface EngineOptions {
  canvas:   HTMLCanvasElement;
  factory:  EffectFactory;
  accent:   string;
  progress: number;
  host:     EngineHost;
  /** Animate even when the host asks for reduced motion, because the viewer pressed play. */
  ignoreReducedMotion?: boolean;
  /** Called once if the effect throws; the engine has already stopped. */
  onError(error: unknown): void;
}

const CLEAR_MARGIN = 40;
const SMALL_SCREEN = 640;

/** How far `(x, y)` is from the nearest rectangle, as a 0 to 1 opacity multiplier. */
export function clearanceFrom(rects: readonly Rect[], x: number, y: number): number {
  let nearest = CLEAR_MARGIN;
  for (const r of rects) {
    const dx = Math.max(r.left - x, 0, x - (r.left + r.width));
    const dy = Math.max(r.top - y, 0, y - (r.top + r.height));
    const distance = Math.hypot(dx, dy);
    if (distance < nearest) nearest = distance;
  }
  return nearest / CLEAR_MARGIN;
}

/**
 * Runs one effect on one canvas with one animation loop. The loop pauses while
 * the tab is hidden. With reduced motion there is no loop and no finale, only a
 * still frame redrawn when something changes.
 */
export function createEffectEngine(options: EngineOptions): EffectEngine {
  const { canvas, factory, host, onError } = options;
  const context = canvas.getContext('2d');
  const still = host.reducedMotion && !options.ignoreReducedMotion;

  let effect: Effect | null = null;
  let handle: number | null = null;
  let dead = false;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let lastMs: number | null = null;
  let time = 0;
  let target = options.progress;
  let progress = options.progress;
  let finale: number | null = null;
  let origin: Point = { x: 0, y: 0 };
  let accent = options.accent;
  let rects: readonly Rect[] = [];

  function fail(error: unknown): void {
    stop();
    dead = true;
    context?.clearRect(0, 0, canvas.width, canvas.height);
    onError(error);
  }

  function paint(dt: number): void {
    if (dead || !effect || !context || width === 0 || height === 0) return;
    // After submit the burst may cross the content, then settles away from it.
    const settle = finale === null ? 1 : Math.min(1, Math.max(0, (finale - 0.5) / 0.9));
    const frame: EffectFrame = {
      ctx: context, width, height, time, dt, progress, finale, origin, accent,
      density: width < SMALL_SCREEN ? 0.5 : 1,
      clearance: (x, y) => 1 - settle * (1 - clearanceFrom(rects, x, y)),
    };
    try {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.save();
      effect.draw(frame);
      context.restore();
    } catch (error) {
      fail(error);
    }
  }

  function tick(ms: number): void {
    handle = null;
    const dt = lastMs === null ? 0 : Math.min(0.05, Math.max(0, (ms - lastMs) / 1000));
    lastMs = ms;
    time += dt;
    if (finale !== null) finale += dt;
    progress += (target - progress) * Math.min(1, dt * 3);
    paint(dt);
    start();
  }

  function start(): void {
    if (dead || still || host.isHidden() || handle !== null) return;
    handle = host.requestFrame(tick);
  }

  function stop(): void {
    if (handle !== null) host.cancelFrame(handle);
    handle = null;
    lastMs = null;
  }

  const unsubscribe = host.onVisibilityChange(() => {
    if (host.isHidden()) stop();
    else start();
  });

  try {
    effect = factory();
  } catch (error) {
    fail(error);
  }
  start();

  return {
    resize(nextWidth, nextHeight, pixelRatio) {
      width = nextWidth;
      height = nextHeight;
      ratio = Math.min(2, pixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      paint(0);
    },
    setProgress(next) {
      target = Math.min(1, Math.max(0, next));
      if (still) {
        progress = target;
        paint(0);
      }
    },
    setAccent(next) {
      accent = next;
      if (still) paint(0);
    },
    setKeepClear(next) {
      rects = next;
      if (still) paint(0);
    },
    playFinale(from) {
      if (still) return;
      origin = from;
      finale = 0;
    },
    resetFinale() {
      finale = null;
    },
    destroy() {
      stop();
      dead = true;
      unsubscribe();
    },
  };
}
