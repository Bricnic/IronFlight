import * as T from "three";
import type { RaceGifts } from "./race-gifts";

// All five boxes share their meshes and materials across resets.
export class GiftView extends T.Group {
  private boxes: T.Group[] = [];
  private halo = new T.Mesh(
    new T.TorusGeometry(1.45, 0.105, 10, 56),
    new T.MeshBasicMaterial({
      color: 0xffe47c,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  constructor() {
    super();
    const gift = new T.Group(),
      red = new T.MeshStandardMaterial({ color: 0xc81650, roughness: 0.37 }),
      ribbon = new T.MeshStandardMaterial({
        color: 0xffd049,
        emissive: 0x5b3200,
        metalness: 0.25,
      });
    const box = (
      mat: T.Material,
      y: number,
      w: number,
      h: number,
      d: number,
    ) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.y = y;
      gift.add(m);
    };
    box(red, -0.1, 2.6, 2.1, 2.6);
    box(red, 1.03, 2.76, 0.46, 2.76);
    box(ribbon, 0.06, 0.4, 2.48, 2.81);
    box(ribbon, 0.06, 2.81, 2.5, 0.4);
    const loop = new T.TorusGeometry(0.44, 0.108, 9, 27);
    for (const s of [-1, 1]) {
      const bow = new T.Mesh(loop, ribbon);
      bow.position.set(0.45 * s, 1.57, 0);
      bow.scale.set(1.2, 0.6, 1);
      bow.rotation.z = s * 0.52;
      gift.add(bow);
    }
    for (let i = 0; i < 5; i++) {
      const g = gift.clone();
      this.boxes.push(g);
      this.add(g);
    }
    this.halo.rotation.x = Math.PI / 2;
    this.add(this.halo);
  }
  update(gifts: RaceGifts | undefined, time: number) {
    this.halo.visible = false;
    this.boxes.forEach((g, i) => {
      const box = gifts?.boxes[i];
      g.visible = !!box && !box.taken;
      if (!g.visible || !box) return;
      g.position.copy(box);
      g.rotation.y = time * 1.48;
    });
  }
  descend(position: T.Vector3, age: number) {
    if (age < 0 || age > 1.85) return;
    const h = 1 - Math.min(1, age / 1.16);
    position.y += h * h * 15;
    this.halo.position.copy(position);
    this.halo.position.y += 1.2;
    this.halo.material.opacity = Math.min(1, (1.85 - age) / 0.69);
    this.halo.scale.setScalar(1 + 0.18 * (1 - this.halo.material.opacity));
    this.halo.visible = true;
  }
}
