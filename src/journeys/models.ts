import { railModel } from "./rail";
import { orchestraModel } from "./orchestra";
import { glowcapModel } from "./glowcap";
import { cinemaModel } from "./cinema";
import { exhibitModel } from "./expeditions";
import { herdModel } from "./herd";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Piece } from "./rig";

// Bake each articulated part into a single draw, shared by every instance.
export class Sculpt {
  constructor(private readonly collision = false) {}
  parts: T.BufferGeometry[] = [];
  add(
    g: T.BufferGeometry,
    c: number,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const geo = g.index ? g.toNonIndexed() : g;
    if (this.collision) {
      // Rapier needs only positions. Transform them once, without normals,
      // UVs or a colour buffer for each leaf, toe and scale.
      geo.deleteAttribute("normal");
      geo.deleteAttribute("uv");
      const rotation = new T.Euler(rx, ry, rz, "YZX");
      geo.applyMatrix4(
        new T.Matrix4().makeRotationFromEuler(rotation).setPosition(x, y, z),
      );
      this.parts.push(geo);
      return;
    }
    const color = new T.Color(c),
      rgb = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    geo.setAttribute("color", new T.BufferAttribute(rgb, 3));
    geo.deleteAttribute("uv");
    geo.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
    this.parts.push(geo);
  }
  box(
    c: number,
    w: number,
    h: number,
    d: number,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.add(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  }
  drum(
    c: number,
    r: number,
    h: number,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    rz = 0,
    top = r,
    count = 36,
  ) {
    this.add(new T.CylinderGeometry(top, r, h, count), c, x, y, z, rx, 0, rz);
  }
  oval(
    c: number,
    w: number,
    h: number,
    d: number,
    x = 0,
    y = 0,
    z = 0,
    rz = 0,
    count = 20,
  ) {
    // Preserve the silhouette of large bodies. Tiny round details such as
    // fruit make up most of a fern's render triangles.
    if (this.collision)
      count = Math.min(count, Math.max(w, h, d) < 1 ? 6 : 12);
    this.add(
      new T.SphereGeometry(1, count, Math.ceil(count * 0.66)).scale(w, h, d),
      c,
      x,
      y,
      z,
      0,
      0,
      rz,
    );
  }
  bake() {
    const merged = mergeGeometries(this.parts)!;
    for (const g of this.parts) g.dispose();
    return merged;
  }
}
const blue = 0x195a84,
  sea = 0x40b3af,
  cream = 0xffedbf,
  brass = 0xe5a645,
  ink = 0x182e4b,
  red = 0xd83726,
  white = 0xfffce6;
function cottage(b: Sculpt, x: number, y: number, z: number, roof: number) {
  b.box(cream, 5.8, 4.4, 4.5, x, y - 0.8, z);
  for (const k of [-1, 1]) {
    b.box(roof, 3.7, 0.23, 5.1, x + k * 1.5, y + 2, z, 0, 0, -k * 0.52);
    b.box(blue, 1.1, 1.5, 0.15, x + k * 1.65, y - 0.6, z - 2.27);
    b.box(brass, 0.12, 1.5, 0.08, x + k * 1.65, y - 0.6, z - 2.37);
    b.box(ink, 0.2, 5.5, 0.25, x + 2 * k, y - 0.6, z + 3.4, -0.52);
  }
  b.box(roof, 1.16, 2.9, 0.16, x, y - 1.5, z - 2.32);
  b.drum(brass, 0.13, 0.2, x + 0.34, y - 1.6, z - 2.47, 1.57);
  b.box(cream, 0.68, 1.9, 0.7, x + 1.6, y + 2.44, z + 0.88);
}
export function model(v: Piece, collision = false) {
  const b = new Sculpt(collision && (v.style === "palm" || v.style === "giant" || v.style === "rib" || v.style === "parasol" || v.style === "dewdrop")),
    { w, h, d } = v;
  switch (v.style) {
    case "tab":
      b.box(red, w, h, d);
      for (const k of [-1, 1]) b.drum(brass, 0.36, 0.15, k * 3.6, 0.06);
      b.box(cream, 5, 0.05, 0.18, 0, 0.09);
      break;
    case "fold":
    case "bank":
    case "strip":
      b.box(cream, w, h, d);
      for (const k of [-1, 1]) {
        b.box(red, 0.19, 0.02, d, k * (w / 2 - 0.25), h / 2 + 0.01);
        b.drum(brass, 0.16, w * 0.99, 0, -0.04, k * (d / 2 - 0.12), 0, 1.57);
        for (let i = 0; i < 6; i++)
          b.box(
            blue,
            0.42,
            0.015,
            0.13,
            k * (w / 2 - 0.8),
            h / 2 + 0.01,
            ((i - 2.5) * d) / 6,
          );
      }
      break;
    case "press":
    case "cap":
      b.box(ink, w, h * 0.85, d);
      for (const k of [-1, 1]) {
        b.box(brass, w + 0.06, h * 0.15, d + 0.06, 0, k * h * 0.425);
        for (let i = -4; i <= 4; i++)
          b.box(
            red,
            0.33,
            h * 0.65,
            0.08,
            i * 0.75,
            0,
            (k * d) / 2,
            0,
            0,
            -0.45,
          );
      }
      if (v.style === "cap") {
        b.drum(ink, 0.9, 3, 0, 1.8);
        for (let i = 0; i < 8; i++) b.drum(brass, 1, 0.13, 0, 1 + i * 0.3);
        b.drum(red, 2, 0.32, 0, 3.35);
      }
      break;
    case "pin":
    case "pivot":
    case "spool":
      b.drum(v.style === "spool" ? red : brass, w * 0.46, h);
      for (const k of [-1, 1]) {
        b.drum(ink, w * 0.5, 0.4, 0, k * (h / 2 - 0.22));
        b.drum(brass, w * 0.53, 0.2, 0, k * (h / 2 - 0.41));
      }
      if (v.style === "spool")
        for (let i = -6; i <= 6; i++)
          b.drum(i % 3 ? red : cream, 2.35, 0.08, 0, i * 0.4);
      break;
    case "knife":
      b.drum(white, 1.08, 0.44, 0, 0, 0, 0, 1.57);
      b.drum(brass, 0.36, 0.66, 0, 0, 0, 0, 1.57);
      b.box(ink, 0.4, 3, 0.54, 0, 1.3);
      break;
    case "radius":
      b.box(brass, w, h, d);
      break;
    case "score":
      for (let i = -12; i <= 12; i++)
        b.box(
          white,
          0.35,
          0.04,
          0.19,
          9 * Math.sin(i * 0.06),
          0,
          9 * Math.cos(i * 0.06),
          0,
          i * 0.06,
        );
      break;
    case "type":
      b.box(ink, 4, 4, 4);
      for (const i of [-1, 1]) {
        for (const j of [-1, 1])
          b.box(brass, 0.42, 3, 0.14, j * 0.68, 0, i * 2, 0, 0, j * 0.36);
        b.box(brass, 1.6, 0.28, 0.15, 0, -0.45, i * 2);
      }
      break;
    case "stack":
      for (let i = 0; i < 13; i++)
        b.box(
          [sea, white, cream, blue][i % 4],
          4,
          0.195,
          3,
          0,
          (i - 6) * 0.2,
          0,
          0,
          0.05 * Math.sin(i),
        );
      break;
    case "cottage":
      cottage(b, 0, 0, 0, red);
      break;
    case "port":
      b.box(sea, 30, 0.42, 12, 0, -5.8);
      for (let i = -2; i <= 2; i++) {
        cottage(b, i * 6, -2.6, -3, [red, blue, brass, red, sea][i + 2]);
        cottage(b, i * 6, 2, 3.3, i % 2 ? red : blue);
        b.box(cream, 5.85, 5, 4.5, i * 6, -3, 3.3);
      }
      break;
    case "tower":
      for (let i = 0; i < 4; i++)
        b.box(i % 2 ? cream : red, 5, 5.5, 10, 0, i * 5.5 - 8.25);
      for (const k of [-1, 1]) b.box(ink, 2, 3, 0.2, 0, 4, k * 5);
      break;
    case "light":
      for (let i = 0; i < 5; i++)
        b.drum(
          i % 2 ? red : cream,
          12.8 - i * 1.17,
          4,
          0,
          -13 + i * 4,
          0,
          0,
          0,
          11.64 - i * 1.17,
        );
      b.drum(blue, 10, 1, 0, 5.3);
      b.drum(0xffe856, 6, 6, 0, 8.5);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        b.drum(ink, 0.18, 6, 6 * Math.cos(a), 8.5, 6 * Math.sin(a));
        b.drum(cream, 0.13, 2.2, 9.6 * Math.cos(a), 6.7, 9.6 * Math.sin(a));
        b.box(
          brass,
          3.9,
          0.2,
          0.24,
          9.6 * Math.cos(a),
          7.8,
          9.6 * Math.sin(a),
          0,
          -a + Math.PI / 2,
        );
      }
      b.drum(red, 9, 5, 0, 14, 0, 0, 0, 0.5);
      b.drum(brass, 0.2, 6, 0, 19);
      b.box(red, 6, 2, 0.1, 3, 21);
      break;
    case "cape":
      for (let j = -1; j <= 1; j++) {
        const height = 17 + 6 * (1 - Math.abs(j));
        // Join a truncated mountain to its cap along a single tilted rim.
        const tilt = 0.12 * j,
          snow = height * 0.35,
          rim = 4.6;
        for (const top of [false, true]) {
          const offset = top ? (height - snow) / 2 : -snow / 2;
          b.add(
            top
              ? new T.CylinderGeometry(0, rim, snow, 5, 1, true)
              : new T.CylinderGeometry(rim, 13, height - snow, 5),
            top ? cream : j === 0 ? blue : sea,
            j * 7 - offset * Math.sin(tilt),
            height / 2 - 7 + offset * Math.cos(tilt),
            j * 4,
            0,
            0,
            tilt,
          );
        }
        for (let i = 0; i < 5; i++)
          b.drum(
            i % 2 ? blue : sea,
            3,
            0.8,
            j * 8,
            -6.9 + i * 0.65,
            -8,
            0,
            0,
            1,
            6,
          );
      }
      break;
    case "sloop":
      b.drum(red, 4, 3, 0, -4, 0, 0, 0, 6, 6);
      b.drum(ink, 0.19, 17, 0, 5, 0);
      b.box(red, 3, 1.4, 0.12, 1.5, 13);
      for (const j of [-1, 1])
        for (let i = 0; i < 16; i++) {
          const l = (16 - i) * 0.43;
          b.box(
            j === 1 ? cream : sea,
            0.24,
            0.79,
            l,
            j * Math.sin(0.2 * i),
            -1 + i * 0.78,
            j * (l / 2 + 0.16),
          );
        }
      break;
    case "cover":
      b.box(red, w, h, d);
      for (const j of [-1, 1]) {
        b.box(brass, w - 1, 0.14, 1, 0, 1, j * 26);
        b.box(brass, 1, 0.14, d - 1, j * 19, 1);
        b.oval(brass, 1, 0.12, 3, 4, 1, j * 1.7, j * 0.5);
      }
      b.oval(brass, 5, 0.18, 3, -2, 1);
      break;
    case "head":
    case "fin":
    case "tail":
      b.drum(blue, h * 0.69, 5.9, 0, 0, 0, Math.PI / 2, 0, h * 0.74, 9);
      b.drum(
        cream,
        h * 0.51,
        5.8,
        0,
        -h * 0.227,
        0,
        Math.PI / 2,
        0,
        h * 0.55,
        9,
      );
      if (v.style === "head") {
        b.oval(blue, 7, 6.45, 6, 0, 0, 2, 0, 12);
        for (const k of [-1, 1]) {
          b.oval(white, 1.14, 1.43, 1.6, k * 6, 1, 4);
          b.oval(ink, 0.73, 0.96, 0.9, k * 6.57, 1.16, 4.46);
          for (let i = 0; i < 14; i++)
            b.box(
              white,
              0.45,
              1.2,
              0.64,
              k * (i * i * 0.045),
              7 + i - 0.065 * i * i,
              0,
              0,
              0,
              -k * i * 0.19,
            );
        }
      }
      if (v.style === "tail" || h === 8)
        for (const k of [-1, 1])
          b.drum(sea, 3.8, 11, k * 5, 0, 0, 0, k * 1.3, 0.06, 4);
      break;
    default:
      if (!orchestraModel(b, v) && !glowcapModel(b, v) && !cinemaModel(b, v) && !exhibitModel(b,v) && !railModel(b, v) && !herdModel(b, v)) b.box(blue, w, h, d);
  }
  return b.bake();
}
