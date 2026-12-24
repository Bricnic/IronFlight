import type { Track } from "./tracks";
import type { Medal, TrackRun } from "./track-run";
type RunSnapshot = ReturnType<TrackRun["snapshot"]>;
export function modeLabel(track: Track) {
  if(track.id.endsWith("-nightmare"))return "Nightmare";
  if (track.mode === "arena") return `${track.limit}s COLLECTION`;
  if (track.mode === "demolition") return "DEMOLITION";
  if (track.controls === "strafe") return "SLIDE RUN";
  return track.legacy ? "STUNT RACE" : "CHECKPOINT RACE";
}
export function objectiveCopy(track: Track) {
  if (track.id === "custom:midnight-switchyard-nightmare")
    return "Outrun the express. Take the brass ramps over crossing trains or wait for a gap. Hit the switch at the cliff.";
  if (track.id === "custom:thunderfoot-valley-nightmare")
    return "Stay ahead of the raptors. Catch the wings on the last ramp and fly through the portal above the volcano.";
  if(track.id==="custom:magical-mines-nightmare")return "Strafe left and right. Collect the star on the left to destroy the centipede.";
  if (track.mode === "arena")
    return track.collectibles.length &&
      track.collectibles.every((p) => p.kind === "gift")
      ? "Collect every gift before time runs out."
      : track.collectibles.some((p) => p.kind === "gift")
        ? "Collect every ring and gift before time runs out."
        : "Collect every token before time runs out.";
  if (track.mode === "demolition")
    return "Smash every gravestone. Keep moving — ghosts drain parked trucks.";
  if (track.controls === "strafe")
    return "Ride the running water. A and D strafe on the slide; steer normally on solid ground.";
  if (track.legacy)
    return "Clear the jump, complete the loop, then cross the exit.";
  return "Follow every checkpoint. Cross the final gate.";
}
export type HudBest = { time: string; medal: string; medalClass: string };
/** In-game record rows: best time, medal word, and medal color class. */
export function hudBestCopy(
  best: { time: number; medal: Medal | null } | null,
): HudBest {
  return {
    time: best ? `${best.time.toFixed(1)}s` : "—",
    medal: best?.medal?.toUpperCase() ?? (best ? "COMPLETED" : "UNRANKED"),
    medalClass: best?.medal ?? "",
  };
}
/** Signed tenths for checkpoint deltas: current split minus best split. */
export function formatDelta(delta: number) {
  const tenths = Math.abs(delta).toFixed(1);
  return `${delta < 0 && tenths !== "0.0" ? "-" : "+"}${tenths}`;
}
export function progressCopy(track: Track, run: RunSnapshot) {
  if (track.mode === "arena")
    return `${run.collected.length} / ${run.collectibleCount} collected · ${Math.ceil(run.remaining ?? 0)}s remaining`;
  if (track.mode === "demolition")
    return `${run.destroyed.length} / ${run.demolishCount} smashed`;
  if (track.ring)
    return `Checkpoint ${run.checkpoint} / ${run.checkpointCount} · ${run.ringDone ? "ring threaded" : run.bounced ? "thread the golden ring" : "bounce, then ring"}`;
  return `Checkpoint ${run.checkpoint} / ${run.checkpointCount}`;
}
export function progressFraction(track: Track, run: RunSnapshot) {
  if (track.mode === "arena")
    return run.collectibleCount
      ? run.collected.length / run.collectibleCount
      : 0;
  if (track.mode === "demolition")
    return run.demolishCount ? run.destroyed.length / run.demolishCount : 0;
  return run.checkpointCount ? run.checkpoint / run.checkpointCount : 0;
}
export function timeoutCopy(track: Track) {
  if (track.mode === "arena")
    return "Time ran out. Try a tighter collection route.";
  if (track.mode === "demolition")
    return "Time ran out. Chain your smashing route and keep clear of ghosts.";
  return "Time ran out. Try a tighter racing line.";
}
