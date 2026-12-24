import { test, expect } from "@playwright/test";

test("the target stays visible above a keyboard and after a typo", async ({ page }) => {
  await page.goto("/play");
  const username = page.getByPlaceholder("Your name");
  await username.fill("Sora");
  await page.getByRole("checkbox", { name: /10-key flick/ }).check();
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
  const meaning = page.locator(".game-definition");
  await expect(meaning).toBeVisible();
  await expect.poll(() => meaning.evaluate(el =>
    el.getBoundingClientRect().bottom <= window.visualViewport!.height)).toBe(true);
  await page.keyboard.press("Backspace");
  for (let i = 1; i <= 4; i++) {
    await page.keyboard.insertText((await cells.allTextContents()).join("").replaceAll("␣", " "));
    await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", String(i));
    await checkPrompt();
  }
});

test("word definitions can be hidden across visits", async ({ page }) => {
  await page.goto("/play", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Open settings" }).tap();
  const toggle = page.getByRole("switch", { name: /Word definitions/ });
  await expect(toggle).toBeChecked();
  await toggle.tap();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Open settings" }).tap();
  await expect(toggle).not.toBeChecked();
  await page.getByRole("dialog").getByRole("button", { name: "Close settings" }).tap();
  await page.getByPlaceholder("Your name").fill("Sora");
  await page.getByRole("checkbox", { name: /10-key flick/ }).check();
  await page.getByRole("button", { name: /start 60-kana sprint/i }).tap();
  await expect(page.locator("[data-kana-cell]").first()).toBeVisible();
  await expect(page.locator(".game-definition")).toHaveCount(0);
});
