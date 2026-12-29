import { alpha, between, ease, fill } from './draw';
import type { Effect } from './types';

interface Column { head: number; speed: number; length: number; seed: number; rank: number }

const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789<>[]{}=+*';
const CELL = 16;

/** Code rain that thickens and speeds up with progress, then drains away on submit. */
export function terminal(): Effect {
  const columns: Column[] = [];
  let drift = 0;

  return {
    draw({ ctx, width, height, time, dt, progress, finale, accent, density, clearance }) {
      const rows = Math.ceil(height / CELL);
      const count = Math.ceil(width / (CELL * 1.25));
      fill(columns, count, () => ({ head: between(-rows, rows), speed: between(5, 11), length: Math.round(between(10, 24)), seed: Math.floor(between(0, 997)), rank: Math.random() }));
      // Glyphs change a few times a second rather than every frame.
      drift = Math.floor(time * 6);
      const surge = finale === null ? 0 : ease(finale, 0, 0.5);
      const drain = finale === null ? 1 : 1 - 0.75 * ease(finale, 1.1, 2.2);
      const share = (0.35 + 0.65 * progress) * (density < 1 ? 0.75 : 1);

      ctx.font = `${CELL - 2}px ui-monospace, 'JetBrains Mono', monospace`;
      ctx.textAlign = 'center';
      for (const [i, column] of columns.entries()) {
        column.head += column.speed * (0.45 + 1.4 * progress + 2.5 * surge * drain) * dt;
        if (column.head - column.length > rows) column.head = between(-rows * 0.5, 0);
        if (column.rank > share) continue;
        const x = (i + 0.5) * CELL * 1.25;
        const head = Math.floor(column.head);
        for (let k = 0; k < column.length; k++) {
          const row = head - k;
          if (row < 0 || row > rows) continue;
          const y = row * CELL;
          const opacity = (k === 0 ? 1 : 0.85 * (1 - k / column.length)) * (0.65 + 0.35 * progress) * drain * clearance(x, y);
          if (opacity < 0.02) continue;
          ctx.fillStyle = k === 0 ? alpha('#eafff0', opacity) : alpha(accent, opacity);
          ctx.fillText(GLYPHS[(column.seed + row * 31 + (k < 3 ? drift : 0)) % GLYPHS.length]!, x, y);
        }
      }
    },
  };
}
