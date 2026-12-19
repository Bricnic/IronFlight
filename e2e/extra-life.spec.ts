import { test, expect } from "@playwright/test";

test("collecting the gold gift celebrates once and leaves the next level's lives alone", async ({
  page,
}) => {
  test.slow();
  await page.addInitScript(() => {
    localStorage.setItem(
      "iron-flight-settings-v1",
      JSON.stringify({ video: "low", lives: 1 }),
    );
  });
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => {
    const g = window.__game!;
    g.startTrack("custom:pyramid-panic");
    g.pause(true);
    g.place({ x: -37.1, y: 2, z: 87 }, -Math.PI / 2);
    g.advanceFrames(20, 1, {});
  });
  const banner = page.locator("#checkpoint-banner strong");
  await expect(banner).toBeVisible();
  await expect(banner).toHaveText("Extra life!");
  await expect(page.locator("#hud-lives")).toHaveText("2");
  await expect(page.locator("#confetti")).toBeVisible();
  await expect(page.locator("#gift-count")).toContainText("0 / 5");
  await page.evaluate(() => window.__game!.advanceFrames(160, 1, {}));
  await expect(banner).toBeHidden();
  await expect(page.locator("#hud-lives")).toHaveText("2");
  await page.evaluate(() => window.__game!.startTrack("foundry-run"));
  await expect(page.locator("#hud-lives")).toHaveText("1");
});
