import { test, expect, type Page } from "@playwright/test";

async function yellowPixels(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const canvas = document.querySelector(`${sel} canvas`) as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let n = 0;
    for (let i = 0; i < data.length; i += 16) {
      if (data[i] > 200 && data[i + 1] > 180 && data[i + 2] < 120) n++;
    }
    return n;
  }, selector);
}

test("arena minimap clears collected rings and never draws an idle guide arrow", async ({ page }) => {
  test.slow();
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => {
    const g = window.__game!;
    g.startTrack("custom:tabletop-brawl");
    g.pause(true);
  });
  await page.waitForLoadState("networkidle");
  const before = await yellowPixels(page, "#level-hud");
  const first = await page.evaluate(() => {
    const t = window.__game!.track("custom:tabletop-brawl");
    return t.collectibles[0];
  });
  await page.evaluate((p) => {
    const g = window.__game!;
    g.place({ x: p.x, y: 2.1, z: p.z }, 0);
    g.pause(false);
    g.advanceFrames(5, 1, {});
    g.pause(true);
  }, first);
  const after = await yellowPixels(page, "#level-hud");
  expect(after).toBeLessThan(before);
  await expect(page.locator("#hud-guide")).toBeHidden();
  // Allow the old 15-second idle threshold to elapse.
  await page.evaluate(() => {
    const g = window.__game!;
    g.pause(false);
    g.advanceFrames(130, 8, {});
    g.pause(true);
  });
  await expect(page.locator("#hud-guide, #hud-guide-arrow")).toHaveCount(0);
});
