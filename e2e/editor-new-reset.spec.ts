import { test, expect } from "@playwright/test";

test("New resets the level name and folder fields to a blank Untitled level", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForFunction(() => !!window.__game);
  await page.getByRole("button", { name: "Level editor", exact: true }).click();
  await page.locator("#editor-name").fill("e2e-new-reset-dirty");
  await page.locator("#editor-folder").fill("official");
  await page.locator("#editor-new").click();
  await expect(page.locator("#editor-name")).toHaveValue("Untitled");
  await expect(page.locator("#editor-folder")).toHaveValue("");
  await expect(page.locator("#editor-status")).toContainText("New level");
  // The blank store carries the reset name: saving persists Untitled at top level.
  try {
    await page.locator("#editor-save").click();
    await expect(page.locator("#editor-status")).toContainText("Saved Untitled");
    const saved = await page.evaluate(() =>
      window.__game!.customLevels.load("Untitled"),
    );
    expect(saved.name).toBe("Untitled");
  } finally {
    await page.evaluate(() =>
      window.__game!.customLevels.remove("Untitled").catch(() => {}),
    );
  }
});
