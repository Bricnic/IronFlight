import { test, expect } from "@playwright/test";
test("Advanced keeps triggers and resizable hurtboxes out of Preview", async ({
  page,
}) => {
  test.slow();
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Level editor", exact: true }).click();
  await page.locator("#editor-name").fill("Mines triggers test");
  await page.locator("#editor-new").click();
  const field = (key: string) =>
    page.locator('#editor-props [data-prop="' + key + '"]');
  const state = () =>
    page.evaluate(() => window.__game!.editor().selectedObject!);
  const probe = () => page.evaluate(() => window.__game!.inspectPreview());
  const summary = page.locator("#editor-props details.advanced summary");
  await page.locator("#editor-solid-kind").selectOption("trigger");
  await page.locator("#editor-add-solid").click();
  await expect(field("script")).toBeHidden();
  await summary.click();
  await expect(field("invisible")).toBeChecked();
  await expect(field("enableHitbox")).not.toBeChecked();
  await expect(field("cameraCollision")).not.toBeChecked();
  await field("cameraCollision").check();
  expect(await state()).toMatchObject({
    cameraCollision: true,
    enableHitbox: false,
  });
  await field("script").selectOption("nightmare.ts");
  expect((await state()).script).toBe("nightmare.ts");
  const trigger = (await state()).id;
  expect((await probe()).solids.some((s) => s.id === trigger)).toBe(true);
  await page.locator("#editor-prefab-search").fill("nitro-barrel");
  await page
    .locator('#editor-prefab-picker button[data-kind="nitro-barrel"]')
    .click();
  await page.locator("#editor-add-prefab").click();
  await summary.click();
  await expect(field("cameraCollision")).toHaveCount(0);
  await field("enableHurtbox").uncheck();
  await field("enableHitbox").uncheck();
  await field("showHurtbox").check();
  await field("hurtW").fill("24");
  await field("hurtW").dispatchEvent("change");
  const p = await state();
  expect(p).toMatchObject({
    hurtW: 24,
    enableHitbox: false,
    enableHurtbox: false,
    showHurtbox: true,
  });
  const model = (await probe()).prefabs.find((o) => o.id === p.id)!;
  expect(model.max[0] - model.min[0]).toBeCloseTo(24);
  // Pull one outer corner on the top face. The opposite corner and the
  // physical barrel must not move when just the wireframe box is edited.
  for (const [key, value] of Object.entries({
    x: 0,
    y: 14,
    z: 0,
    hurtD: 12,
    hurtH: 5,
  })) {
    await field(key).fill(String(value));
    await field(key).dispatchEvent("change");
  }
  await page.locator("#editor-tool-resize").click();
  await page.locator("#editor-frame-selection").click();
  const [start, end] = await page.evaluate(() =>
    [0, 2].map((d) =>
      window.__game!.editorProject({ x: 11.6 + d, y: 19, z: 5.7 + d }),
    ),
  );
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 5 });
  await page.mouse.up();
  const resized = await state();
  expect(resized.hurtW).toBeCloseTo(26, 0);
  expect(resized.hurtD).toBeCloseTo(14, 0);
  expect(Number(resized.hurtX) - Number(resized.hurtW) / 2).toBeCloseTo(-12, 1);
  expect(resized.x).toBe(0);
  expect(resized.resizeScale ?? 1).toBe(1);
  await page.locator("#editor-undo").click();
  expect((await state()).hurtW).toBe(24);
  await page.locator("#editor-preview").click();
  const preview = await probe();
  expect(preview.solids.some((s) => s.id === trigger)).toBe(false);
  const barrel = preview.prefabs.find((o) => o.id === p.id)!;
  expect(barrel.max[0] - barrel.min[0]).toBeLessThan(5);
  await field("invisible").check();
  expect((await probe()).prefabs.some((o) => o.id === p.id)).toBe(false);
});

test("Paint lays a row of copied planks with one drag and one undo", async ({
  page,
}) => {
  test.slow();
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Level editor", exact: true }).click();
  await page.locator("#editor-name").fill("Plank paint");
  await page.locator("#editor-new").click();
  const paint = page.locator("#editor-tool-paint");
  await expect(paint).toBeDisabled();
  await page.locator("#editor-prefab-search").fill("rickety-plank");
  await page
    .locator('#editor-prefab-picker button[data-kind="rickety-plank"]')
    .click();
  await page.locator("#editor-add-prefab").click();
  await page.locator("#editor-copy").click();
  await paint.click();
  const [a, b] = await page.evaluate(() => {
    const game = window.__game!;
    const p = game.editor().selectedObject!;
    return [0, 15].map((d) =>
      game.editorProject({
        x: Number(p.x) + d,
        y: Number(p.y ?? 0),
        z: Number(p.z),
      }),
    );
  });
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 3 });
  await page.mouse.move(a.x, a.y);
  await page.mouse.up();
  const count = () => page.evaluate(() => window.__game!.editor().prefabs);
  expect(await count()).toBe(4);
  await page.locator("#editor-undo").click();
  expect(await count()).toBe(1);
});

test("Magic portals default off, save the toggle and link the editor to a named exit or random", async ({
  page,
}) => {
  test.slow();
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.keyboard.press("Backquote");
  const toggle = page.getByRole("checkbox", { name: "Magic portals" });
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await page.reload();
  await page.waitForFunction(() => !!window.__game);
  await page.keyboard.press("Backquote");
  await expect(toggle).toBeChecked();
  await page.getByRole("button", { name: "Reset tuning", exact: true }).click();
  await expect(toggle).not.toBeChecked();
  await page.keyboard.press("Backquote");
  await page.getByRole("button", { name: "Level editor", exact: true }).click();
  await page.locator("#editor-name").fill("Portal links");
  await page.locator("#editor-new").click();
  const add = async (kind: string) => {
    await page.locator("#editor-prefab-search").fill(kind);
    await page
      .locator('#editor-prefab-picker button[data-kind="' + kind + '"]')
      .click();
    await page.locator("#editor-add-prefab").click();
  };
  await add("magic-portal-exit");
  const name = page.locator('#editor-props [data-prop="name"]');
  await name.fill("Gate A");
  await name.dispatchEvent("change");
  await add("magic-portal");
  const dest = page.getByRole("combobox", { name: "Portal destination" });
  await expect(dest).toHaveValue("random");
  await dest.selectOption("Gate A");
  const selected = () =>
    page.evaluate(() => window.__game!.editor().selectedObject!.destination);
  expect(await selected()).toBe("Gate A");
  await dest.selectOption("random");
  expect(await selected()).toBe("random");
});
