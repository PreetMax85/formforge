import { between, ease, fill, glow } from './draw';
import type { Effect, EffectFrame } from './types';

interface Petal { x: number; y: number; size: number; fall: number; drift: number; phase: number; spin: number; tint: number }

const TINTS = ['#f6c6d3', '#ec9fb5', '#d9839d', '#fbe1e8'];

function petal(x: number, y: number): Petal {
  // Squared, so most petals are far away and a few drift close by.
  const depth = 7 + 11 * Math.random() ** 2;
  return { x, y, size: depth, fall: depth * between(3.2, 4.6), drift: between(8, 26), phase: between(0, 6.28), spin: between(0.4, 1.4), tint: Math.floor(between(0, TINTS.length)) };
}

function drawPetal({ ctx, clearance }: EffectFrame, p: Petal, angle: number, opacity: number): void {
  const visible = opacity * clearance(p.x, p.y);
  if (visible < 0.02) return;
  const s = p.size;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);
  // Squashing one axis over time reads as a petal turning over in the air.
  ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(angle * 1.3)));
  ctx.globalAlpha = visible;
  ctx.fillStyle = TINTS[p.tint]!;
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.bezierCurveTo(-s * 0.3, -s * 0.9, s * 0.8, -s * 0.8, s, -s * 0.22);
  ctx.lineTo(s * 0.72, 0);
  ctx.lineTo(s, s * 0.22);
  ctx.bezierCurveTo(s * 0.8, s * 0.8, -s * 0.3, s * 0.9, -s, 0);
  ctx.fill();
  ctx.restore();
}

/** Petals thicken with progress; submitting sends a gust across the page. */
export function blossom(): Effect {
  const petals: Petal[] = [];
  let gust: Petal[] | null = null;

  return {
    draw(frame) {
      const { ctx, width, height, time, dt, progress, finale, density } = frame;
      glow(ctx, width * 0.88, height * 0.1, Math.max(width, height) * 0.45, frame.accent, 0.1 + 0.14 * progress);

      fill(petals, Math.round((22 + 72 * progress) * density), () => petal(between(0, width), between(-20, height)));
      // The gust pushes hard at first and dies down.
      const wind = finale === null ? 0 : 520 * Math.exp(-finale * 1.4);
      for (const p of petals) {
        p.y += (p.fall + wind * 0.08) * dt;
        p.x += (p.drift * Math.sin(time * 0.8 + p.phase) + wind * (p.size / 9)) * dt;
        if (p.y > height + 20) { p.y = -20; p.x = between(0, width); }
        if (p.x > width + 20) p.x -= width + 40;
        if (p.x < -20) p.x += width + 40;
        drawPetal(frame, p, p.phase + time * p.spin, 0.6 + 0.35 * progress);
      }

      if (finale === null) { gust = null; return; }
      gust ??= Array.from({ length: Math.round(150 * density) }, () => ({ ...petal(between(-width * 0.9, -20), between(-height * 0.2, height)), drift: between(520, 1150) }));
      const fade = 1 - ease(finale, 2.2, 3.2);
      if (fade <= 0) return;
      for (const p of gust) {
        p.x += p.drift * dt;
        p.y += (p.fall + 60 * Math.sin(time * 3 + p.phase)) * dt;
        drawPetal(frame, p, p.phase + time * p.spin * 5, 0.9 * fade);
      }
    },
  };
}
