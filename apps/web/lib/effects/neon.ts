import { alpha, ease, glow } from './draw';
import type { Effect, EffectFrame } from './types';

type Shape = 'ring' | 'bolt' | 'triangle' | 'bars' | 'star' | 'wave';

interface Sign { x: number; y: number; size: number; tilt: number; shape: Shape; color: string | null; on: number; framed?: boolean }

/** Where each sign hangs (fractions of the stage) and how far into the form it switches on. */
const WIDE: Sign[] = [
  { x: 0.1, y: 0.2, size: 82, tilt: -0.15, shape: 'ring', color: null, on: 0 },
  { x: 0.9, y: 0.24, size: 90, tilt: 0.12, shape: 'bolt', color: '#ff5fae', on: 0.15, framed: true },
  { x: 0.15, y: 0.72, size: 88, tilt: 0.08, shape: 'triangle', color: '#c4f752', on: 0.35 },
  { x: 0.85, y: 0.74, size: 78, tilt: -0.1, shape: 'bars', color: null, on: 0.55, framed: true },
  { x: 0.22, y: 0.45, size: 46, tilt: 0.3, shape: 'star', color: '#ff5fae', on: 0.75 },
  { x: 0.79, y: 0.5, size: 60, tilt: 0, shape: 'wave', color: '#c4f752', on: 0.9 },
];
const NARROW: Sign[] = [
  { x: 0.12, y: 0.05, size: 34, tilt: -0.15, shape: 'ring', color: null, on: 0 },
  { x: 0.88, y: 0.06, size: 32, tilt: 0.12, shape: 'bolt', color: '#ff5fae', on: 0.2 },
  { x: 0.14, y: 0.93, size: 34, tilt: 0.08, shape: 'triangle', color: '#c4f752', on: 0.5 },
  { x: 0.85, y: 0.94, size: 32, tilt: -0.1, shape: 'bars', color: null, on: 0.8 },
];

function trace(ctx: CanvasRenderingContext2D, shape: Shape, s: number): void {
  ctx.beginPath();
  const path = (points: [number, number][]) => points.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
  switch (shape) {
    case 'ring': ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.moveTo(s * 0.55, 0); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); break;
    case 'bolt': path([[0.25, -1.1], [-0.5, 0.15], [0.05, 0.15], [-0.25, 1.1], [0.55, -0.2], [0, -0.2], [0.25, -1.1]]); break;
    case 'triangle': path([[0, -1], [0.95, 0.7], [-0.95, 0.7], [0, -1]]); break;
    case 'bars': for (const y of [-0.55, 0, 0.55]) { ctx.moveTo(-s, y * s); ctx.lineTo(s * (y === 0 ? 0.55 : 1), y * s); } break;
    case 'star': for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3]) { ctx.moveTo(-Math.cos(a) * s, -Math.sin(a) * s); ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s); } break;
    case 'wave': ctx.moveTo(-s, 0); ctx.bezierCurveTo(-s * 0.6, -s, -s * 0.3, -s, 0, 0); ctx.bezierCurveTo(s * 0.3, s, s * 0.6, s, s, 0); break;
  }
}

function hang(frame: EffectFrame, sign: Sign, lit: number, shift: number): void {
  const { ctx, width, height, time } = frame;
  const x = sign.x * width + shift;
  const y = sign.y * height + Math.sin(time * 0.5 + sign.on * 9) * 4;
  const visible = frame.clearance(x, y);
  if (visible < 0.05) return;
  const color = sign.color ?? frame.accent;
  // Light spilling onto the wall behind the sign.
  if (lit > 0.01) glow(ctx, x, y, sign.size * 2.8, color, 0.16 * lit * visible);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sign.tilt);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (sign.framed) {
    const half = sign.size * 1.5;
    ctx.strokeStyle = alpha('#eef0ff', (0.1 + 0.22 * lit) * visible);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-half, -half, half * 2, half * 2, 14);
    ctx.stroke();
  }
  trace(ctx, sign.shape, sign.size);
  // Unlit glass stays faintly visible.
  ctx.strokeStyle = alpha(color, 0.16 * visible);
  ctx.lineWidth = Math.max(3, sign.size / 14);
  ctx.stroke();
  if (lit > 0.01) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 24 * lit;
    ctx.strokeStyle = alpha(color, 0.9 * lit * visible);
    ctx.stroke();
    ctx.shadowBlur = 6;
    ctx.strokeStyle = alpha('#ffffff', 0.7 * lit * visible);
    ctx.lineWidth = Math.max(1, sign.size / 45);
    ctx.stroke();
  }
  ctx.restore();
}

/** Signs come on smoothly with progress; submitting gives one brief glitch, then all lock in. */
export function neon(): Effect {
  return {
    draw(frame) {
      const { width, height, progress, finale } = frame;
      const signs = width < 640 ? NARROW : WIDE;
      // The glitch is a sideways jolt, not a change in brightness.
      const glitching = finale !== null && finale > 0.15 && finale < 0.45;
      const locked = finale === null ? 0 : ease(finale, 0.45, 0.9);
      for (const [i, sign] of signs.entries()) {
        const lit = Math.max(ease(progress, sign.on - 0.2, sign.on + 0.05), locked);
        const shift = glitching ? (i % 2 ? 1 : -1) * (10 + i * 3) * (finale! < 0.3 ? 1 : -0.6) : 0;
        hang(frame, sign, lit, shift);
      }
      if (glitching) {
        const { ctx } = frame;
        for (const [y, w, color] of [[0.22, 0.5, '#ff5fae'], [0.51, 0.8, frame.accent], [0.77, 0.35, '#c4f752']] as const) {
          const x = (1 - w) * width * (finale! < 0.3 ? 0.2 : 0.8);
          ctx.fillStyle = alpha(color, 0.35 * frame.clearance(x + (w * width) / 2, y * height));
          ctx.fillRect(x, y * height, w * width, 3);
        }
      }
    },
  };
}
