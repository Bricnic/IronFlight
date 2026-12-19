import { test, expect } from "@playwright/test";

test.slow();

test("settings from a course returns to pause and resumes progress", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("iron-flight-settings-v1", JSON.stringify({ video: "low" }));
  });
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game!.startTrack("foundry-run"));
  await page.evaluate(() => window.__game!.advanceFrames(120, 1, { throttle: 1 }));
  await page.evaluate(() => window.__game!.advanceFrames(180, 1, { brake: 1 }));
  const before = await page.evaluate(() => {
    const s = window.__game!.snapshot();
    return {
      elapsed: s.run!.elapsed,
      status: s.run!.status,
      checkpoint: s.run!.checkpoint,
      x: s.position.x,
      z: s.position.z,
    };
  });
  expect(before.status).toBe("running");
  expect(before.elapsed).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.locator("#settings-screen:modal")).toBeVisible();
  const frozen = await page.evaluate(() => window.__game!.snapshot().run);
  await page.locator('[data-lives="4"] button').click();
  await expect(page.locator("#settings-notice")).toContainText("4 lives when you restart");
  await expect(page.locator("#settings-notice")).toBeInViewport();
  await page.keyboard.press("l");
  await page.keyboard.press("c");
  await page.keyboard.press("r");
  await expect(page.locator("#settings-screen:modal")).toBeVisible();
  expect(await page.evaluate(() => window.__game!.snapshot().run)).toEqual(frozen);
  await page.locator("#settings-back").click();
  await expect(page.locator("#pause-menu")).toBeVisible();
  await page.locator("#pause-resume").click();
  await expect(page.locator("#pause-menu")).toBeHidden();
  // Freeze immediately: the live loop coasts the car once resumed.
  await page.evaluate(() => window.__game!.pause(true));
  const after = await page.evaluate(() => {
    const s = window.__game!.snapshot();
    return {
      elapsed: s.run!.elapsed,
      status: s.run!.status,
      checkpoint: s.run!.checkpoint,
      x: s.position.x,
      z: s.position.z,
    };
  });
  expect(after.status).toBe("running");
  expect(await page.evaluate(() => window.__game!.snapshot().run!.lives)).toBe(1);
  await page.keyboard.press("r");
  expect(await page.evaluate(() => window.__game!.snapshot().run!.lives)).toBe(4);
  expect(after.checkpoint).toBe(before.checkpoint);
  expect(after.elapsed).toBeGreaterThanOrEqual(before.elapsed);
  expect(after.x).toBeCloseTo(before.x, -1);
  expect(after.z).toBeCloseTo(before.z, -1);
});

test("in-level settings preserve current weather until a new roll and Escape backs out one dialog at a time", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("iron-flight-settings-v1", JSON.stringify({ video: "low" }));
  });
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.locator("#settings-button").click();
  await expect(page.locator("#settings-screen")).toBeVisible();
  await expect(page.locator("#settings-screen:modal")).toHaveCount(0);
  await page.locator("#settings-back").click();
  await page.evaluate(() => window.__game!.startTrack("foundry-run"));
  await page.locator("#settings-button").click();
  const modal = page.locator("#settings-screen:modal");
  await expect(modal).toBeVisible();
  await expect(page.locator("#settings-back")).toBeFocused();
  const weather = () => page.evaluate(() => window.__game!.stats().weather);
  await page.locator('[data-weather="rain"] button').click();
  expect(await weather()).toEqual({ night: false, rain: true });
  await page.locator('[data-weather="randomize"] button').click();
  await expect(page.locator("#settings-notice")).toContainText("randomize when you restart");
  expect(await weather()).toEqual({ night: false, rain: true });
  await page.locator("#reset-progress").click();
  await expect(page.locator("#reset-progress-dialog:modal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#reset-progress-dialog")).toBeHidden();
  await expect(modal).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#pause-menu")).toBeVisible();
  await expect(modal).toHaveCount(0);
  expect(await weather()).toEqual({ night: false, rain: true });
  await page.evaluate(() => { Math.random = () => 0.1; });
  await page.locator("#pause-reset").click();
  expect(await weather()).toEqual({ night: true, rain: true });
});
