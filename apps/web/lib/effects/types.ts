export interface Point { x: number; y: number }

export interface Rect { left: number; top: number; width: number; height: number }

/** Everything an effect needs to paint one frame. Sizes are CSS pixels. */
export interface EffectFrame {
  ctx:      CanvasRenderingContext2D;
  width:    number;
  height:   number;
  /** Seconds since the engine started. */
  time:     number;
  /** Seconds since the previous frame, capped so a stall never teleports particles. */
  dt:       number;
  /** Respondent progress from 0 to 1, eased towards its latest value. */
  progress: number;
  /** Seconds since submit, or null before it. */
  finale:   number | null;
  /** Where the finale starts from: the Submit button. */
  origin:   Point;
  accent:   string;
  /** Multiply particle counts by this: 0.5 on small screens. */
  density:  number;
  /** 0 inside a keep-clear rectangle, ramping to 1 away from it. Multiply particle alpha by it. */
  clearance(x: number, y: number): number;
}

export interface Effect {
  draw(frame: EffectFrame): void;
}

export type EffectFactory = () => Effect;
