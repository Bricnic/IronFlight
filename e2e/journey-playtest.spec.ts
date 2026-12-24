import { expect, test } from "@playwright/test";
for (const [world, level] of [
  ["paperbound-seas", "First Edition"],
  ["thunderfoot-valley", "Puddle Jumper"],
  ["midnight-switchyard", "Last Departure"],
]) {
  test(
    "open and drive " + world + " from the level editor",
    async ({ page }) => {
      await page.goto("/");
      await page.waitForFunction(() => !!window.__game);
      await page.getByRole("button", { name: "Level editor" }).click();
      const id = "official/" + world + "/" + level;
      await page.locator("#editor-levels").selectOption(id);
      await expect(page.locator("#editor-status")).toContainText(
        "Opened " + id,
        { timeout: 30000 },
      );
      await page.locator("#editor-playtest").click();
      await expect(page.locator("#run-progress")).toBeVisible({
        timeout: 30000,
      });
      await page.keyboard.down("ArrowUp");
      await expect(page.locator("#level-editor")).toBeHidden();
      await page.keyboard.up("ArrowUp");
    },
  );
}
