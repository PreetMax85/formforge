import { alpha, between, ease, fill, glow, lerp } from './draw';
import type { Effect } from './types';

interface Mote { x: number; y: number; rise: number; size: number; phase: number }
interface Confetto { x: number; y: number; vx: number; vy: number; w: number; h: number; angle: number; spin: number; color: string }

const GOLDS = ['#f4b82e', '#ffd978', '#c98f12', '#fff0c2'];
/** Lamp position across the top, the point on the floor it rests on, and its sway in radians a second (7 to 11 seconds a cycle, each its own). */
const LAMPS = [
  { from: 0.04, to: 0.2, speed: 0.85 },
  { from: 0.24, to: 0.02, speed: 0.65 },
  { from: 0.76, to: 0.98, speed: 0.75 },
  { from: 0.96, to: 0.8, speed: 0.58 },
];

/** Spotlights brighten with progress; on submit they converge on Submit with gold confetti. */
export function stage(): Effect {
  const motes: Mote[] = [];
  let confetti: Confetto[] | null = null;

  return {
    draw({ ctx, width, height, time, dt, progress, finale, origin, accent, density, clearance }) {
      const converge = finale === null ? 0 : ease(finale, 0, 0.9);
      // One steady swell, never a strobe.
      const strength = 0.08 + 0.17 * progress + 0.1 * converge;

      glow(ctx, width / 2, height * 1.08, width * 0.65, accent, 0.05 + 0.14 * progress);

      ctx.globalCompositeOperation = 'lighter';
      for (const [i, lamp] of LAMPS.entries()) {
        const x = lamp.from * width;
        const sway = Math.sin(time * lamp.speed + i * 1.7) * width * 0.05;
        const targetX = lerp(lamp.to * width + sway, origin.x, converge);
        const targetY = lerp(height * 1.05, origin.y, converge);
        const length = Math.hypot(targetX - x, targetY + 20);
        const spread = lerp(Math.max(50, width * 0.075), 46, converge);
        ctx.save();
        ctx.translate(x, -20);
        ctx.rotate(Math.atan2(targetY + 20, targetX - x) - Math.PI / 2);
        // Two nested cones give the beam a soft edge.
        for (const [scale, share] of [[1, 0.55], [0.55, 0.6]] as const) {
          const beam = ctx.createLinearGradient(0, 0, 0, length);
          beam.addColorStop(0, alpha(accent, strength * share * 1.7));
          beam.addColorStop(1, alpha(accent, strength * share * 0.15));
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(-6 * scale, 0);
          ctx.lineTo(6 * scale, 0);
          ctx.lineTo(spread * scale, length);
          ctx.lineTo(-spread * scale, length);
          ctx.fill();
        }
        ctx.restore();
        glow(ctx, x, 0, 46, '#fff3cf', 0.25 + 0.5 * progress);
      }
      ctx.globalCompositeOperation = 'source-over';

      fill(motes, Math.round((16 + 50 * progress) * density), () => ({ x: between(0, width), y: between(0, height), rise: between(5, 18), size: between(0.7, 2), phase: between(0, 6.28) }));
      for (const m of motes) {
        m.y -= m.rise * dt;
        if (m.y < -4) { m.y = height + 4; m.x = between(0, width); }
        const x = m.x + Math.sin(time * 0.6 + m.phase) * 12;
        ctx.fillStyle = alpha('#ffe7ad', (0.35 + 0.25 * Math.sin(time + m.phase)) * clearance(x, m.y));
        ctx.beginPath();
        ctx.arc(x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (finale === null) { confetti = null; return; }
      if (finale < 0.25) return;
      confetti ??= Array.from({ length: Math.round(260 * density) }, () => {
        const angle = between(-Math.PI * 0.92, -Math.PI * 0.08);
        const speed = between(350, 1100);
        return { x: origin.x, y: origin.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, w: between(8, 14), h: between(4, 8), angle: between(0, 6.28), spin: between(-9, 9), color: GOLDS[Math.floor(between(0, GOLDS.length))]! };
      });
      const fade = 1 - ease(finale, 2.6, 3.8);
      if (fade <= 0) return;
      for (const c of confetti) {
        const drag = Math.exp(-1.6 * dt);
        c.vx *= drag;
        c.vy = c.vy * drag + 460 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.angle += c.spin * dt;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle);
        ctx.globalAlpha = fade * clearance(c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.cos(c.angle * 1.7)) + 0.5);
        ctx.restore();
      }
    },
  };
}
