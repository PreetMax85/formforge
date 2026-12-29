/* Small helpers shared by the effects. Randomness here is purely visual. */

export const between = (min: number, max: number): number => min + Math.random() * (max - min);

export const lerp = (from: number, to: number, t: number): number => from + (to - from) * t;

/** 0 before `start`, 1 after `end`, eased in between. */
export function ease(value: number, start: number, end: number): number {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

/** `#rrggbb` with an opacity, as a canvas colour. */
export function alpha(hex: string, opacity: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.min(1, Math.max(0, opacity))})`;
}

/** A soft round light. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, opacity: number): void {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, alpha(color, opacity));
  gradient.addColorStop(0.55, alpha(color, opacity * 0.4));
  gradient.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Grows or trims `items` to `count`. New items are made with `create`. */
export function fill<T>(items: T[], count: number, create: () => T): T[] {
  while (items.length < count) items.push(create());
  items.length = count;
  return items;
}
