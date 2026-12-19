import { Vector3 } from "three";
import { courseSolids, type CourseSolid } from "./course";
import { ROUTES, routeSolids } from "./routes";
import { loopSolids } from "./loop";
import { solidQuaternion } from "./euler";
import type { Point, Track } from "./tracks";
import type { Simulation } from "./simulation";
import type { BestTimes } from "./best-times";
import type { GoldStars } from "./gold-stars";
import { isStarRelocated } from "./gold-star-migrations";

type Marker = Point & {
  kind: "spawn" | "checkpoint" | "finish" | "collectible" | "target";
  id?: string;
  index?: number;
  ringIndex?: number;
};
export function buildMinimap(track: Track, variant?: string) {
  if (track.legacy && variant) {
    const offset = (ROUTES.find((r) => r.id === variant)?.x ?? -24) + 24;
    track = {
      ...track,
      spawn: { ...track.spawn, x: track.spawn.x + offset },
      path: track.path.map((p) => ({ ...p, x: p.x + offset })),
    };
  }
  const surfaces: CourseSolid[] = track.legacy
    ? [...routeSolids(), ...loopSolids()].map((s, i) => ({
        ...s,
        id: `legacy-${i}`,
        kind:
          s.kind === "landing"
            ? "road"
            : s.kind === "scenery"
              ? "support"
              : s.kind,
        color: track.color,
      }))
    : courseSolids(track);
  const route = [
    track.spawn,
    ...track.path,
    ...track.collectibles,
    ...(track.goldStars ?? []),
  ];
  const routeArea =
    Math.max(
      20,
      Math.max(...route.map((p) => p.x)) - Math.min(...route.map((p) => p.x)),
    ) *
    Math.max(
      20,
      Math.max(...route.map((p) => p.z)) - Math.min(...route.map((p) => p.z)),
    );
  const roads = surfaces
    .filter((s) =>
      ["ground", "road", "ramp", "tile", "container", "loop"].includes(s.kind),
    )
    .sort((a, b) => a.y - b.y)
    .map((s) => {
      const corners = s.footprint ?? [
        { x: -s.w / 2, z: -s.d / 2 },
        { x: s.w / 2, z: -s.d / 2 },
        { x: s.w / 2, z: s.d / 2 },
        { x: -s.w / 2, z: s.d / 2 },
      ];
      const rotation = solidQuaternion(s);
      return {
        id: s.id,
        points: corners.map((p) => {
          const v = new Vector3(p.x, s.h / 2, p.z).applyQuaternion(rotation);
          return { x: v.x + s.x, z: v.z + s.z };
        }),
        ground: s.kind === "ground",
        backdrop: s.kind === "ground" && s.w * s.d > routeArea * 2,
      };
    });
  const markers: Marker[] = [
    { ...track.spawn, kind: "spawn" },
    ...track.checkpoints.map(
      (p, index): Marker => ({
        ...p,
        index,
        kind:
          index === track.checkpoints.length - 1 && !track.ring
            ? "finish"
            : "checkpoint",
      }),
    ),
    ...track.collectibles
      .filter((p) => track.mode === "arena" && (p.kind ?? "ring") === "ring")
      .map((p): Marker => ({ ...p, kind: "collectible" })),
    ...(track.demolish ?? []).map((p): Marker => ({ ...p, kind: "target" })),
    ...(track.rings ?? []).map(
      (p, ringIndex): Marker => ({
        ...p,
        ringIndex,
        kind: p.goal ? "finish" : "collectible",
      }),
    ),
    ...(track.ring ? [{ ...track.ring, kind: "finish" as const }] : []),
  ];
  const foreground = roads.filter((r) => !r.backdrop);
  const points = [
    ...(foreground.length ? foreground : roads).flatMap((r) => r.points),
    ...markers,
    ...track.path,
  ];
  const minX = Math.min(...points.map((p) => p.x)),
    maxX = Math.max(...points.map((p) => p.x));
  const minZ = Math.min(...points.map((p) => p.z)),
    maxZ = Math.max(...points.map((p) => p.z));
  const center = { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };
  // A fixed bounding circle keeps the whole course visible without zoom pumping during turns.
  const radius = Math.max(
    10,
    ...points.map((p) => Math.hypot(p.x - center.x, p.z - center.z)),
  );
  return { roads, markers, center, radius };
}
export function projectMinimap(
  map: Pick<ReturnType<typeof buildMinimap>, "center" | "radius">,
  point: Point,
  yaw: number,
  size = 240,
) {
  const dx = point.x - map.center.x,
    dz = point.z - map.center.z;
  const scale = (size / 2 - 16) / map.radius,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  return {
    x: size / 2 + (-dx * c + dz * s) * scale,
    y: size / 2 - (dx * s + dz * c) * scale,
  };
}
/**
 * Frame transform for the cached minimap base: rotating the yaw=0 render by
 * +yaw about the center reproduces a fresh projection (tested against
 * projectMinimap across points and yaws). Applies under the x2 base scale.
 */
