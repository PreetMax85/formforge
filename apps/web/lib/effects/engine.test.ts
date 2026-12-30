import { describe, it, expect, vi } from 'vitest';
import { THEME_KEYS, THEME_REGISTRY } from '@repo/shared';
import { clearanceFrom, createEffectEngine, type EngineHost } from './engine';
import { EFFECTS } from './index';
import type { EffectFrame } from './types';

function fakeCanvas(): HTMLCanvasElement {
  // Any method the engine or an effect calls on the context is accepted.
  const gradient = { addColorStop: vi.fn() };
  const context = new Proxy({} as Record<string, unknown>, {
    get: (target, name: string) =>
      (target[name] ??= name.startsWith('create') ? () => gradient : vi.fn()),
    set: (target, name: string, value) => { target[name] = value; return true; },
  });
  return { width: 0, height: 0, getContext: () => context } as unknown as HTMLCanvasElement;
}

function fakeHost(reducedMotion = false) {
  let queued: ((ms: number) => void) | null = null;
  let visibility = () => {};
  let hidden = false;
  let clock = 0;
  const host: EngineHost = {
    requestFrame: (callback) => { queued = callback; return 1; },
    cancelFrame: () => { queued = null; },
    isHidden: () => hidden,
    onVisibilityChange: (callback) => { visibility = callback; return () => {}; },
    reducedMotion,
  };
  return {
    host,
    running: () => queued !== null,
    step(seconds: number) {
      for (let i = 0; i < Math.round(seconds / 0.02); i++) {
        const callback = queued;
        queued = null;
        clock += 20;
        callback?.(clock);
      }
    },
    hide(value: boolean) { hidden = value; visibility(); },
  };
}

function start(reducedMotion = false, draw: (frame: EffectFrame) => void = () => {}, ignoreReducedMotion?: boolean) {
  const fake = fakeHost(reducedMotion);
  const frames: EffectFrame[] = [];
  const onError = vi.fn();
  const engine = createEffectEngine({
    canvas: fakeCanvas(), accent: '#ffffff', progress: 0, host: fake.host, onError, ignoreReducedMotion,
    factory: () => ({ draw: (frame) => { frames.push(frame); draw(frame); } }),
  });
  engine.resize(800, 600, 3);
  return { engine, fake, frames, onError };
}

describe('effect engine', () => {
  it('pauses while the tab is hidden and resumes without jumping ahead', () => {
    const { fake, frames } = start();
    fake.step(0.1);
    fake.hide(true);
    expect(fake.running()).toBe(false);
    fake.hide(false);
    fake.step(0.02);
    expect(frames.at(-1)!.dt).toBe(0);
  });

  it('with reduced motion draws still frames only and plays no finale', () => {
    const { engine, fake, frames } = start(true);
    engine.setProgress(1);
    engine.playFinale({ x: 1, y: 1 });
    expect(fake.running()).toBe(false);
    expect(frames.map((f) => [f.progress, f.dt, f.finale])).toEqual([[0, 0, null], [1, 0, null]]);
  });

  it('with reduced motion animates and plays the finale once told to ignore it', () => {
    const { engine, fake, frames } = start(true, undefined, true);
    fake.step(0.1);
    expect(fake.running()).toBe(true);
    expect(frames.at(-1)!.time).toBeGreaterThan(0);
    engine.playFinale({ x: 1, y: 1 });
    fake.step(0.1);
    expect(frames.at(-1)!.finale).toBeGreaterThan(0);
  });

  it('stops after an effect throws instead of breaking the form', () => {
    const { fake, onError } = start(false, (frame) => {
      if (frame.time > 0) throw new Error('boom');
    });
    fake.step(0.1);
    expect(onError).toHaveBeenCalledOnce();
    expect(fake.running()).toBe(false);
  });

  it('keeps particles out of the content, except in the first moments of the finale', () => {
    const { engine, fake, frames } = start();
    engine.setKeepClear([{ left: 200, top: 0, width: 400, height: 600 }]);
    fake.step(0.04);
    expect(frames.at(-1)!.clearance(400, 300)).toBe(0);
    engine.playFinale({ x: 400, y: 500 });
    fake.step(0.1);
    expect(frames.at(-1)!.clearance(400, 300)).toBe(1);
    fake.step(2);
    expect(frames.at(-1)!.clearance(400, 300)).toBe(0);
  });

  it('ramps clearance up over the margin around a rectangle', () => {
    const rect = [{ left: 100, top: 100, width: 100, height: 100 }];
    expect(clearanceFrom(rect, 150, 150)).toBe(0);
    expect(clearanceFrom(rect, 220, 150)).toBe(0.5);
    expect(clearanceFrom(rect, 400, 150)).toBe(1);
  });
});

describe('effects', () => {
  it('exist for exactly the themes that declare one', () => {
    expect(Object.keys(EFFECTS).sort()).toEqual(THEME_KEYS.filter((k) => THEME_REGISTRY[k].hasEffect).sort());
  });

  it.each(Object.entries(EFFECTS))('%s survives ambient, finale and reset on a phone and a laptop', (_key, factory) => {
    for (const [width, height] of [[390, 844], [1440, 900]] as const) {
      const fake = fakeHost();
      const onError = vi.fn();
      const engine = createEffectEngine({ canvas: fakeCanvas(), accent: '#ffffff', progress: 0, host: fake.host, onError, factory: factory! });
      engine.resize(width, height, 2);
      engine.setProgress(1);
      fake.step(0.5);
      engine.playFinale({ x: width / 2, y: height / 2 });
      fake.step(4);
      engine.resetFinale();
      fake.step(0.5);
      expect(onError).not.toHaveBeenCalled();
    }
  });
});
