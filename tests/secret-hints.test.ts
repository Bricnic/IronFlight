import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { officialTracks } from "../src/official-levels";

it("secret hints cover every level exactly once, sorted A-Z", () => {
  const lines = readFileSync("secret_hints.txt", "utf8").trim().split(/\r?\n/);
  expect(lines).toHaveLength(officialTracks.length);
  const names = lines.map((line) => {
    const sep = line.indexOf(":");
    expect(sep, `level name and hint in "${line}"`).toBeGreaterThan(0);
    const name = line.slice(0, sep).trim();
    const hint = line.slice(sep + 1).trim();
    expect(name.length, `level name in "${line}"`).toBeGreaterThan(0);
    const pair = /^Gold gift — (.+?) Gold star — (.+)$/.exec(hint);
    expect(pair, `two clues for "${name}"`).not.toBeNull();
    expect(pair![1].trim()).not.toBe(pair![2].trim());
    return name;
  });
  // Sorted A-Z by level name (ordinal).
  const sorted = [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  expect(names).toEqual(sorted);
  // Covers every legacy + official display name exactly once.
  const expected = officialTracks.map((t) => t.name);
  expect(new Set(names)).toEqual(new Set(expected));
  expect(new Set(names).size).toBe(names.length);
});
