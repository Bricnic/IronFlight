import {
  validateCustomLevel,
  toTrack,
  registerCustomTrack,
  getCustomTrack,
  type CustomLevel,
} from "./custom-level";
import { backgroundForLevel } from "./backgrounds";
import { officialFileTracks } from "./official-levels";
export interface LevelStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export interface LevelStoreDeps {
  fetchFn: typeof fetch;
  storage: LevelStorage;
}
const INDEX_KEY = "iron-flight-custom-levels-v1";
const levelKey = (name: string) => `iron-flight-custom-level-v1:${name}`;
function depsOrDefaults(deps?: Partial<LevelStoreDeps>): LevelStoreDeps {
  return {
    fetchFn: deps?.fetchFn ?? globalThis.fetch,
    storage: deps?.storage ?? globalThis.localStorage,
  };
}
function readIndex(storage: LevelStorage): string[] {
  try {
    const parsed = JSON.parse(storage.getItem(INDEX_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === "string") : [];
  } catch {
    return [];
  }
}
function writeIndex(storage: LevelStorage, names: string[]) {
  storage.setItem(INDEX_KEY, JSON.stringify(names));
}
async function serverNames(fetchFn: typeof fetch): Promise<string[] | null> {
  try {
    const res = await fetchFn("/__levels");
    if (!res.ok) return null;
    const names = (await res.json()) as unknown;
    return Array.isArray(names) ? names.filter((n) => typeof n === "string") : null;
  } catch {
    return null;
  }
}
/** Union of disk levels and local-only levels, disk first. */
export async function listLevels(deps?: Partial<LevelStoreDeps>) {
  const { fetchFn, storage } = depsOrDefaults(deps);
  const names = [...readIndex(storage)];
  for (const name of (await serverNames(fetchFn)) ?? [])
    if (!names.includes(name)) names.unshift(name);
  return names;
}
/** Catalogue presentation belongs to the source file, independently of content edits. */
export function playableLevel(level: CustomLevel) {
  const track = toTrack(level);
  const official = officialFileTracks.find(t => t.custom?.sourcePath === level.sourcePath);
  return official ? { ...track, thumbnail: official.thumbnail, description: official.description, sourceFile: official.sourceFile } : track;
}
/** Persist to disk or browser storage before registering the playable track. */
export async function saveLevel(
  deps: Partial<LevelStoreDeps> | undefined,
  level: CustomLevel,
  previousName?: string,
) {
  const { fetchFn, storage } = depsOrDefaults(deps);
  const valid = validateCustomLevel(level);
  const path = valid.sourcePath ?? valid.name;
  valid.sourcePath = path;
  const renamed = previousName !== undefined && previousName !== path;
  let browserError: string | undefined;
  try {
    storage.setItem(levelKey(path), JSON.stringify(valid));
    const names = readIndex(storage);
    if (!names.includes(path) || (renamed && names.includes(previousName))) {
      const nextNames = renamed ? names.filter((name) => name !== previousName) : names;
      if (!nextNames.includes(path)) nextNames.push(path);
      writeIndex(storage, nextNames);
    }
    if (renamed) storage.removeItem(levelKey(previousName));
  } catch (error) {
    browserError = error instanceof Error ? error.message : String(error);
  }
  // A full browser cache must not prevent a disk save.
  const body = JSON.stringify({ name: path, level: valid, previousName });
  let response: Response | undefined;
  for (let attempt = 1; ; attempt++) {
    try {
      response = await fetchFn("/__levels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
    } catch {
      response = undefined;
    }
    if (response?.ok || (response && response.status >= 400 && response.status < 500) || attempt >= 3)
      break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  if (!response?.ok && browserError !== undefined) {
    const diskError = response ? `HTTP ${response.status}` : "server unreachable";
    throw new Error(`Could not save ${path} to disk (${diskError}) or browser storage (${browserError}).`);
  }
  level.sourcePath = path;
  registerCustomTrack(playableLevel(valid));
  return valid;
}
/** Load from disk, falling back to the local mirror, and register the track. */
export async function loadLevel(
  deps: Partial<LevelStoreDeps> | undefined,
  name: string,
): Promise<CustomLevel> {
  const { fetchFn, storage } = depsOrDefaults(deps);
  let raw: unknown = null;
  try {
    const res = await fetchFn(`/__levels?name=${encodeURIComponent(name)}`);
    if (res.ok) raw = (await res.json()) as unknown;
  } catch {
    raw = null;
  }
  if (!raw) {
    const cached = storage.getItem(levelKey(name));
    if (cached) raw = JSON.parse(cached) as unknown;
  }
  if (!raw) throw new Error(`Unknown custom level: ${name}`);
  const level = validateCustomLevel(raw);
  level.sourcePath = name;
  // Reads must not clobber a live-registered track (in-playtest edits keep
  // stable gate ids that a fresh positional build would renumber).
  const track = playableLevel(level);
  const live = getCustomTrack(track.id);
  if (!live) registerCustomTrack(track);
  else if (track.sourceFile && live.custom?.sourcePath === name)
    registerCustomTrack({ ...live, thumbnail: track.thumbnail, description: track.description, sourceFile: track.sourceFile });
  return level;
}
export async function removeLevel(
  deps: Partial<LevelStoreDeps> | undefined,
  name: string,
) {
  const { fetchFn, storage } = depsOrDefaults(deps);
  try {
    await fetchFn(`/__levels?name=${encodeURIComponent(name)}`, {
      method: "DELETE",
    });
  } catch {
    // Local purge below still applies.
  }
  storage.removeItem(levelKey(name));
  writeIndex(
    storage,
    readIndex(storage).filter((n) => n !== name),
  );
}
export function exportLevel(level: CustomLevel) {
  const { sourcePath: _sourcePath, ...data } = validateCustomLevel(level);
  return JSON.stringify(data, null, 2) + "\n";
}
export async function importLevel(
  deps: Partial<LevelStoreDeps> | undefined,
  json: string,
) {
  const { sourcePath: _sourcePath, ...level } = validateCustomLevel(JSON.parse(json) as unknown);
  return saveLevel(
    deps,
    level.backgroundTemplate === undefined
      ? { ...level, backgroundTemplate: backgroundForLevel(level) }
      : level,
  );
}
/** Register every stored level at boot; never blocks the menu. */
export async function registerStoredTracks(deps?: Partial<LevelStoreDeps>) {
  for (const track of officialFileTracks) registerCustomTrack(track);
  let names: string[];
  try {
    names = await listLevels(deps);
  } catch {
    // Custom levels are optional; the menu still opens.
    return;
  }
  for (const name of names) {
    try {
      await loadLevel(deps, name);
    } catch {
      // One corrupt entry must not block the rest.
    }
  }
}
