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
  await page.locator("#editor-preview").click();
  const preview = await probe();
  expect(preview.solids.some((s) => s.id === trigger)).toBe(false);
  const barrel = preview.prefabs.find((o) => o.id === p.id)!;
  expect(barrel.max[0] - barrel.min[0]).toBeLessThan(5);
  await field("invisible").check();
  expect((await probe()).prefabs.some((o) => o.id === p.id)).toBe(false);
});
