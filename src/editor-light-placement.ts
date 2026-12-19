import * as T from "three";
import type { EditorStore } from "./editor-state";
import { prefabLightSettings } from "./prefab-lights";
import { worldLightPosition, localLightOffset } from "./light-position";

function crosshair() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(64, 64);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, 33, 0, 2 * Math.PI);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.moveTo(14, 0);
    ctx.lineTo(56, 0);
  }
  ctx.lineWidth = 14;
  ctx.strokeStyle = "#15212e";
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#ffdc57";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, 2 * Math.PI);
  ctx.fillStyle = "white";
  ctx.fill();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const marker = new T.Sprite(
    new T.SpriteMaterial({
      map,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  marker.name = "light-crosshair";
  marker.renderOrder = 10000;
  marker.raycast = () => {};
  marker.visible = false;
  return marker;
}

/** Raycast just the selected surface. While dragging, keep the last valid
 * face hit. One pointer-up means one history entry, including a click. */
export class LightPlacement {
  readonly marker = crosshair();
  private drag?: { id: number; key: string };
  private ray = new T.Raycaster();
  constructor(
    private store: EditorStore,
    private camera: T.PerspectiveCamera,
    private canvas: HTMLCanvasElement,
    private lookup: (key: string) => T.Object3D | undefined,
  ) {}
  private active() {
    if(this.store.tool!=="light")return;
    const current = this.store.selectedItem();
    if (!current || (current.kind !== "solid" && current.kind !== "prefab"))
      return;
    const key = current.kind + ":" + current.item.id;
    const model = this.lookup(key);
    if (
      !model ||
      model.userData.locked ||
      !this.store.selection ||
      this.store.isLocked(this.store.selection)
    )
      return;
    return { key, model, p: current.item };
  }
  sync() {
    const current = this.active();
    this.marker.visible = !!current;
    this.canvas.style.cursor = current ? "crosshair" : "";
    if (!current) {
      this.drag = undefined;
      return;
    }
    if (this.drag?.key === current.key) return;
    this.drag = undefined;
    const { p, model } = current;
    const origin = model.getObjectByName("prefab-light-origin");
    if (p.lightOffset)
      this.marker.position.copy(worldLightPosition(p, p.lightOffset));
    else if (origin) origin.getWorldPosition(this.marker.position);
    else
      this.marker.position.copy(
        worldLightPosition(p, {
          x: 0,
          y:
            "w" in p
              ? p.h / 2 + 0.15
              : p.kind === "ore-cluster"
                ? 2.6
                : prefabLightSettings(p).height,
          z: p.kind === "mine-torch" ? 0.83 : 0,
        }),
      );
  }
  prepare() {
    if (!this.marker.visible) return;
    const distance = this.camera.position.distanceTo(this.marker.position);
    const unit =
      (2 * distance * Math.tan((this.camera.fov * Math.PI) / 360)) /
      Math.max(1, this.canvas.clientHeight);
    this.marker.scale.setScalar(38 * unit);
  }
  private hit(e: PointerEvent) {
    const active = this.active();
    if (!active) return;
    const rect = this.canvas.getBoundingClientRect();
    const uv = new T.Vector2(
      (2 * (e.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
    );
    active.model.updateWorldMatrix(true, true);
    this.camera.updateMatrixWorld();
    this.ray.setFromCamera(uv, this.camera);
    const hit = this.ray
      .intersectObject(active.model, true)
      .find(({ object }) => {
        if (
          !(object instanceof T.Mesh) ||
          object.name === "hurtbox" ||
          object.userData.ignoreBounds
        )
          return false;
        for (let node: T.Object3D | null = object; node; node = node.parent)
          if (!node.visible) return false;
        return true;
      });
    if (!hit) return;
    this.marker.position.copy(hit.point);
    return active;
  }
  begin(e: PointerEvent) {
    if (this.drag) return;
    const current = this.hit(e);
    if (!current) return;
    this.drag = { id: e.pointerId, key: current.key };
    this.canvas.setPointerCapture(e.pointerId);
  }
  move(e: PointerEvent) {
    if (this.drag?.id !== e.pointerId) return false;
    this.hit(e);
    return true;
  }
  end(e: PointerEvent) {
    if (this.drag?.id !== e.pointerId) return false;
    const current = this.active();
    const commit = current?.key === this.drag.key && e.type === "pointerup";
    this.drag = undefined;
    if (current && commit) {
      this.hit(e);
      this.store.updateSelected({
        lightOffset: localLightOffset(current.p, this.marker.position),
      });
    }
    this.sync();
    return true;
  }
  cancel() {
    this.drag = undefined;
    this.sync();
  }
  dispose() {
    this.marker.material.map?.dispose();
    this.marker.material.dispose();
    this.marker.removeFromParent();
  }
}