export function minimapBlitTransform(yaw: number, size = 240) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    h = size / 2;
  return [c, s, -s, c, h * (1 - c) + h * s, h * (1 - c) - h * s] as const;
}
/** Paints the static roads + route layers of one minimap base render. */
function paintMinimapBase(
  ctx: CanvasRenderingContext2D,
  roads: ReturnType<typeof buildMinimap>["roads"],
  path: readonly Point[],
  project: (point: Point) => { x: number; y: number },
) {
  for (const road of roads) {
    ctx.beginPath();
    road.points.forEach((point, i) => {
      const p = project(point);
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = road.backdrop
      ? "#30454e"
      : road.ground
        ? "#75878e"
        : "#9aa9ad";
    ctx.fill();
    ctx.strokeStyle = "#bbccd04a";
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }
  // Route line connects the objective order without concealing the road shapes.
  ctx.beginPath();
  path.forEach((point, i) => {
    const p = project(point);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.setLineDash([2, 3]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#f5ba7777";
  ctx.stroke();
  ctx.setLineDash([]);
}

export function levelRecords(
  track: Track,
  variant: string,
  scores: BestTimes,
  bank: GoldStars,
) {
  const best = scores.best(track.id, variant),
    stars = track.goldStars ?? [];
  const found = stars.filter((s) =>
    bank.isLit(track.id, s, isStarRelocated(track.id, s.id)),
  ).length;
  return {
    time: best ? `${best.time.toFixed(1)}s` : "No time set",
    medal: best?.medal?.toUpperCase() ?? (best ? "COMPLETED" : "UNRANKED"),
    color: best?.medal ?? "none",
    stars:
      stars.length === 0
        ? "No gold star"
        : stars.length === 1
          ? found
            ? "Found"
            : "Not found"
          : `${found}/${stars.length} found`,
    found: stars.length > 0 && found === stars.length,
  };
}

export function createLevelHUD(
  host: HTMLElement,
  scores: BestTimes,
  bank: GoldStars,
) {
  const panel = document.createElement("section");
  panel.id = "level-hud";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Level map and records");
  panel.innerHTML = `<canvas id="hud-minimap" width="480" height="480" role="img" aria-label="Rotating level minimap"></canvas><div class="map-key"><span>● Spawn</span><span>○ Gates</span><span>◇ Rings & targets</span><span>⚑ Finish</span></div><dl><div><dt>Best time</dt><dd id="hud-best-time"></dd></div><div><dt>Best medal</dt><dd id="hud-best-medal"></dd></div><div><dt>★ Gold star</dt><dd id="hud-gold-star"></dd></div></dl>`;
  host.append(panel);
  const canvas = panel.querySelector("canvas")!,
    ctx = canvas.getContext("2d")!;
  const time = panel.querySelector<HTMLElement>("#hud-best-time")!,
    medal = panel.querySelector<HTMLElement>("#hud-best-medal")!,
    star = panel.querySelector<HTMLElement>("#hud-gold-star")!;
  let source: Track | undefined,
    map: ReturnType<typeof buildMinimap>,
    base: HTMLCanvasElement | undefined;
  return {
    update(
      track: Track | undefined,
      state: ReturnType<Simulation["snapshot"]>,
      visible: boolean,
    ) {
      panel.hidden = !visible || !track || !state.run;
      if (panel.hidden || !track || !state.run) {
        return;
      }
      if (source !== track) {
        source = track;
        map = buildMinimap(track, state.run.variant);
        base = document.createElement("canvas");
        base.width = 480;
        base.height = 480;
        const b = base.getContext("2d")!;
        b.setTransform(2, 0, 0, 2, 0, 0);
        paintMinimapBase(b, map.roads, track.path, (point) =>
          projectMinimap(map, point, 0),
        );
      }
      const records = levelRecords(track, state.run.variant, scores, bank);
      time.textContent = records.time;
      medal.textContent = records.medal;
      star.textContent = records.stars;
      time.dataset.medal = medal.dataset.medal = records.color;
      star.classList.toggle("found", records.found);
      const yaw = Math.atan2(state.forward[0], state.forward[2]);
      canvas.dataset.heading = String(yaw);
      canvas.setAttribute(
        "aria-label",
        `Level minimap: ${track.name}. Spawn, roads, ${track.checkpoints.length} checkpoints and finish. Rotates with your heading.`,
      );
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, 240, 240);
      const project = (point: Point) => projectMinimap(map, point, yaw);
      // Static layers come from the cached base; only markers repaint.
      ctx.save();
      ctx.transform(...minimapBlitTransform(yaw));
      ctx.drawImage(base!, 0, 0, 240, 240);
      ctx.restore();
      for (const marker of map.markers) {
        const p = project(marker);
        const collected =
          marker.ringIndex !== undefined
            ? state.run.ringsDone.includes(marker.ringIndex)
            : marker.kind === "collectible"
              ? state.run.collected.includes(marker.id!)
              : marker.kind === "target"
                ? state.run.destroyed.includes(marker.id!)
                : marker.index !== undefined &&
                  marker.index < state.run.checkpoint;
        // Arena rings vanish once collected instead of dimming.
        if (
          track.mode === "arena" &&
          collected &&
          (marker.kind === "collectible" || marker.ringIndex !== undefined)
        )
          continue;
        ctx.globalAlpha = collected ? 0.28 : 1;
        ctx.fillStyle =
          marker.kind === "spawn"
            ? "#80edaa"
            : marker.kind === "finish"
              ? "#ff986c"
              : marker.kind === "checkpoint"
                ? "#e8f3f5"
                : "#ffdb53";
        ctx.strokeStyle = "#101e25";
        ctx.lineWidth = 1;
        if (marker.kind === "finish") {
          ctx.fillRect(p.x - 3, p.y - 4, 7, 7);
          ctx.strokeRect(p.x - 3, p.y - 4, 7, 7);
          ctx.fillStyle = "#172930";
          ctx.fillRect(p.x - 3, p.y - 4, 3.5, 3.5);
          ctx.fillRect(p.x + 0.5, p.y - 0.5, 3.5, 3.5);
        } else if (["collectible", "target"].includes(marker.kind)) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 4);
          ctx.lineTo(p.x + 4, p.y);
          ctx.lineTo(p.x, p.y + 4);
          ctx.lineTo(p.x - 4, p.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, marker.kind === "spawn" ? 4 : 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        if (marker.index === state.run.checkpoint) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
          ctx.strokeStyle = "#ffbd79";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      const player = project(state.position);
      player.x = Math.max(8, Math.min(232, player.x));
      player.y = Math.max(8, Math.min(232, player.y));
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 7);
      ctx.lineTo(player.x - 5, player.y + 5);
      ctx.lineTo(player.x, player.y + 2);
      ctx.lineTo(player.x + 5, player.y + 5);
      ctx.closePath();
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#0b1a22";
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
    },
  };
}
