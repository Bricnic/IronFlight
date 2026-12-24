// Tileable 3 m paving material. The three maps share chips, rounded edges
// and clay grain, including at the staggered joints on the tile boundary.
import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const browser = await chromium.launch({ channel: "chromium" });
try {
  const page = await browser.newPage();
  const maps = await page.evaluate(() => {
    const n = 512,
      canvas = document.createElement("canvas");
    canvas.width = canvas.height = n;
    const ctx = canvas.getContext("2d");
    const height = new Float32Array(n * n);
    const diffuse = ctx.createImageData(n, n),
      rough = ctx.createImageData(n, n),
      normal = ctx.createImageData(n, n);
    const noise = (x, y) => {
      let a = Math.imul(x + 147, 19990303) ^ Math.imul(y + 19, 122949829);
      a = Math.imul(a ^ (a >>> 13), 1597334677);
      return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
    };
    const grain = (x, y, size) => {
      const i = Math.floor(x / size),
        j = Math.floor(y / size);
      const u = x / size - i,
        v = y / size - j;
      const sample = (dx, dy) => noise((i + dx) % (n / size), (j + dy) % (n / size));
      return (
        (1 - v) * ((1 - u) * sample(0, 0) + u * sample(1, 0)) +
        v * ((1 - u) * sample(0, 1) + u * sample(1, 1)) -
        0.5
      );
    };
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const index = y * n + x,
          row = y >> 6,
          u = (x + (row % 2) * 64) % n;
        const tone = noise(u >> 7, row) - 0.5;
        const coarse = grain(x, y, 32) + grain(x, y, 16) * 0.6,
          grit = grain(x, y, 4) + grain(x, y, 2) * 0.6;
        const fine = noise(x, y) - 0.5;
        const dx = Math.max(0, Math.abs((u % 128) - 63.5) - 56);
        const dy = Math.max(0, Math.abs((y % 64) - 31.5) - 24);
        const edge = Math.max(
          0,
          Math.min(1, (6.4 - Math.hypot(dx, dy) + grit * 1.5 + coarse * 1.1) / 3.4),
        );
        height[index] = 4 * edge + 0.55 * coarse + 0.23 * grit + 0.09 * fine;
        const chip = 15 * grit + 18 * fine + 18 * coarse;
        const clay = chip + 27 * tone + 12 * edge;
        const joint = chip + 92;
        diffuse.data.set(
          [
            joint * (1 - edge) + (185 + clay) * edge,
            (joint - 24) * (1 - edge) + (43 + clay + tone * 11) * edge,
            (joint - 32) * (1 - edge) + (28 + clay) * edge,
            255,
          ],
          4 * index,
        );
        const r = 234 - 35 * edge + chip;
        rough.data.set([r, r, r, 255], 4 * index);
      }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const at = (i, j) => height[((j + n) % n) * n + ((i + n) % n)];
        const a = at(x - 1, y) - at(x + 1, y),
          b = at(x, y + 1) - at(x, y - 1),
          l = 127 / Math.hypot(a, b, 1.7);
        normal.data.set([128 + l * a, 128 + l * b, 128 + 1.7 * l, 255], 4 * (y * n + x));
      }
    return Object.entries({ diffuse, normal, roughness: rough }).map(([role, image]) => {
      ctx.putImageData(image, 0, 0);
      return [role, canvas.toDataURL("image/jpeg", 0.94).split(",")[1]];
    });
  });
  const file = "public/textures/manifest.json";
  const manifest = JSON.parse(readFileSync(file, "utf8"));
  const source = "scripts/generate-red-bricks.mjs";
  const asset = { id: "red_bricks", source, license: "Generated", maps: {} };
  for (const [role, data] of maps) {
    const bytes = Buffer.from(data, "base64");
    const path = `/textures/red_bricks_${role}.jpg`;
    writeFileSync("public" + path, bytes);
    asset.maps[role] = {
      file: path,
      url: source,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      bytes: bytes.length,
    };
  }
  manifest.assets = manifest.assets.filter((item) => item.id !== asset.id);
  manifest.assets.push(asset);
  writeFileSync(file, JSON.stringify(manifest, null, 2) + "\n");
} finally {
  await browser.close();
}
