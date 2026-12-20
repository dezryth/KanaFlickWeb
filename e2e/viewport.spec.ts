import { test, expect } from "@playwright/test";

test("the target stays visible above a keyboard and after a typo", async ({ page }) => {
  await page.goto("/play");
  const username = page.getByPlaceholder("Your name");
  await username.fill("Sora");
  await page.getByRole("button", { name: /start 60-kana sprint/i }).first().tap();
  const cells = page.locator("[data-kana-cell]");
  await expect(cells.first()).toBeVisible();
  const target = await cells.allTextContents();
  // Safari keeps the layout viewport tall when the software keyboard opens.
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, "height", { value: 320 });
    viewport.dispatchEvent(new Event("resize"));
  });
  await expect(page.locator("body")).toHaveClass(/keyboard-open/);
  await page.keyboard.insertText("x");
  await expect(cells.first()).toHaveAttribute("data-state", "wrong");
  await expect(cells).toHaveText(target);
  const checkPrompt = () => expect.poll(() => cells.evaluateAll(nodes => nodes.every(node => {
    const rect = node.getBoundingClientRect();
    return rect.top >= 50 && rect.bottom <= window.visualViewport!.height;
  }))).toBe(true);
  await checkPrompt();
  await page.keyboard.press("Backspace");
  for (let i = 1; i <= 4; i++) {
    await page.keyboard.insertText((await cells.allTextContents()).join("").replaceAll("␣", " "));
    await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", String(i));
    await checkPrompt();
  }
});
