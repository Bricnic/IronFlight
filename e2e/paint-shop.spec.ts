import { test, expect } from "@playwright/test";

test.slow();

test("paint shop sprays, fills, saves, and the garage offers the finish", async ({ page }, info) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await expect(page.locator("#vehicle-select")).toBeVisible();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  await expect(page.locator("#paint-shop")).toBeVisible();
  const box = (await page.locator("#paint-canvas").boundingBox())!;
  // Spray a stroke across the car.
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 12 });
  await page.mouse.up();
  // Bucket-fill whatever is under the center.
  await page.locator('[data-tool="bucket"]').click();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.45);
  await page.screenshot({ path: info.outputPath("paint-shop.png") });
  await page.locator("#paint-name").fill("E2E Flames");
  await page.locator("#paint-save").click();
  await expect(page.locator("#paint-status")).toContainText("Saved");
  await expect(page.locator("#paint-confirm")).toBeVisible();
  await expect(page.locator("#paint-confirm h2")).toHaveText("Use Monster Truck?");
  await page.locator("#paint-confirm-cancel").click();
  await expect(page.locator("#paint-confirm")).toBeHidden();
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("iron-flight-customizations-v1")!),
  );
  const customs = stored["monster-truck"].customs;
  expect(customs.map((c: { name: string }) => c.name)).toContain("E2E Flames");
  expect(customs[0].dabs.length).toBeGreaterThan(0);
  expect(customs[0].fills.length).toBe(1);
  expect(stored["monster-truck"].active).toBe(customs[0].id);
  // Garage offers default + the saved finish; picking applies it.
  await page.locator("#paint-back").click();
  await expect(page.locator("#vehicle-select")).toBeVisible();
  // Garage focuses the vehicle returning from the paint shop.
  const focused = await page.evaluate(
    () => document.activeElement?.closest("[data-vehicle]")?.getAttribute("data-vehicle"),
  );
  expect(focused).toBe("monster-truck");
  const row = page.locator('[data-vehicle="monster-truck"] .finish-row');
  await expect(row).toContainText("E2E Flames");
  await row.getByRole("button", { name: "Default finish" }).click();
  const active = await page.evaluate(() => {
    const raw = localStorage.getItem("iron-flight-customizations-v1") as string;
    const all = JSON.parse(raw) as Record<string, { active: string }>;
    return all["monster-truck"].active;
  });
  expect(active).toBe("default");
});

test("Save keeps the finish across reloads when local storage is full", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  await page.locator("#paint-canvas").click();
  await page.locator("#paint-name").fill("Flames");
  await page.evaluate(() => {
    // Leave too little room even for the "Use now" vehicle selection.
    for (let size = 2 ** 22; size >= 1; size = Math.floor(size / 2)) {
      try {
        localStorage.setItem(`filler-${size}`, "x".repeat(size));
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "QuotaExceededError")) throw error;
      }
    }
  });
  await page.locator("#paint-save").click();
  await expect(page.locator("#paint-confirm")).toBeVisible();
  await page.locator("#paint-confirm-ok").click();
  await expect(page.locator("#level-select")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await expect(page.locator('[data-vehicle="monster-truck"] .finish-row .selected')).toHaveText("Flames");
  const paint = await page.evaluate(() => {
    window.__game!.startTrack("foundry-run");
    return window.__game!.truckPaint();
  });
  expect(paint.dabs).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("a failed save preserves the name and unsaved paint for retry", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  await page.locator("#paint-canvas").click();
  await page.locator("#paint-name").fill("Retry");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key !== "iron-flight-customizations-v1") return original.call(this, key, value);
      Storage.prototype.setItem = original;
      throw new DOMException("Storage disabled", "SecurityError");
    };
  });
  await page.locator("#paint-save").click();
  await expect(page.locator("#paint-status")).toContainText("Could not save");
  await expect(page.locator("#paint-name")).toHaveValue("Retry");
  await page.locator("#paint-back").click();
  await expect(page.locator("#paint-confirm h2")).toHaveText("Unsaved paint");
  await page.locator("#paint-confirm-cancel").click();
  await page.locator("#paint-save").click();
  await expect(page.locator("#paint-status")).toContainText("Saved “Retry”");
});

test("the active finish paints the in-game truck", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "iron-flight-customizations-v1",
      JSON.stringify({
        "monster-truck": {
          active: "seed1",
          customs: [
            {
              id: "seed1",
              name: "Seed",
              createdAt: 1,
              fills: [{ part: "hood", from: 0, to: 16711680, tolerance: 1 }],
              dabs: [
                { part: "hood", at: [0, 1, 0], normal: [0, 1, 0], color: 65280, size: 0.2 },
                { part: "hood", at: [0.5, 1, 0], normal: [0, 1, 0], color: 65280, size: 0.2 },
              ],
            },
          ],
        },
      }),
    );
  });
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game!.startTrack("foundry-run"));
  await page.evaluate(() => window.__game!.advanceFrames(3, 1, {}));
  const paint = await page.evaluate(() => window.__game!.truckPaint());
  expect(paint.dabs).toBe(2);
  expect(paint.fills).toBeGreaterThan(0);
});

