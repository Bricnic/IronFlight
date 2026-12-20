import { test, expect } from "@playwright/test";
import { LEVEL_COLLECTIONS } from "../src/level-collections";

test.slow();

test("N and P step through unlocked levels in collection order", async ({ page }) => {
  // Full lineup switches, forward then backward, with wraparound.
  test.setTimeout(960000);
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  const trackId = () =>
    page.evaluate(() => window.__game!.snapshot().run?.trackId);
  // Fresh profile: first 2 tracks of every collection, in collection order.
  const unlocked = LEVEL_COLLECTIONS.flatMap((c) => c.trackIds.slice(0, 2));
  expect(unlocked.length).toBeGreaterThan(0);
  await page.evaluate(() => {
    const g = window.__game!;
    g.pause(true);
    g.startTrack("triple-loop");
  });
  await expect.poll(trackId, { timeout: 15000 }).toBe("triple-loop");
  // N from Stunt 01 crosses into Stunt 02, then Industrial 01 (locked
  // ring-chase is skipped).
  await page.keyboard.press("n");
  await expect.poll(trackId, { timeout: 15000 }).toBe("custom:fairground");
  await page.keyboard.press("n");
  await expect.poll(trackId, { timeout: 15000 }).toBe("foundry-run");
  await page.keyboard.press("p");
  await expect.poll(trackId, { timeout: 15000 }).toBe("custom:fairground");
  await page.keyboard.press("p");
  await expect.poll(trackId, { timeout: 15000 }).toBe("triple-loop");
  // Full forward loop from the start, then backward, with wraparound.
  await page.evaluate(() => {
    window.__game!.startTrack("custom:birthday-cake-circuit");
  });
  await expect.poll(trackId, { timeout: 15000 }).toBe(
    "custom:birthday-cake-circuit",
  );
  for (const id of [...unlocked.slice(1), unlocked[0]]) {
    await page.keyboard.press("n");
    await expect.poll(trackId, { timeout: 15000 }).toBe(id);
  }
  for (const id of [
    unlocked.at(-1),
    ...unlocked.slice(1, -1).reverse(),
    unlocked[0],
  ]) {
    await page.keyboard.press("p");
    await expect.poll(trackId, { timeout: 15000 }).toBe(id);
  }
});

test("C opens the vehicle select screen", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.keyboard.press("c");
  await expect(
    page.getByRole("heading", { name: "Choose your vehicle.", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("l");
  await expect(
    page.getByRole("heading", { name: "Choose your collection.", exact: true }),
  ).toBeVisible();
});

test("L returns to the current track's collection from an active run", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => {
    const g = window.__game!;
    g.pause(true);
    g.startTrack("foundry-run");
  });
  await expect(page.locator("#level-select")).toBeHidden();
  await page.keyboard.press("l");
  await expect(page.locator("#level-select")).toBeVisible();
  await expect(page.locator("#collection-title")).toHaveText(
    "Industrial Mayhem",
  );
  await expect(
    page.locator('[data-track="foundry-run"] .track-play'),
  ).toBeFocused();
});

for (const control of ["L", "Select level"] as const) {
  test(`${control} backs out of an open collection to the grid`, async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => {
      const g = window.__game!;
      g.pause(true);
      g.startTrack("foundry-run");
    });
    const select = () => control === "L"
      ? page.keyboard.press("l")
      : page.locator("#level-select-button").click();

    await select();
    await expect(page.locator(".collection-tracks")).toBeVisible();
    await expect(page.locator("#collection-title")).toHaveText("Industrial Mayhem");

    await select();
    await expect(page.locator(".collection-grid")).toBeVisible();
    await expect(page.locator(".collection-tracks")).toBeHidden();
    await expect(page.getByRole("button", { name: "Open Industrial Mayhem" })).toBeFocused();

    await select();
    await expect(page.locator(".collection-grid")).toBeVisible();
  });
}
