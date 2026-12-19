import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const GIFT_SPIN = 1.48;

// Paper, printed ink, satin ribbon. Dark ink keeps light papers readable.
const palette = {
  red: [0xe72043, 0xfff5db, 0xffcf3d],
  orange: [0xff7316, 0xfff4ac, 0x2446ae],
  yellow: [0xffef38, 0xe85810, 0x3523a3],
  green: [0x079963, 0xc2ffce, 0xffcb36],
  blue: [0x1866da, 0xbdecff, 0xfff6e2],
  purple: [0x8334ce, 0xffbbec, 0x60f3ec],
  white: [0xfffaf2, 0xe14672, 0xe21944],
  gold: [0xffac12, 0xfff3ac, 0xb50929],
  silver: [0xc3d2e6, 0x607aa9, 0x3829ae],
} as const;
type Color = keyof typeof palette;
// Only the extra-life pickup can wear gold, including in arena levels.
const colors = (Object.keys(palette) as Color[]).filter((c) => c !== "gold");
const patterns = ["solid", "stars", "stripes", "solid", "dots"] as const;
type Pattern = (typeof patterns)[number];

// Stable across restarts. Any five consecutive gifts include all four finishes.
export function giftStyle(trackId: string, index: number) {
  let seed = 0;
  for (let i = 0; i < trackId.length; i++)
    seed = (Math.imul(seed, 31) + trackId.charCodeAt(i)) >>> 0;
  const color = colors[(seed + index * 5) % colors.length];
  const pattern =
    patterns[(Math.floor(seed / colors.length) + index) % patterns.length];
  return { color, pattern };
}

function printed(pattern: Pattern, u: number, v: number) {
  if (pattern === "solid") return false;
  if (pattern === "stripes") return ((u + v) * 4) % 1 < 0.36;
  const row = Math.floor(v * 4);
  const x = ((u * 4 + (row % 2) * 0.5) % 1) - 0.5;
  const y = ((v * 4) % 1) - 0.5;
  if (pattern === "dots") return x * x + y * y < 0.235 ** 2;
  // Fold the point into one tenth of a star, then test its straight edge.
  const sector = (2 * Math.PI) / 5;
  const angle = Math.abs(((Math.atan2(x, y) + Math.PI) % sector) - sector / 2);
  return (
    Math.hypot(x, y) * (Math.cos(angle) + 3.07768 * Math.sin(angle)) < 0.43
  );
}

function paperTexture(color: Color, pattern: Pattern) {
  const [paper, ink] = palette[color];
  const size = 128,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const rgb = printed(pattern, (x + 0.5) / size, (y + 0.5) / size)
        ? ink
        : paper;
      data[i] = rgb >> 16;
      data[i + 1] = rgb >> 8;
      data[i + 2] = rgb;
      data[i + 3] = 255;
    }
  const map = new T.DataTexture(data, size, size);
  map.name = color + "-" + pattern;
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const papers = new Map<string, T.MeshStandardMaterial>();
const ribbons = new Map<Color, T.MeshStandardMaterial>();
function materials(color: Color, pattern: Pattern) {
  const key = color + "-" + pattern;
  let paper = papers.get(key),
    ribbon = ribbons.get(color);
  if (!paper) {
    const foil = color === "gold" || color === "silver";
    paper = new T.MeshStandardMaterial({
      map: paperTexture(color, pattern),
      emissive: color === "gold" ? 0x6c3700 : 0,
      metalness: foil ? 0.52 : 0.04,
      roughness: foil ? 0.28 : 0.48,
    });
    papers.set(key, paper);
  }
  if (!ribbon) {
    ribbon = new T.MeshStandardMaterial({
      color: palette[color][2],
      roughness: 0.29,
      metalness: 0.22,
    });
    ribbons.set(color, ribbon);
  }
  return { paper, ribbon };
}

function shapes() {
  const box = (w: number, h: number, d: number, y: number, r = 0.04) =>
    new RoundedBoxGeometry(w, h, d, 1, r).translate(0, y, 0);
  const body = box(2.6, 2.1, 2.6, -0.1, 0.075);
  const lid = box(2.76, 0.46, 2.76, 1.03, 0.065);
  // Keep the printed motifs the same scale on the narrow rim of the lid.
  const { uv, normal } = lid.attributes;
  for (let i = 0; i < uv.count; i++)
    if (Math.abs(normal.getY(i)) < 0.8) uv.setY(i, (uv.getY(i) * 0.46) / 2.1);
  const bands: T.BufferGeometry[] = [
    box(0.4, 2.03, 2.65, -0.15),
    box(2.65, 2.04, 0.4, -0.15),
    box(0.4, 0.52, 2.81, 1.03),
    box(2.81, 0.54, 0.4, 1.03),
    box(0.45, 0.38, 0.56, 1.52, 0.14),
  ];
  // A folded strip of ribbon on each side of the knot.
  const bow = new T.Shape();
  bow.moveTo(0, 0);
  bow.bezierCurveTo(0.32, 0.6, 0.98, 0.97, 1.08, 0.46);
  bow.bezierCurveTo(1.17, -0.06, 0.43, -0.06, 0, 0);
  const inner = new T.Path();
  inner.moveTo(0.16, 0.06);
  inner.bezierCurveTo(0.58, 0.04, 1.06, 0.06, 1, 0.44);
  inner.bezierCurveTo(0.94, 0.79, 0.48, 0.55, 0.16, 0.06);
  bow.holes.push(inner);
  for (const side of [-1, 1]) {
    const loop = new T.ExtrudeGeometry(bow, {
      depth: 0.38,
      curveSegments: 12,
      bevelSegments: 2,
      bevelThickness: 0.018,
      bevelSize: 0.016,
    });
    bands.push(
      loop
        .translate(0, 0, -0.19)
        .rotateY((side * Math.PI) / 2 - 1.25)
        .translate(0, 1.39, 0),
    );
  }
  return { box: mergeGeometries([body, lid])!, bow: mergeGeometries(bands)! };
}

let shared: ReturnType<typeof shapes> | undefined;
export function buildGift(trackId: string, index: number, extraLife = false) {
  const { color, pattern } = extraLife
    ? ({ color: "gold", pattern: "stars" } as const)
    : giftStyle(trackId, index);
  const { paper, ribbon } = materials(color, pattern);
  shared ??= shapes();
  const gift = new T.Group();
  gift.add(new T.Mesh(shared.box, paper), new T.Mesh(shared.bow, ribbon));
  return gift;
}