test("save offers to use the vehicle now", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  await page.locator("#paint-name").fill("Driver");
  await page.locator("#paint-save").click();
  const card = page.locator(".paint-confirm-card");
  await expect(card).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const bounds = await card.boundingBox();
  expect(bounds!.width).toBeGreaterThanOrEqual(390);
  expect(bounds!.height).toBeGreaterThanOrEqual(250);
  for (const label of ["Use now", "Stay here"]) {
    const button = card.getByRole("button", { name: label });
    const size = await button.boundingBox();
    expect(size!.width).toBeGreaterThanOrEqual(140);
    expect(size!.height).toBeGreaterThanOrEqual(60);
  }
  await page.setViewportSize({ width: 320, height: 480 });
  await expect(card).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#paint-confirm-cancel")).toBeInViewport({ ratio: 1 });
  await page.locator("#paint-confirm-ok").click();
  await expect(page.locator("#level-select")).toBeVisible();
  const picked = await page.evaluate(() => localStorage.getItem("vehicle"));
  expect(picked).toBe("monster-truck");
});

test("dropper picks the color under the cursor", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  const box = (await page.locator("#paint-canvas").boundingBox())!;
  const dot = { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5 };
  await page.mouse.move(dot.x, dot.y);
  await page.mouse.down();
  await page.mouse.move(dot.x + 2, dot.y + 2, { steps: 2 });
  await page.mouse.up();
  await page.locator("#paint-color").fill("#0000ff");
  await page.locator('[data-tool="dropper"]').click();
  await page.mouse.click(dot.x, dot.y);
  await expect(page.locator("#paint-color")).toHaveValue("#ff2d2d");
});

test("color wheel picks hues by angle", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  const box = (await page.locator("#paint-wheel").boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const read = () =>
    page.evaluate(() => (document.getElementById("paint-color") as HTMLInputElement).value);
  await page.mouse.click(cx + 64, cy);
  const east = await read();
  expect(east.slice(1, 3)).toBe("ff");
  expect(parseInt(east.slice(3, 5), 16)).toBeLessThanOrEqual(16);
  expect(parseInt(east.slice(5, 7), 16)).toBeLessThanOrEqual(16);
  await page.mouse.click(cx - 64, cy);
  const west = await read();
  expect(parseInt(west.slice(1, 3), 16)).toBeLessThanOrEqual(16);
  expect(parseInt(west.slice(3, 5), 16)).toBeGreaterThanOrEqual(240);
  expect(parseInt(west.slice(5, 7), 16)).toBeGreaterThanOrEqual(240);
});

test("leaving with unsaved paint warns first", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  const box = (await page.locator("#paint-canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5, { steps: 4 });
  await page.mouse.up();
  await page.locator("#paint-back").click();
  await expect(page.locator("#paint-confirm")).toBeVisible();
  await expect(page.locator("#paint-confirm h2")).toHaveText("Unsaved paint");
  await page.locator("#paint-confirm-cancel").click();
  await expect(page.locator("#paint-shop")).toBeVisible();
  await page.locator("#paint-back").click();
  await page.locator("#paint-confirm-ok").click();
  await expect(page.locator("#vehicle-select")).toBeVisible();
});

test("c and l shortcuts stay inside the paint shop", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  await expect(page.locator("#paint-shop")).toBeVisible();
  await page.keyboard.press("c");
  await page.keyboard.press("l");
  await expect(page.locator("#paint-shop")).toBeVisible();
  await expect(page.locator("#vehicle-select")).toBeHidden();
  await expect(page.locator("#level-select")).toBeHidden();
});

test("undo and reset restore the factory finish", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Select vehicle" }).click();
  await page.locator('[data-vehicle="monster-truck"] [data-paint-shop]').click();
  const box = (await page.locator("#paint-canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5, { steps: 6 });
  await page.mouse.up();
  await page.locator("#paint-undo").click();
  await page.locator("#paint-reset").click();
  await expect(page.locator("#paint-status")).toContainText("Factory finish");
  await page.locator("#paint-name").fill("Blank");
  await page.locator("#paint-save").click();
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("iron-flight-customizations-v1")!)["monster-truck"].customs,
  );
  const blank = stored.find((c: { name: string }) => c.name === "Blank");
  expect(blank.dabs).toEqual([]);
  expect(blank.fills).toEqual([]);
});
