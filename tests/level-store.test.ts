import { expect, it, vi } from "vitest";
import {
  listLevels,
  saveLevel,
  loadLevel,
  removeLevel,
  exportLevel,
  importLevel,
  registerStoredTracks,
  type LevelStoreDeps,
} from "../src/level-store";
import type { CustomLevel } from "../src/custom-level";
import { toTrack, registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { getTrack } from "../src/tracks";
const level = (name: string): CustomLevel => ({
  name,
  mode: "race",
  spawn: { x: 0, y: 2.1, z: -100, yaw: 0 },
  checkpoints: [{ x: 0, z: 0 }],
  solids: [
    {
      id: "ground",
      kind: "ground",
      x: 0,
      y: -0.6,
      z: 0,
      w: 200,
      h: 1.2,
      d: 400,
      color: 0x6d817c,
    },
  ],
  prefabs: [],
  medals: { gold: 35, silver: 50, bronze: 75 },
});
function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}
/** In-memory /__levels server. */
function serverBackend(down = false) {
  const files = new Map<string, unknown>();
  const fetchFn = vi.fn(async (url: string, init?: RequestInit) => {
    if (down) throw new TypeError("server unreachable");
    const u = new URL(url, "http://127.0.0.1:5173");
    if (u.pathname !== "/__levels")
      return { ok: false, status: 404, json: async () => ({}) };
    if (!init?.method || init.method === "GET") {
      const name = u.searchParams.get("name");
      if (name) {
        if (!files.has(name))
          return { ok: false, status: 404, json: async () => ({}) };
        return { ok: true, status: 200, json: async () => files.get(name) };
      }
      return { ok: true, status: 200, json: async () => [...files.keys()] };
    }
    if (init.method === "POST") {
      const body = JSON.parse(init.body as string) as {
        name: string;
        level: unknown;
        previousName?: string;
      };
      files.set(body.name, body.level);
      if (body.previousName && body.previousName !== body.name)
        files.delete(body.previousName);
      return { ok: true, status: 200, json: async () => body.level };
    }
    if (init.method === "DELETE") {
      files.delete(u.searchParams.get("name") ?? "");
      return { ok: true, status: 200, json: async () => ({}) };
    }
    return { ok: false, status: 405, json: async () => ({}) };
  });
  return { files, fetchFn };
}
function deps(down = false): LevelStoreDeps & { storage: ReturnType<typeof memoryStorage>; backend: ReturnType<typeof serverBackend> } {
  const storage = memoryStorage();
  const backend = serverBackend(down);
  return {
    storage,
    backend,
    fetchFn: backend.fetchFn as unknown as typeof fetch,
  };
}
it.each(["Firefly Grotto", "Lavabridge Abyss"])("keeps %s catalogue artwork when saving and loading content edits", async name => {
  const d = deps(), official = officialFileTracks.find(t => t.name === name)!;
  const edited = structuredClone(official.custom!);
  edited.solids[0].x += 3;
  await saveLevel(d, edited);
  expect(getTrack(toTrack(edited).id)).toMatchObject({ thumbnail: official.thumbnail, description: official.description, sourceFile: official.sourceFile });
  expect(getTrack(toTrack(edited).id).custom!.solids[0].x).toBe(edited.solids[0].x);
  // File identity also preserves presentation when loading a renamed level.
  edited.name = `Reloaded ${name}`;
  d.backend.files.set(edited.sourcePath!, edited);
  const loaded = await loadLevel(d, edited.sourcePath!);
  expect(getTrack(toTrack(loaded).id)).toMatchObject({ thumbnail: official.thumbnail, sourceFile: official.sourceFile });
});
it("repairs lost official artwork on load while preserving live checkpoint identities", async () => {
  const d = deps(), official = officialFileTracks.find(t => t.name === "Firefly Grotto")!;
  const marker = { ...official.checkpoints[0], id: "live-edited-gate", x: 12345 };
  registerCustomTrack({ ...official, thumbnail: "/tracks/custom.svg", checkpoints: [marker] });
  d.backend.files.set(official.custom!.sourcePath!, official.custom!);
  await loadLevel(d, official.custom!.sourcePath!);
  expect(getTrack(official.id).thumbnail).toBe(official.thumbnail);
  expect(getTrack(official.id).checkpoints[0]).toBe(marker);
});
it("import assigns a heuristic background when the level has none", async () => {
  const d = deps();
  const saved = await importLevel(d, JSON.stringify(level("Canyon Dash")));
  expect(saved.backgroundTemplate).toBe("desert-mesas");
  const stored = JSON.parse(
    d.storage.getItem("iron-flight-custom-level-v1:Canyon Dash")!,
  );
  expect(stored.backgroundTemplate).toBe("desert-mesas");
});
it("import keeps an explicit background template", async () => {
  const d = deps();
  const saved = await importLevel(
    d,
    JSON.stringify({ ...level("Canyon Dash"), backgroundTemplate: "haunted-night" }),
  );
  expect(saved.backgroundTemplate).toBe("haunted-night");
});
it("round-trips levels through the disk endpoint", async () => {
  const d = deps();
  expect(await listLevels(d)).toEqual([]);
  await saveLevel(d, level("Alpha"));
  await saveLevel(d, level("Beta"));
  expect(await listLevels(d)).toEqual(["Alpha", "Beta"]);
  expect(await loadLevel(d, "Alpha")).toMatchObject({ name: "Alpha" });
  expect(d.backend.files.has("Alpha")).toBe(true);
  await removeLevel(d, "Alpha");
  expect(await listLevels(d)).toEqual(["Beta"]);
  expect(d.backend.files.has("Alpha")).toBe(false);
});
it("rejects invalid levels before any write", async () => {
  const d = deps();
  await expect(
    saveLevel(d, { ...level("Bad"), checkpoints: [] }),
  ).rejects.toThrow(/checkpoint/);
  expect(d.backend.fetchFn).not.toHaveBeenCalled();
  expect(await listLevels(d)).toEqual([]);
});
it("keeps each loaded file's path through edits and offline saves", async () => {
  const d = deps();
  d.backend.files.set("official/File Name", level("Shared Name"));
  d.backend.files.set("backgrounds/nested/File Name", level("Shared Name"));
  const loaded = await loadLevel(d, "backgrounds/nested/File Name");
  loaded.solids[0].x += 3;
  await saveLevel(d, loaded);
  expect(d.backend.files.get("backgrounds/nested/File Name")).toMatchObject({ name: "Shared Name" });
  expect(d.backend.files.get("official/File Name")).toMatchObject({ name: "Shared Name" });
  const offline = { ...d, fetchFn: (async () => { throw new TypeError("offline"); }) as typeof fetch };
  const cached = await loadLevel(offline, "backgrounds/nested/File Name");
  expect(cached.sourcePath).toBe("backgrounds/nested/File Name");
  expect(JSON.parse(exportLevel(cached))).not.toHaveProperty("sourcePath");
  await removeLevel(d, "backgrounds/nested/File Name");
  expect(d.backend.files.has("backgrounds/nested/File Name")).toBe(false);
  expect(d.backend.files.has("official/File Name")).toBe(true);
});
it("moves the file when a save renames the level, locally and on disk", async () => {
  const d = deps();
  d.backend.files.set("backgrounds/nested/File Name", level("Shared Name"));
  const loaded = await loadLevel(d, "backgrounds/nested/File Name");
  loaded.name = "Renamed Level";
  loaded.sourcePath = "backgrounds/nested/Renamed Level";
  await saveLevel(d, loaded, "backgrounds/nested/File Name");
  expect(d.backend.files.get("backgrounds/nested/Renamed Level")).toMatchObject({ name: "Renamed Level" });
  expect(d.backend.files.has("backgrounds/nested/File Name")).toBe(false);
  expect(await listLevels(d)).toContain("backgrounds/nested/Renamed Level");
  expect(await listLevels(d)).not.toContain("backgrounds/nested/File Name");
  expect(d.storage.getItem("iron-flight-custom-level-v1:backgrounds/nested/File Name")).toBeNull();
  // Offline renames still move the local mirror.
  const offline = { ...d, fetchFn: (async () => { throw new TypeError("offline"); }) as typeof fetch };
  await saveLevel(offline, { ...level("Offline Name"), sourcePath: "Offline Name" }, "backgrounds/nested/Renamed Level");
  expect(await listLevels(offline)).toContain("Offline Name");
  expect(await listLevels(offline)).not.toContain("backgrounds/nested/Renamed Level");
});
it("falls back to the local mirror when the server is down", async () => {
  const d = deps(true);
  await saveLevel(d, level("Offline"));
  expect(await listLevels(d)).toEqual(["Offline"]);
  expect(await loadLevel(d, "Offline")).toMatchObject({ name: "Offline" });
  await removeLevel(d, "Offline");
  expect(await listLevels(d)).toEqual([]);
});
it("saves and reloads from disk when browser storage exceeds its quota", async () => {
  const d = deps();
  d.storage.setItem = () => {
    throw new DOMException("Quota exceeded", "QuotaExceededError");
  };
  const draft = level("Disk Despite Quota");
  const saved = await saveLevel(d, draft);
  expect(d.backend.files.get(draft.name)).toEqual(saved);
  expect(await loadLevel(d, draft.name)).toEqual(saved);
  expect(getTrack(toTrack(draft).id).custom).toEqual(saved);
});
it("rejects the save when neither disk nor browser storage accepts it", async () => {
  const d = deps(true);
  d.storage.setItem = () => {
    throw new DOMException("Quota exceeded", "QuotaExceededError");
  };
  const draft = level("Unsaved After Quota");
  await expect(saveLevel(d, draft)).rejects.toThrow(/server unreachable.*Quota exceeded/);
  expect(draft.sourcePath).toBeUndefined();
  expect(await listLevels(d)).toEqual([]);
});
it("merges server and local-only levels in listings", async () => {
  const d = deps();
  await saveLevel(d, level("On Disk"));
  const offline: LevelStoreDeps = {
    storage: d.storage,
    fetchFn: (async () => {
      throw new TypeError("down");
    }) as unknown as typeof fetch,
  };
  await saveLevel(offline, level("Local Only"));
  expect(await listLevels(d)).toEqual(["On Disk", "Local Only"]);
});
it("exports and imports level JSON", async () => {
  const d = deps();
  const json = exportLevel(level("Portable"));
  expect(JSON.parse(json).name).toBe("Portable");
  await importLevel(d, json);
  expect(await listLevels(d)).toContain("Portable");
  await expect(importLevel(d, "{broken")).rejects.toThrow();
  await expect(
    importLevel(d, JSON.stringify({ ...level("X"), checkpoints: [] })),
  ).rejects.toThrow(/checkpoint/);
});
it("missing levels raise a clear error", async () => {
  const d = deps();
  await expect(loadLevel(d, "Ghost")).rejects.toThrow(/Ghost/);
});
it("registers the playable track on save, replacing stale versions", async () => {
  const d = deps();
  const { getTrack } = await import("../src/tracks");
  await saveLevel(d, level("Fresh Play"));
  expect(getTrack("custom:fresh-play").checkpoints).toHaveLength(1);
  const revised = level("Fresh Play");
  revised.checkpoints.push({ x: 10, z: 50 });
  await saveLevel(d, revised);
  expect(getTrack("custom:fresh-play").checkpoints).toHaveLength(2);
});
it("retries the disk sync on transient failures", async () => {
  const d = deps();
  let calls = 0;
  const flaky = vi.fn(async (url: string, init?: RequestInit) => {
    calls++;
    if (calls < 3) return { ok: false, status: 500 } as Response;
    return d.backend.fetchFn(url, init);
  });
  await saveLevel(
    { ...d, fetchFn: flaky as unknown as typeof fetch },
    level("Flaky"),
  );
  expect(flaky).toHaveBeenCalledTimes(3);
  expect(d.backend.files.has("Flaky")).toBe(true);
});
it("gives up cleanly when the disk stays down", async () => {
  const d = deps();
  const dead = vi.fn(async () => ({ ok: false, status: 500 }) as Response);
  await saveLevel(
    { ...d, fetchFn: dead as unknown as typeof fetch },
    level("Down"),
  );
  expect(dead).toHaveBeenCalledTimes(3);
  expect(await loadLevel(d, "Down")).toMatchObject({ name: "Down" });
});
it("does not retry deterministic rejections", async () => {
  const d = deps();
  const bad = vi.fn(async () => ({ ok: false, status: 400 }) as Response);
  await saveLevel(
    { ...d, fetchFn: bad as unknown as typeof fetch },
    level("Nope"),
  );
  expect(bad).toHaveBeenCalledTimes(1);
});
it("loads absent tracks into the registry without clobbering live ones", async () => {
  const d = deps();
  const { getCustomTrack, registerCustomTrack } = await import(
    "../src/custom-level"
  );
  await saveLevel(d, level("Absent Track Xyz"));
  expect(getCustomTrack("custom:absent-track-xyz")).toBeDefined();
  const live = getCustomTrack("custom:absent-track-xyz")!;
  const marker = { ...live.checkpoints[0]!, x: 12345 };
  registerCustomTrack({ ...live, checkpoints: [marker] });
  const loaded = await loadLevel(d, "Absent Track Xyz");
  expect(loaded.checkpoints[0]).not.toMatchObject({ x: 12345 });
  expect(getCustomTrack("custom:absent-track-xyz")!.checkpoints[0]).toMatchObject(
    { x: 12345 },
  );
});

it("registerStoredTracks skips corrupt entries instead of aborting", async () => {
  const d = deps();
  d.backend.files.set("Good One", level("Good One"));
  d.backend.files.set("reference-images", { interpretationRules: [] });
  d.backend.files.set("Good Two", level("Good Two"));
  const { getCustomTrack } = await import("../src/custom-level");
  await registerStoredTracks(d);
  expect(getCustomTrack("custom:good-one")).toBeDefined();
  expect(getCustomTrack("custom:good-two")).toBeDefined();
});
