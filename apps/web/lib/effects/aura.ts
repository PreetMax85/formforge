import { alpha, between, ease, fill, glow } from './draw';
import type { Effect } from './types';

interface Mote { x: number; y: number; rise: number; size: number; phase: number }

/** Resting places of the orbs, as fractions of the stage. Kept to the edges. */
const ORBS = [
  { x: 0.08, y: 0.22, r: 0.34, color: '#7c5cff' },
  { x: 0.94, y: 0.3, r: 0.3, color: '#a855f7' },
  { x: 0.14, y: 0.88, r: 0.28, color: '#4f46e5' },
  { x: 0.86, y: 0.86, r: 0.36, color: '#8b5cf6' },
  { x: 0.5, y: -0.04, r: 0.26, color: '#6d5ae6' },
];

/** Violet orbs strengthen with progress; submitting releases a ring from the button. */
export function aura(): Effect {
  const motes: Mote[] = [];

  return {
    draw({ ctx, width, height, time, dt, progress, finale, origin, accent, density, clearance }) {
      const size = Math.max(width, height);
      const surge = finale === null ? 0 : ease(finale, 0, 0.6) * (1 - 0.6 * ease(finale, 1.2, 2.4));
      ctx.globalCompositeOperation = 'lighter';
      for (const [i, orb] of ORBS.entries()) {
        const x = orb.x * width + Math.sin(time * 0.21 + i * 2) * size * 0.03;
        const y = orb.y * height + Math.cos(time * 0.17 + i) * size * 0.03;
        const radius = orb.r * size * (0.62 + 0.38 * progress + 0.12 * surge);
        glow(ctx, x, y, radius, orb.color, 0.14 + 0.2 * progress + 0.1 * surge);
        // A brighter heart, so the orb reads as a thing and not only a wash.
        glow(ctx, x, y, radius * 0.22, accent, (0.05 + 0.32 * progress) * clearance(x, y));
      }

      fill(motes, Math.round((14 + 56 * progress) * density), () => ({ x: between(0, width), y: between(0, height), rise: between(8, 30), size: between(0.8, 2.4), phase: between(0, 6.28) }));
      for (const m of motes) {
        m.y -= m.rise * (1 + 2 * surge) * dt;
        if (m.y < -6) { m.y = height + 6; m.x = between(0, width); }
        const x = m.x + Math.sin(time * 0.7 + m.phase) * 16;
        ctx.fillStyle = alpha(accent, (0.45 + 0.35 * Math.sin(time * 1.3 + m.phase)) * clearance(x, m.y));
        ctx.beginPath();
        ctx.arc(x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (finale === null) return;
      const reach = Math.max(width, height) * 0.8;
      for (const delay of [0, 0.22]) {
        const t = (finale - delay) / 1.7;
        if (t <= 0 || t >= 1) continue;
        const radius = reach * (1 - (1 - t) ** 1.6);
        for (const [line, strength] of [[34, 0.1], [12, 0.22], [2.5, 0.9]] as const) {
          ctx.strokeStyle = alpha(accent, strength * (1 - t));
          ctx.lineWidth = line;
          ctx.beginPath();
          ctx.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    },
  };
}
