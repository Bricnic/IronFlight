import * as T from "three";
import { buildGift, GIFT_SPIN } from "./gift-wrap";
import { makeGlowTexture } from "./course-view";
import type { RaceGifts } from "./race-gifts";

export class GiftView extends T.Group {
  private boxes: T.Group[] = [];
  private trackId?: string;
  private hasBonus = false;
  // Only the repaired vehicle part gets a brief soft glow on delivery.
  private delivery = new T.Sprite(
    new T.SpriteMaterial({
      map: makeGlowTexture(),
      color: 0xffdf71,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  constructor() {
    super();
    this.delivery.visible = false;
    this.delivery.raycast = () => {};
    this.add(this.delivery);
  }
  update(gifts: RaceGifts | undefined, time: number) {
    this.delivery.visible = false;
    if (
      this.trackId !== gifts?.trackId ||
      this.hasBonus !== !!gifts?.bonus ||
      this.boxes.length !== (gifts?.all.length ?? 0)
    ) {
      for (const box of this.boxes) this.remove(box);
      this.trackId = gifts?.trackId;
      this.hasBonus = !!gifts?.bonus;
      this.boxes =
        gifts?.all.map((box, i) =>
          buildGift(gifts.trackId, i, box === gifts.bonus),
        ) ?? [];
      for (const box of this.boxes) this.add(box);
    }
    this.boxes.forEach((g, i) => {
      const box = gifts?.all[i];
      g.visible = !!box && !box.taken;
      if (!g.visible || !box) return;
      g.position.copy(box);
      g.rotation.y = time * GIFT_SPIN;
    });
  }
  descend(position: T.Vector3, age: number) {
    if (age < 0 || age > 1.85) return;
    const h = 1 - Math.min(1, age / 1.16);
    position.y += h * h * 15;
    this.delivery.position.copy(position);
    this.delivery.material.opacity = Math.min(1, (1.85 - age) / 0.69);
    this.delivery.scale.setScalar(5);
    this.delivery.visible = true;
  }
}
