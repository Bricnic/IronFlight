import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GIFT_CRUSHER, giftCrusherPose } from "./gift-crusher";

/** Build both boxes as a single jaw. The two jaws share geometry. */
function makeJaw() {
  const { box, height } = GIFT_CRUSHER;
  const shell: T.BufferGeometry[] = [],
    eyes: T.BufferGeometry[] = [],
    glow: T.BufferGeometry[] = [];
  const paint = (geometry: T.BufferGeometry, hex: number, batch = shell) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const color = new T.Color(hex);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    batch.push(g);
    return g;
  };
  const wrap = (
    color: number,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    r = 0.07,
  ) => paint(new RoundedBoxGeometry(w, h, d, 1, r).translate(x, y, 0), color);
  const ribbon = 0xbf1944,
    plum = 0x361635,
    black = 0x130c21;
  for (const x of [-box / 2, box / 2]) {
    wrap(plum, box - 0.18, 3.6, box - 0.18, x, 1.8, 0.17);
    wrap(0x632342, box, 0.68, box, x, height - 0.34, 0.11);
    wrap(ribbon, 0.62, height + 0.04, box - 0.08, x, height / 2 + 0.03);
    wrap(ribbon, box - 0.08, height + 0.07, 0.62, x, height / 2 + 0.04);
    wrap(0xfd4160, 0.66, 0.72, box + 0.06, x, height - 0.33);
    wrap(0xe71f42, 0.73, 0.66, 0.84, x, height + 0.29, 0.18);
    for (const side of [-1, 1]) {
      // Folded ribbon and a pair of curved, tapering horns.
      paint(
        new T.TorusGeometry(0.58, 0.15, 8, 20)
          .scale(1.06, 0.55, 1.6)
          .rotateZ(side * 0.4)
          .translate(x + side * 0.61, height + 0.52, 0),
        ribbon,
      );
      const horn = new T.LatheGeometry(
        [
          new T.Vector2(0.46, 0),
          new T.Vector2(0.43, 0.28),
          new T.Vector2(0.35, 0.59),
          new T.Vector2(0.23, 0.93),
          new T.Vector2(0.1, 1.2),
          new T.Vector2(0, 1.48),
        ],
        16,
      );
      const verts = horn.attributes.position;
      for (let i = 0; i < verts.count; i++) {
        const t = verts.getY(i) / 1.48;
        verts.setX(i, verts.getX(i) + side * (1.55 * t - 1.14 * t * t));
      }
      horn.computeVertexNormals();
      paint(
        horn.scale(1, 1.14, 1).translate(x + side * 1.37, height - 0.08, 0),
        0xd71930,
      );
      paint(
        new T.CylinderGeometry(0.48, 0.54, 0.19, 16).translate(
          x + side * 1.38,
          height + 0.04,
          0,
        ),
        black,
      );
    }
    // Faces look down both approaches so a reversing driver gets the same warning.
    for (const face of [1, -1]) {
      const plane = (g: T.BufferGeometry, dx: number, y: number, z: number) =>
        g
          .rotateY(face === 1 ? 0 : Math.PI)
          .translate(x + face * dx, y, face * z);
      const smile = new T.Shape();
      smile.moveTo(-1.22, 0.28);
      smile.quadraticCurveTo(0, -0.18, 1.22, 0.28);
      smile.quadraticCurveTo(0, -1.18, -1.22, 0.28);
      paint(plane(new T.ShapeGeometry(smile, 10), 0, 1.03, 2.19), black);
      for (const side of [-1, 1]) {
        const fang = new T.Shape();
        fang.moveTo(-0.15, 0);
        fang.lineTo(0.15, 0);
        fang.lineTo(0, -0.36);
        paint(
          plane(new T.ShapeGeometry(fang), side * 0.64, 1.13, 2.2),
          0xffedd0,
        );
        const eye = (w: number, h: number, z: number) =>
          plane(
            new T.SphereGeometry(1, 16, 8)
              .scale(w, h, 0.09)
              .rotateZ(side * 0.39),
            side * 0.99,
            2.16,
            z,
          );
        paint(eye(0.88, 0.5, 2.13), black);
        paint(eye(0.7, 0.32, 2.21), 0xff0614, eyes);
        paint(eye(0.34, 0.125, 2.26), 0xff8663, eyes);
        // Additive falloff is local to each face, with no dynamic lights.
        const halo = paint(new T.CircleGeometry(1.16, 24), 0xff0010, glow);
        const positions = halo.attributes.position;
        for (let j = 0; j < positions.count; j++)
          if (positions.getX(j) || positions.getY(j))
            halo.attributes.color.setXYZ(j, 0, 0, 0);
        plane(
          halo.scale(1, 0.72, 1).rotateZ(side * 0.39),
          side * 0.99,
          2.16,
          2.37,
        );
      }
    }
  }
  return {
    shell: mergeGeometries(shell)!,
    eyes: mergeGeometries(eyes)!,
    glow: mergeGeometries(glow)!,
  };
}
let geometry: ReturnType<typeof makeJaw> | undefined;
export function buildGiftCrusher(root: T.Group) {
  const parts = (geometry ??= makeJaw());
  const paper = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.41,
  });
  const eyes = new T.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
  });
  const glow = new T.MeshBasicMaterial({
    vertexColors: true,
    toneMapped: false,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const jaws = [-1, 1].map((side) => {
    const jaw = new T.Group();
    jaw.name = side === -1 ? "left-gifts" : "right-gifts";
    const boxes = new T.Mesh(parts.shell, paper);
    boxes.castShadow = boxes.receiveShadow = true;
    jaw.add(boxes, new T.Mesh(parts.eyes, eyes), new T.Mesh(parts.glow, glow));
    root.add(jaw);
    return { jaw, side };
  });
  const update = (time: number) => {
    const { gap, warning } = giftCrusherPose(time);
    for (const { jaw, side } of jaws)
      jaw.position.x = side * (GIFT_CRUSHER.box + gap);
    glow.opacity = 0.38 + 0.62 * warning;
    eyes.color.setRGB(1, 1 + warning, 1 + warning);
  };
  update(0);
  return update;
}
