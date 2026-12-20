import { DodecahedronGeometry } from "three";

// Use the same strata, offsets and rotations for the detailed mesh and its
// lower-resolution convex collision hull. Keep the gaps between stones open.
export function quarryStone(i: number, detail: number) {
  const geo = new DodecahedronGeometry(1, detail);
  const pos = geo.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j);
    const facet =
      1 + 0.065 * Math.cos(y * 18 + i) + 0.04 * Math.sin(x * 5 + z * 7);
    pos.setXYZ(
      j,
      x * facet,
      0.65 * y + 0.35 * Math.tanh(3.4 * y),
      z * facet,
    );
  }
  if (detail > 1) geo.computeVertexNormals();
  const a = i * 2.4,
    r = i === 0 ? 0 : 6.7 + Math.sin(i * 7);
  const height = i === 0 ? 12 : 3.2 + 3 * Math.cos(i * 3.71);
  const width = i === 0 ? 9.3 : 5 + Math.sin(i * 9);
  geo.scale(width, height + 3, width * 1.2);
  return {
    geo,
    center: [r * Math.sin(a), height - 2, r * Math.cos(a)] as const,
    rotation: [0.11 * Math.cos(a), a, 0.12 * Math.sin(a)] as const,
  };
}
