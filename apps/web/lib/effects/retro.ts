import { alpha, between, ease, fill, glow, lerp } from './draw';
import type { Effect } from './types';

interface Star { x: number; y: number; size: number; phase: number }

/** A horizon grid and a sun that rises with progress and clears the horizon on submit. */
export function retro(): Effect {
  const stars: Star[] = [];
  let travel = 0;

  return {
    draw({ ctx, width, height, time, dt, progress, finale, accent, density, clearance }) {
      const wide = width >= 900;
      const horizon = height * (wide ? 0.76 : 0.86);
      const radius = Math.min(width * (wide ? 0.11 : 0.24), height * 0.17);
      // Wide screens seat the sun beside the form, narrow ones beneath it.
      const sunX = wide ? width * 0.82 : width / 2;
      const clear = finale === null ? 0 : ease(finale, 0.1, 1.7);
      const sunY = lerp(horizon + radius * lerp(0.62, -0.25, progress), horizon - radius * 1.55, clear);

      fill(stars, Math.round(90 * density), () => ({ x: Math.random(), y: Math.random(), size: between(0.5, 1.6), phase: between(0, 6.28) }));
      for (const s of stars) {
        const x = s.x * width;
        const y = s.y * horizon * 0.85;
        ctx.fillStyle = alpha('#fcefff', (0.3 + 0.25 * Math.sin(time * 0.8 + s.phase)) * clearance(x, y));
        ctx.fillRect(x, y, s.size, s.size);
      }

      glow(ctx, sunX, sunY, radius * 2.8, accent, 0.16 + 0.14 * progress + 0.1 * clear);

      // The sun, cut into bands that close up as it clears the horizon.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, horizon);
      ctx.clip();
      const body = ctx.createLinearGradient(0, sunY - radius, 0, sunY + radius);
      body.addColorStop(0, '#ffe27a');
      body.addColorStop(0.55, '#ff9a5c');
      body.addColorStop(1, accent);
      ctx.fillStyle = body;
      ctx.beginPath();
      const bands = 7;
      let top = sunY - radius;
      for (let i = 0; i < bands; i++) {
        const cut = sunY - radius * 0.05 + (radius * 1.05 * i) / bands;
        const gap = (1.5 + i * 1.4) * (1 - clear);
        ctx.rect(sunX - radius, top, radius * 2, Math.max(0, cut - top));
        top = cut + gap;
      }
      ctx.rect(sunX - radius, top, radius * 2, Math.max(0, sunY + radius - top));
      ctx.clip();
      ctx.beginPath();
      ctx.arc(sunX, sunY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // The floor grid, rolling slowly towards the viewer.
      const depth = height - horizon;
      travel = (travel + dt * (0.12 + 0.35 * progress)) % 1;
      const line = alpha(accent, 0.22 + 0.33 * progress);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const y = horizon + depth * ((i + travel) / 9) ** 2;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      const step = Math.max(44, width / 18);
      for (let i = -18; i <= 18; i++) {
        ctx.moveTo(width / 2 + i * step * 0.28, horizon);
        ctx.lineTo(width / 2 + i * step * 1.9, height);
      }
      ctx.stroke();
      ctx.strokeStyle = alpha('#ffd0ea', 0.45 + 0.35 * progress);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      ctx.lineTo(width, horizon);
      ctx.stroke();
    },
  };
}
