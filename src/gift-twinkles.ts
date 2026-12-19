import * as T from "three";
import { Sparkles } from "./portal-effects";
import type { Position, TrackRun } from "./track-run";

const particles = 36;
const capacity = 3;
const colors = [0xffce46, 0xfff7c2, 0x80faff, 0xff9dea, 0xffab2e].map(
  (hex) => new T.Color(hex),
);
const directions = Array.from({ length: particles }, (_, i) => {
  const a = i * 2.39996;
  const r = 1.2 + 2.9 * (((i * 13) % 37) / 37);
  return {
    x: Math.cos(a) * r,
    z: Math.sin(a) * r,
    rise: 1.8 + ((i * 7) % 11) * 0.3,
  };
});

/** Render pickup bursts independently of how many physics steps ran this frame. */
export class GiftTwinkles extends Sparkles {
  private run?: TrackRun;
  private seen = new Set<Position>();
  private bursts: { p: Position; start: number }[] = [];
  private warmed = false;
  constructor() {
    super(capacity * particles);
    this.visible = false;
    this.raycast = () => {};
  }
  private collect(p: Position, time: number) {
    if (this.seen.has(p)) return;
    this.seen.add(p);
    if (this.bursts.length === capacity) this.bursts.shift();
    this.bursts.push({ p, start: time });
  }
  update(run: TrackRun | undefined, car: Position, time: number) {
    if (run !== this.run) {
      this.run = run;
      this.bursts.length = 0;
      this.seen.clear();
    }
    this.visible = false;
    if (!run) return;
    for (const box of run.gifts.boxes) if (box.taken) this.collect(box, time);
    for (const p of run.track.collectibles)
      if (
        (p.kind === "gift" || run.track.mode !== "arena") &&
        run.collected.has(p.id)
      )
        this.collect(p, time);
    while (this.bursts.length && time - this.bursts[0].start >= 0.94)
      this.bursts.shift();
    if (!this.bursts.length) {
      // Upload the zeroed buffers once, before the first pickup.
      if (!this.warmed) {
        this.warmed = true;
        this.geometry.setDrawRange(0, 1);
        this.visible = true;
      }
      return;
    }
    const { position, tint, size } = this.geometry.attributes;
    let n = 0;
    for (const { p, start } of this.bursts) {
      const age = time - start;
      for (let i = 0; i < particles; i++) {
        const t = (age - 0.015 * (i % 7)) / (0.62 + 0.035 * (i % 7));
        if (t < 0 || t >= 1) continue;
        const d = directions[i];
        const spread = 0.16 + 0.84 * (1 - (1 - t) ** 3);
        // Let the sparkles trail the roof so they stay in view at speed.
        const carry = (1 - Math.exp(-age * 12)) * (0.82 + 0.04 * (i % 5));
        position.setXYZ(
          n,
          p.x + (car.x - p.x) * carry + d.x * spread,
          p.y + (car.y - p.y) * carry + 0.55 + d.rise * spread - 1.4 * t * t,
          p.z + (car.z - p.z) * carry + d.z * spread,
        );
        const color = colors[i % colors.length];
        tint.setXYZ(n, color.r, color.g, color.b);
        const twinkle = 0.7 + 0.3 * Math.cos(i * 5 + age * 24);
        size.setX(n, (i % 4 === 0 ? 2.25 : 1.2) * twinkle * (1 - t * t));
        n++;
      }
    }
    this.geometry.setDrawRange(0, n);
    this.visible = n > 0;
    position.needsUpdate = tint.needsUpdate = size.needsUpdate = true;
    this.warmed = true;
  }
}
