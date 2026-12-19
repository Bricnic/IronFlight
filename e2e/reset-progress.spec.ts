import { expect, test } from "@playwright/test";

test.slow();

test("reset needs confirmation and restores starter levels and cars across reloads", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => {
    const dream = "custom:sweet-celebrations-dream";
    const star = window.__game!.track(dream as never).goldStars![0];
    localStorage.setItem(
      "iron-flight-best-times-v1",
      JSON.stringify({
        version: 1,
        records: {
          "custom:birthday-cake-circuit:default": { time: 1, splits: [0.5] },
          [dream + ":default"]: 1,
          "triple-loop:hard": 1,
        },
      }),
    );
    localStorage.setItem(
      "iron-flight-gold-stars-v1",
      JSON.stringify({
        version: 1,
        banked: {
          [dream]: {
            [star.id]: {
              found: true,
              coords: { x: star.x, y: star.y, z: star.z },
            },
          },
        },
      }),
    );
    localStorage.setItem(
      "iron-flight-unlock-seen-v1",
      JSON.stringify(["custom:bouncy-house", "cake-cruiser"]),
    );
    localStorage.setItem("vehicle", "cake-cruiser");
    localStorage.setItem(
      "iron-flight-settings-v1",
      JSON.stringify({ video: "low", lives: 4 }),
    );
    localStorage.setItem("iron-flight-custom-level-v1:Test", '{"name":"Test"}');
    localStorage.setItem(
      "iron-flight-customizations-v1",
      '{"version":1,"vehicles":{}}',
    );
  });
  await page.reload();
  await page.waitForFunction(() => !!window.__game);
  const collection = page.locator('[data-collection="sweet-celebrations"]');
  const first = page.locator('[data-track="custom:birthday-cake-circuit"]');
  const third = page.locator('[data-track="custom:bouncy-house"] .track-play');
  const reward = page.locator('[data-vehicle="cake-cruiser"].vehicle-card');
  await expect(collection.locator(".collection-stars")).toContainText("1/");
  await collection.locator("button").click();
  await expect(first.locator(".best-medal")).toHaveText("GOLD");
  await expect(third).toBeEnabled();
  await page.locator("#vehicle-select-button").click();
  await expect(reward.locator(".play-word")).toContainText("DRIVE");
  await page.locator("#settings-button").click();
  const reset = page.locator("#reset-progress");
  const dialog = page.locator("#reset-progress-dialog");
  const saved = () => page.evaluate(() => ({ ...localStorage }));
  const before = await saved();
  await reset.click();
  await expect(dialog).toBeVisible();
  await expect(page.locator("#reset-progress-cancel")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(await saved()).toEqual(before);
  await reset.click();
  await page.locator("#reset-progress-confirm").click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("#lock-toast")).toHaveText("Progress reset.");
  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
      await page.waitForFunction(() => !!window.__game);
    }
    const after = await saved();
    for (const key of [
      "iron-flight-best-times-v1",
      "iron-flight-gold-stars-v1",
      "iron-flight-unlock-seen-v1",
    ])
      expect(after[key]).toBeUndefined();
    for (const key of [
      "iron-flight-settings-v1",
      "iron-flight-custom-level-v1:Test",
      "iron-flight-customizations-v1",
    ])
      expect(after[key]).toEqual(before[key]);
    expect(after.vehicle).toBe("monster-truck");
    await expect(collection.locator(".collection-gold")).toContainText("0/");
    await expect(collection.locator(".collection-stars")).toContainText("0/");
    await collection.locator("button").click();
    await expect(first.locator(".best-time")).toHaveText("NO TIME SET");
    await expect(first.locator(".best-medal")).toHaveText("UNRANKED");
    await expect(first.locator(".track-play")).toBeEnabled();
    await expect(third).toBeDisabled();
    await expect(page.locator(".track-card .star-lit")).toHaveCount(0);
    await page.locator("#vehicle-select-button").click();
    await expect(reward.locator(".play-word")).toHaveText("LOCKED");
    await expect(
      page.locator('.vehicle-card[data-vehicle="monster-truck"]'),
    ).toHaveClass(/selected/);
  }
});

test("cancel preserves the run and reset prevents its stars from returning", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "iron-flight-settings-v1",
      JSON.stringify({ video: "low" }),
    );
    localStorage.setItem("iron-flight-debug-allow-locked-content", "true");
  });
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  const stars = await page.evaluate(() => {
    const g = window.__game!;
    g.startTrack("foundry-run");
    g.pause(true);
    const { x, y, z } = g.track("foundry-run").goldStars![0];
    g.place({ x, y, z }, 0);
    g.advanceFrames(5, 1, { throttle: 1 });
    return g.snapshot().run!.stars;
  });
  expect(stars).toHaveLength(1);
  await page.locator("#settings-button").click();
  await page.locator("#reset-progress").click();
  await page.locator("#reset-progress-cancel").click();
  await expect(page.locator("#settings-screen")).toBeVisible();
  expect(
    await page.evaluate(() => window.__game!.snapshot().run!.stars),
  ).toEqual(stars);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("iron-flight-gold-stars-v1"),
    ),
  ).toBeTruthy();
  await page.locator("#reset-progress").click();
  await page.locator("#reset-progress-confirm").click();
  await expect(page.locator("#level-select")).toBeVisible();
  await page.evaluate(() => window.__game!.advanceFrames(10, 1, {}));
  expect(await page.evaluate(() => window.__game!.snapshot().run)).toBeFalsy();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("iron-flight-gold-stars-v1"),
    ),
  ).toBeNull();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("iron-flight-debug-allow-locked-content"),
    ),
  ).toBe("false");
});
