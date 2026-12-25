import type { CustomLevel } from "../src/custom-level";
const { cos, sin, abs, min, max, ceil, sign } = Math;

// Pull the driving line tight within the usable width of the asphalt.
// Keep clearance through the full sweep of moving obstacles. Bonus pickups
// on the plank and out over the edge of the jump are deliberately ignored.
export function studioLine(level: CustomLevel) {
  const path: {
    x: number;
    z: number;
    y: number;
    id: string;
    yaw: number;
    angle: number;
    lo: number;
    hi: number;
    offset: number;
    d: number;
  }[] = [];
  const road = level.solids.filter((s) => /^(line|bend|lip)-/.test(s.id));
  const obstacles = level.prefabs.filter((p) =>
    [
      "camera-dolly",
      "slate-trap",
      "stunt-flat",
      "magic-portal",
      "klieg-light",
      "prop-crate",
      "film-can",
    ].includes(p.kind),
  );
  for (const [i, s] of road.entries()) {
    const yaw = s.yaw ?? 0,
      angle = s.angle ?? 0,
      length = s.d * cos(angle);
    const step = length / ceil(length / 3);
    const bend = s.id.startsWith("bend-");
    const lip = s.id.startsWith("lip-");
    const narrow = s.w < 20;
    const straight = road[i - 1]?.id.startsWith("lip-");
    for (let j = 0; j < ceil(length / 3); j++) {
      const d = j * step,
        a = d - length / 2,
        x = s.x + sin(yaw) * a,
        z = s.z + cos(yaw) * a;
      const y = s.y + s.h / (2 * cos(angle)) - a * Math.tan(angle);
      const limit =
        lip || (straight && d < 54) ? 1 : narrow ? 4.5 : bend ? 9.7 : 10.4;
      let lo = -limit,
        hi = limit;
      for (const p of obstacles) {
        const ahead = (p.x - x) * sin(yaw) + (p.z - z) * cos(yaw);
        if (ahead < -10 || ahead > 20) continue;
        const across = (p.x - x) * cos(yaw) - (p.z - z) * sin(yaw);
        if (abs(across) > 17) continue;
        if (p.kind === "stunt-flat" ? ahead > 17 : ahead > 9) continue;
        const clearance =
          p.kind === "magic-portal"
            ? 7
            : p.kind === "slate-trap" || p.kind === "camera-dolly"
              ? 9.3
              : p.kind === "stunt-flat"
                ? 7.3
                : 4.8;
        const side =
          abs(across) < 1 ? (p.motion?.mirror ? -1 : 1) : -sign(across);
        const edge = across + side * (narrow ? 6.42 : clearance);
        if (side > 0) lo = max(lo, min(hi, edge));
        else hi = min(hi, max(lo, edge));
      }
      path.push({
        x,
        y,
        z,
        id: s.id,
        yaw,
        angle,
        lo,
        hi,
        offset: 0,
        d: min(d, length - d),
      });
    }
  }
  // Relax each free point toward the chord between its neighbours.
  for (let pass = 0; pass < 130; pass++) {
    for (let i = 1; i < path.length - 1; i++) {
      const p = path[i],
        a = path[i - 1],
        b = path[i + 1];
      const dx = (a.x + b.x) / 2 - p.x,
        dz = (a.z + b.z) / 2 - p.z;
      const move = dx * cos(p.yaw) - dz * sin(p.yaw);
      const next = max(p.lo, min(p.hi, p.offset + move));
      p.x += (next - p.offset) * cos(p.yaw);
      p.z -= (next - p.offset) * sin(p.yaw);
      p.offset = next;
    }
  }
  return path;
}
