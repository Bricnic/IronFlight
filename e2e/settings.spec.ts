import { test, expect } from "@playwright/test";

test.slow();

test("settings page toggles video quality live", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  const video = () => page.evaluate(() => window.__game!.stats().video);
  await expect.poll(video, { timeout: 15000 }).toMatchObject({
    tier: "high",
    pixelRatio: 1,
    shadows: true,
    far: 650,
    fogScale: 1,
  });
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.locator("#settings-screen")).toBeVisible();
  await page.locator('[data-video="low"] button').click();
  await expect.poll(video, { timeout: 15000 }).toMatchObject({
    tier: "low",
    pixelRatio: 0.6,
    shadows: false,
    far: 350,
    fogScale: 0.6,
    simpleMaterials: true,
  });
  await page.locator('[data-video="medium"] button').click();
  await expect.poll(video, { timeout: 15000 }).toMatchObject({
    tier: "medium",
    pixelRatio: 1,
    shadows: true,
    far: 500,
    fogScale: 0.8,
  });
  await page.locator('[data-video="high"] button').click();
  await expect.poll(video, { timeout: 15000 }).toMatchObject({
    tier: "high",
    shadows: true,
    far: 650,
    fogScale: 1,
  });
  const stored = await page.evaluate(() =>
    localStorage.getItem("iron-flight-settings-v1"),
  );
  expect(JSON.parse(stored!)).toEqual({ video: "high", night: false, rain: false, randomizeAtmosphere: false, showObjectHelp: false, input: "keyboard", lives: 1 });
  await page.locator("#settings-back").click();
  await expect(page.locator("#settings-screen")).toBeHidden();
});

test("video tier persists across reload", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.locator('[data-video="low"] button').click();
  await expect
    .poll(() => page.evaluate(() => window.__game!.stats().video.tier), {
      timeout: 15000,
    })
    .toBe("low");
  await page.reload();
  await page.waitForFunction(() => !!window.__game);
  await expect
    .poll(() => page.evaluate(() => window.__game!.stats().video), {
      timeout: 15000,
    })
    .toMatchObject({ tier: "low", shadows: false, far: 350, simpleMaterials: true });
});

test("weather toggles flip badges, stats and storage", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  const weather = () => page.evaluate(() => window.__game!.stats().weather);
  await expect.poll(weather, { timeout: 15000 }).toEqual({ night: false, rain: false });
  await expect(page.locator("#weather-night")).toBeHidden();
  await expect(page.locator("#weather-rain")).toBeHidden();
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.locator("#settings-screen")).toBeVisible();
  await page.locator('[data-weather="night"] button').click();
  await expect.poll(weather, { timeout: 15000 }).toEqual({ night: true, rain: false });
  await page.locator('[data-weather="rain"] button').click();
  await expect.poll(weather, { timeout: 15000 }).toEqual({ night: true, rain: true });
  await page.locator("#settings-back").click();
  await expect(page.locator("#weather-night")).toBeVisible();
  await expect(page.locator("#weather-rain")).toBeVisible();
  const stored = await page.evaluate(() =>
    localStorage.getItem("iron-flight-settings-v1"),
  );
  expect(JSON.parse(stored!)).toMatchObject({ night: true, rain: true });
  await page.reload();
  await page.waitForFunction(() => !!window.__game);
  await expect.poll(weather, { timeout: 15000 }).toEqual({ night: true, rain: true });
  await expect(page.locator("#weather-night")).toBeVisible();
  await expect(page.locator("#weather-rain")).toBeVisible();
});

test("input device cards switch and persist the driving input", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.locator("#settings-screen")).toBeVisible();
  await expect(page.locator('[data-input="keyboard"]')).toHaveClass(/selected/);
  await expect(page.locator("#input-status")).toContainText("none detected");
  await page.locator('[data-input="controller"] button').click();
  await expect(page.locator('[data-input="controller"]')).toHaveClass(/selected/);
  await expect(page.locator('[data-input="keyboard"]')).not.toHaveClass(/selected/);
  const stored = await page.evaluate(() =>
    localStorage.getItem("iron-flight-settings-v1"),
  );
  expect(JSON.parse(stored!)).toMatchObject({ input: "controller" });
  await page.reload();
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.locator('[data-input="controller"]')).toHaveClass(/selected/);
});

test("lives cards switch and persist retries per run", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.locator("#settings-screen")).toBeVisible();
  await expect(page.locator('[data-lives="1"]')).toHaveClass(/selected/);
  await page.locator('[data-lives="3"] button').click();
  await expect(page.locator('[data-lives="3"]')).toHaveClass(/selected/);
  await expect(page.locator('[data-lives="1"]')).not.toHaveClass(/selected/);
  const stored = await page.evaluate(() =>
    localStorage.getItem("iron-flight-settings-v1"),
  );
  expect(JSON.parse(stored!)).toMatchObject({ lives: 3 });
  await page.reload();
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.locator('[data-lives="3"]')).toHaveClass(/selected/);
});

test("randomize atmosphere grays out manual toggles and rerolls on retry", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  const weather = () => page.evaluate(() => window.__game!.stats().weather);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.locator('[data-weather="night"] button').click();
  await expect(page.locator('[data-weather="night"]')).toHaveClass(/selected/);
  await page.locator('[data-weather="randomize"] button').click();
  await expect(page.locator('[data-weather="randomize"]')).toHaveClass(/selected/);
  for (const flag of ["night", "rain"]) {
    await expect(page.locator(`[data-weather="${flag}"]`)).toHaveClass(/disabled/);
    await expect(page.locator(`[data-weather="${flag}"]`)).not.toHaveClass(/selected/);
    await expect(page.locator(`[data-weather="${flag}"] button`)).toBeDisabled();
  }
  const stored = await page.evaluate(() =>
    localStorage.getItem("iron-flight-settings-v1"),
  );
  expect(JSON.parse(stored!)).toMatchObject({
    night: false,
    rain: false,
    randomizeAtmosphere: true,
  });
  await page.locator("#settings-back").click();
  await page.evaluate(() => {
    Math.random = () => 0.1;
  });
  await page.evaluate(() => window.__game!.startTrack("foundry-run"));
  await expect.poll(weather, { timeout: 15000 }).toEqual({ night: true, rain: true });
  await expect(page.locator("#weather-night")).toBeVisible();
  await expect(page.locator("#weather-rain")).toBeVisible();
  await page.evaluate(() => {
    Math.random = () => 0.9;
  });
  await page.keyboard.press("r");
  await expect.poll(weather, { timeout: 15000 }).toEqual({ night: false, rain: false });
  await expect(page.locator("#weather-night")).toBeHidden();
  await expect(page.locator("#weather-rain")).toBeHidden();
  await page.getByRole("button", { name: "Settings" }).click();
  await page.locator('[data-weather="randomize"] button').click();
  await expect(page.locator('[data-weather="randomize"]')).not.toHaveClass(/selected/);
  for (const flag of ["night", "rain"]) {
    await expect(page.locator(`[data-weather="${flag}"]`)).not.toHaveClass(/disabled/);
    await expect(page.locator(`[data-weather="${flag}"] button`)).toBeEnabled();
  }
});
