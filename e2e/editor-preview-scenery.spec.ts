import { test, expect } from "@playwright/test";

for (const [level, ids] of [
  [
    "egyptian-empire/Pyramid Panic",
    ["coffin-1", "coffin--1", "tomb-panel-1", "prize-teeth-1", "prize-teeth-2"],
  ],
  ["winter-wonderland/Tinsel Town", ["snow-house-1", "snow-house-2"]],
] as const) {
  test(`preview draws saved scenery in ${level}`, async ({ page }) => {
    test.slow();
    await page.goto("/");
    await page.waitForFunction(() => !!window.__game);
    await page
      .getByRole("button", { name: "Level editor", exact: true })
      .click();
    await page.locator("#editor-levels").selectOption("official/" + level);
    await expect(page.locator("#editor-status")).toContainText("Opened");
    await page.locator("#editor-preview").click();
    const preview = await page.evaluate(() => window.__game!.inspectPreview());
    expect(preview.preview).toBe(true);
    for (const id of ids) {
      const items = preview.prefabs.filter((p) => p.id === id);
      expect(items, id).toHaveLength(1);
      expect(items[0].meshes).toBeGreaterThan(0);
      expect(items[0].max[1]).toBeGreaterThan(items[0].min[1]);
    }
  });
}

test("places a winter house in a blank level and previews it", async ({
  page,
}) => {
  test.slow();
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Level editor", exact: true }).click();
  await page.locator("#editor-name").fill("House test");
  await page.locator("#editor-new").click();
  await page.locator("#editor-prefab-search").fill("snow-house");
  await page
    .locator('#editor-prefab-picker button[data-kind="snow-house"]')
    .click();
  await page.locator("#editor-add-prefab").click();
  await page.locator("#editor-preview").click();
  const preview = await page.evaluate(() => window.__game!.inspectPreview());
  expect(preview.prefabs).toHaveLength(1);
  expect(preview.prefabs[0].id).toContain("snow-house");
  expect(preview.prefabs[0].meshes).toBeGreaterThan(1);
});
