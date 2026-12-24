import type { CustomLevel } from "../src/custom-level";
import type { Simulation } from "../src/simulation";
const { cos, sin, min, max, hypot, atan2 } = Math;
/** Follow the authored ribbon using steering and throttle alone. */
export function driver(l: CustomLevel, portals = false, detours = true) {
  // Rail sidings need the full departure taper to line up with the next bridge.
  const giftReach = l.backgroundTemplate === "midnight-switchyard" ? 132 : 110;
  const path: { x: number; z: number; id: string }[] = [];
  const targets = l.prefabs.filter((p) =>
    [
      "mail-crane",
      "semaphore",
      "falling-basalt",
      "club-tail",
      "book-press",
      "magic-portal",
      "gold-star",
      "gold-gift",
      "type-block",
      "pull-tab",
      "compass-cutter",
    ].includes(p.kind),
  );
  for (const s of l.solids.filter((s) => /^(line|bend|lip)-/.test(s.id))) {
    const yaw = s.yaw ?? 0,
      len = s.d * cos(s.angle ?? 0);
    for (
      let a = -len / 2;
      a < len / 2 + (s.id.startsWith("lip-") ? 14 : 0);
      a += 3
    ) {
      let x = s.x + sin(yaw) * a,
        z = s.z + cos(yaw) * a,
        off = 0;
      for (const p of targets) {
        const dx = (p.x - x) * cos(yaw) - (p.z - z) * sin(yaw);
        const dz = (p.x - x) * sin(yaw) + (p.z - z) * cos(yaw);
        if (
          Math.abs(dz) > (p.kind === "gold-gift" ? giftReach : 110) ||
          Math.abs(dx) > 26 ||
          Math.abs((p.yaw ?? 0) - yaw) > 0.005
        )
          continue;
        let to = 0,
          flat = 16,
          ramp = 65;
        if (p.kind === "gold-star" || p.kind === "gold-gift") {
          if (!detours) continue;
          to = dx;
          flat = 66;
          ramp = 66;
        } else if (p.kind === "magic-portal" && portals) to = dx;
        else if (p.kind === "mail-crane" && Math.abs(dx) < 13) {
          // Clear the cage at full swing and return in time for narrow bridges.
          to = -Math.sign(dx) * 12;
          flat = 8;
          ramp = 46;
        } else if (p.kind === "semaphore" && Math.abs(dx) < 13)
          to = -Math.sign(dx) * 9;
        else if (p.kind === "falling-basalt" && Math.abs(dx) < 2)
          to = p.motion?.mirror ? 8 : -8;
        else if (p.kind === "club-tail") to = -Math.sign(dx) * 5;
        else if (p.kind === "book-press" && Math.abs(dx) < 2) to = 9;
        else if (p.kind === "type-block") to = -Math.sign(dx) * 6;
        else if (p.kind === "compass-cutter" && Math.abs(dx) < 15)
          to = -Math.sign(dx) * 6;
        else continue;
        const shift = to * max(0, min(1, (ramp + flat - Math.abs(dz)) / ramp));
        if (Math.abs(shift) > Math.abs(off)) off = shift;
      }
      if (s.id.startsWith("lip-")) {
        const pair = l.prefabs.find(
          (p) =>
            p.kind === "transfer-ramp" && Math.hypot(x - p.x, z - p.z) < 118,
        );
        if (pair)
          off =
            -Math.sign(Math.sin((pair.yaw ?? 0) - yaw)) *
            7 *
            max(0, min(1, (a + len / 2) / len));
      }
      path.push({ x: x + cos(yaw) * off, z: z - sin(yaw) * off, id: s.id });
    }
    if (
      s.id.startsWith("lip-") &&
      l.backgroundTemplate === "midnight-switchyard"
    ) {
      const start = path.at(-1)!;
      const pair = l.prefabs.find(
        (p) =>
          p.kind === "transfer-ramp" &&
          Math.hypot(start.x - p.x, start.z - p.z) < 69,
      );
      for (let d = 3; d <= 120; d += 3) {
        const off = pair
          ? Math.sign(Math.sin((pair.yaw ?? 0) - yaw)) *
            14 *
            max(0, min(1, (d - 37) / 50))
          : 0;
        path.push({
          x: start.x + d * sin(yaw) + off * cos(yaw),
          z: start.z + d * cos(yaw) - off * sin(yaw),
          id: "roof",
        });
      }
    }
  }
  let j = 0,
    prev = -1;
  return (sim: Simulation) => {
    const p = sim.body.translation(),
      q = sim.body.rotation();
    const dist = (i: number) => hypot(path[i].x - p.x, path[i].z - p.z);
    let best = j;
    const skip = prev !== sim.portals.lastUse;
    prev = sim.portals.lastUse;
    for (
      let i = j + 1;
      i < (skip ? path.length : min(j + 14, path.length));
      i++
    )
      if (dist(i) < dist(best)) best = i;
    j = best;
    const next = path[min(j + 7, path.length - 1)];
    const yaw = atan2(
      2 * (q.x * q.z + q.y * q.w),
      1 - 2 * (q.x * q.x + q.y * q.y),
    );
    const a = atan2(next.x - p.x, next.z - p.z) - yaw;
    return {
      id: path[j].id,
      error: dist(j),
      steer: max(-1, min(1, atan2(sin(a), cos(a)) * 0.94)),
      throttle: 1,
    };
  };
}
