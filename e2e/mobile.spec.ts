import { expect, test } from "@playwright/test";
import {
  flickKey,
  isOnResultsPage,
  mockLeaderboard,
  readShareCode,
  readTarget,
  startSprint,
  typeCurrentWordWithKeyboard,
} from "./helpers";

test("mobile landing: no horizontal overflow, vertical demo flicks do not scroll", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Flick kana\.\s*Chase the sun\./ })).toBeVisible();

  const widths = await page.evaluate(() => {
    // Decorative absolutely-positioned art may extend past a clipped section;
    // what matters is that real content stays inside the viewport.
    const competeContent = [...document.querySelectorAll("#compete .site-container > *")].map((el) => Math.round(el.getBoundingClientRect().right));
    return {
      scroll: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      competeContentRight: Math.max(...competeContent),
    };
  });
  expect(widths.scroll).toBeLessThanOrEqual(widths.viewport + 1);
  expect(widths.competeContentRight).toBeLessThanOrEqual(widths.viewport);

  // The only interactive pad on the landing page is the clearly optional sandbox.
  await page.locator("#flick-pad").scrollIntoViewIfNeeded();
  await expect(page.getByText("Interactive demo", { exact: true })).toBeVisible();
  await flickKey(page, "ka", "left"); // き
  await flickKey(page, "ya", "right"); // よ
  await flickKey(page, "small", "tap"); // ょ
  await flickKey(page, "a", "up"); // う
  await expect(page.locator("#flick-pad output")).toHaveText("きょう");

  const key = page.locator('[data-flick-key="ka"]');
  await key.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(key).toHaveCSS("touch-action", "none");
  const session = await page.context().newCDPSession(page);
  const box = (await key.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const scroll = await page.evaluate(() => window.scrollY);
  for (const dy of [-45, 45]) {
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + dy }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }
  await expect(page.locator("#flick-pad output")).toHaveText("きょうくこ");
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await page.locator("#install").scrollIntoViewIfNeeded();
  const installOverflow = await page.evaluate(() => {
    const section = document.querySelector("#install");
    return section ? section.scrollWidth - section.clientWidth : 0;
  });
  expect(installOverflow).toBeLessThanOrEqual(1);
});

test("mobile 60-kana sprint: native keyboard only, synced results share", async ({
  page,
  context,
}) => {
  test.setTimeout(180_000);
  const board = await mockLeaderboard(context);
  await page.goto("/play?mode=ranked");
  await expect(page.getByRole("heading", { level: 1, name: /Sixty kana/i })).toBeVisible();
  await page.waitForTimeout(400);

  await expect(page.getByRole("button", { name: /start 60-kana sprint/i })).toBeDisabled();

  await startSprint(page, "Mika");

  // Starting a run focuses the capture field inside the tap: the native
  // iOS/Android keyboard opens and no in-page pad is rendered.
  await expect(page.locator("input[aria-label='Kana input']")).toBeFocused();
  await expect(page.locator("input[aria-label='Kana input']")).toHaveAttribute("inputmode", "text");
  await expect(page.locator("[data-flick-key]")).toHaveCount(0);

  // Finish the first word through the native keyboard path.
  const firstTarget = await readTarget(page);
  await typeCurrentWordWithKeyboard(page);
  await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", "1");
  await expect(page.locator("input[aria-label='Kana input']")).toBeFocused();


  // Finish the sprint with the native keyboard, at a human-scale pace so the
  // CPM stays in challenge-link range (< 500).
  let words = 1;
  for (let i = 0; i < 80; i++) {
    if (await isOnResultsPage(page)) break;
    const target = await readTarget(page);
    await typeCurrentWordWithKeyboard(page);
    words += 1;
    if (await isOnResultsPage(page)) break;
    await page.waitForTimeout(Math.max(650, target.length * 165));
  }
  expect(words).toBeGreaterThanOrEqual(6);
  expect(firstTarget.length).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { name: /your result card/i })).toBeVisible();
  expect(board.starts).toEqual(["Mika"]);
  expect(board.finishes).toHaveLength(1);
  await expect(page.getByText("Score saved to the leaderboard.")).toBeVisible();

  // Result screen is responsive (no overflow) and yields a short share code
  // whose challenge link is accepted by the lobby.
  const resultOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(resultOverflow).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Create ghost link" }).click();
  const code = await readShareCode(page);
  expect(code).toMatch(/^g-[A-Za-z0-9_-]{12}$/);

  const share = await context.newPage();
  await share.goto(`/r/${code}`);
  await expect(share.getByRole("heading", { level: 1, name: /Mika hit .* rank\./ })).toBeVisible();
  await expect(share.locator("article[aria-label*=\"Mika's KanaFlick result card\"]")).toBeVisible();
  const challenge = share.getByRole("link", { name: /Race Mika’s ghost/i });
  const href = await challenge.getAttribute("href");
  expect(href).toMatch(/^\/play\?ghost=[\w-]+$/);
  await challenge.click();
  await share.waitForURL(/\/play\?ghost=/);
  await expect(share.getByText(/Challenge from Mika/i)).toBeVisible();
  await expect(share.getByText(/Target: \d+\.\d/)).toBeVisible();
  await startSprint(share, "Challenger");
  await expect(share.locator("input[aria-label='Kana input']")).toBeFocused();
});

test("mobile menu fills the visible area and scrolls in landscape", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Open menu" }).tap();
  const menu = page.locator("#mobile-menu");
  const links = menu.getByRole("link");
  await expect(links).toHaveCount(8);
  for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    await expect.poll(() => menu.evaluate(el => Math.abs(el.getBoundingClientRect().bottom - window.innerHeight))).toBeLessThan(2);
    for (const link of await links.all()) {
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeInViewport({ ratio: 0.99 });
    }
  }
  await links.last().tap();
  await expect(page).toHaveURL(/\/install$/);
  await expect(menu).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveCSS("overflow-y", "hidden");
});

test("a delayed Japanese preedit on the NEW field leaves 睡眠 ready without backspace", async ({ page, context }) => {
  await mockLeaderboard(context);
  await page.route("**/data/words.json", route => route.fulfill({ json: [
    { Spelling: "ありがとう" }, { Spelling: "ともだち" }, { Word: "睡眠", Spelling: "すいみん" }, { Spelling: "ねこ" },
  ] }));
  await page.goto("/play", { waitUntil: "networkidle" });
  await page.evaluate(() => { Math.random = () => 0.99; });
  await startSprint(page, "Sora");
  await typeCurrentWordWithKeyboard(page);
  const field = page.getByLabel("Kana input");
  const preedit = async (value: string) => field.evaluate((el, text) => {
    const input = el as HTMLInputElement;
    input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    input.value = text;
    input.dispatchEvent(new InputEvent("input", {
      bubbles: true, data: text, isComposing: true, inputType: "insertCompositionText",
    }));
  }, value);
  await preedit("ともだち");
  await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", "2");
  await expect(field).toBeFocused();
  await page.waitForTimeout(150);
  await preedit("ともだち");
  await expect(page.locator("[data-kana-cell][data-state=wrong]")).toHaveCount(0, { timeout: 800 });
  await expect(field).toHaveValue("");
  for (const part of ["す", "すい", "すいみ", "すいみん"]) {
    await preedit("ともだち" + part);
    if (part !== "すいみん") await expect(field).toHaveValue(part);
  }
  await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", "3");
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
});

test("narrow lobby fits and the country selector loads a separate board", async ({ page }) => {
  await page.route("**/api/leaderboard*", route => route.fulfill({ json: {
    countries: ["JP", "US"], local: "JP",
    entries: [{ name: route.request().url().includes("country=JP") ? "Sora #ABCD" : "Yuki #EFGH", cpm: 130 }],
  } }));
  await page.goto("/play", { waitUntil: "networkidle" });
  for (const width of [402, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const bounds = await page.locator("h1, #leaderboard, #player-name-hint, main button").evaluateAll(elements =>
      elements.every(el => el.getBoundingClientRect().right <= innerWidth && el.scrollWidth <= el.clientWidth + 1));
    expect(bounds, String(width)).toBe(true);
  }
  await page.getByRole("link", { name: "Leaderboard" }).tap();
  await expect(page.locator("#leaderboard")).toBeInViewport();
  await expect(page.getByText("Yuki #EFGH")).toBeVisible();
  await page.getByLabel("Leaderboard region").selectOption("JP");
  await expect(page.getByText("Sora #ABCD")).toBeVisible();
});

test("standalone card saving never navigates to the PNG", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "standalone", { value: true });
    Object.defineProperty(navigator, "canShare", { value: () => false });
  });
  await page.goto("/", { waitUntil: "networkidle" });
  const href = await page.locator('a[href^="/r/"]').first().getAttribute("href");
  await page.goto(href!, { waitUntil: "networkidle" });
  const url = page.url();
  await page.getByRole("button", { name: "Save result image" }).tap();
  const dialog = page.getByRole("dialog", { name: "Save your card" });
  await expect(dialog.locator("img")).toHaveJSProperty("naturalWidth", 1200);
  await dialog.getByRole("button", { name: "Done" }).tap();
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(url);
});

test("standalone Save sends only the PNG to the native sheet", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "standalone", { value: true });
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", { value: async (data: ShareData) => {
      document.body.dataset.saved = Object.keys(data).join(",") + "/" + data.files?.[0]?.type;
    } });
  });
  await page.goto("/", { waitUntil: "networkidle" });
  const href = await page.locator('a[href^="/r/"]').first().getAttribute("href");
  await page.goto(href!, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Save result image" }).tap();
  await expect(page.locator("body")).toHaveAttribute("data-saved", "files/image/png");
});

test("hiragana IME input completes katakana and mixed targets", async ({ page, context }) => {
  await mockLeaderboard(context);
  await page.route("**/data/words.json", route => route.fulfill({ json: [
    { Spelling: "ラジオカセット", IsKatakana: true }, { Spelling: "コピーする" }, { Spelling: "ねこ" },
  ] }));
  await page.goto("/play", { waitUntil: "networkidle" });
  await page.evaluate(() => { Math.random = () => 0.99; });
  await startSprint(page, "Sora");
  for (const [index, reading] of ["らじおかせっと", "こひ\u309aーする"].entries()) {
    for (const char of reading) await page.keyboard.insertText(char);
    await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", String(index + 1), { timeout: 1500 });
    await expect(page.getByLabel("Kana input")).toHaveValue("");
  }
});

test("modifier feedback distinguishes ぼ from a typo before ぽ", async ({ page, context }) => {
  await mockLeaderboard(context);
  await page.route("**/data/words.json", route => route.fulfill({ json: [
    { Spelling: "ぽん" }, { Spelling: "もっと" }, { Spelling: "カップ" }, { Spelling: "ねこ" },
  ] }));
  await page.goto("/play", { waitUntil: "networkidle" });
  await page.evaluate(() => { Math.random = () => 0.99; });
  await startSprint(page, "Sora");
  const field = page.getByLabel("Kana input");
  const tile = page.locator("[data-kana-cell]").first();
  for (const [input, state] of [["こ", "wrong"], ["ほ", "almost"], ["ぼ", "almost"], ["ぼん", "wrong"], ["ぽ", "done"]]) {
    await field.fill(input);
    await expect(tile).toHaveAttribute("data-state", state);
    if (input === "ほ" || input === "ぼ") {
      await expect(page.getByText(input === "ほ" ? "Tap ゛゜ twice" : "Tap ゛゜ once")).toBeVisible();
      await expect(tile).toHaveClass(input === "ほ" ? /bg-cyan-500/ : /bg-cyan-300/);
    }
  }
  await expect(page.getByText("Tap ゛゜ once")).toHaveCount(0);
  await field.fill("ぽん");
  for (const [partial, complete] of [["もつ", "もっと"], ["かつ", "かっぷ"]]) {
    await field.fill(partial);
    const second = page.locator("[data-kana-cell]").nth(1);
    await expect(second).toHaveAttribute("data-state", "almost");
    await expect(second).toHaveClass(/bg-cyan-300/);
    await expect(page.getByText("Tap 小 once")).toBeVisible();
    await field.fill(complete);
    await expect(page.getByText("Tap 小 once")).toHaveCount(0);
  }
});

test("practice reshuffles past 60 kana with no username or ranking", async ({ page, context }) => {
  const board = await mockLeaderboard(context);
  await page.route("**/data/words.json", route => route.fulfill({ json: [
    { Spelling: "ありがとう", Definition: "thank you" },
    { Spelling: "こんにちは", Definition: "hello" },
  ] }));
  await page.goto("/play", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Practice & Learn" }).tap();
  await expect(page.locator(".game-definition")).toBeVisible();
  await page.getByRole("button", { name: "Skip", exact: true }).tap();
  for (let i = 0; i < 13; i++) await typeCurrentWordWithKeyboard(page);
  await page.getByRole("button", { name: "Pause run" }).tap();
  await page.getByRole("button", { name: "Resume run" }).tap();
  await typeCurrentWordWithKeyboard(page);
  await page.getByRole("button", { name: "End", exact: true }).tap();
  await expect(page.getByText("14 words · 70 kana")).toBeVisible();
  expect(board.starts).toHaveLength(0);
  expect(board.finishes).toHaveLength(0);
});

test("flick agreement persists and pasted kana cannot score", async ({page, context}) => {
  await mockLeaderboard(context);
  await page.goto("/play", { waitUntil: "networkidle" });
  await startSprint(page, "Kai");
  const target = await readTarget(page);
  const field = page.getByLabel("Kana input");
  expect(await field.evaluate(el => el.dispatchEvent(new Event("paste", { cancelable: true, bubbles: true })))).toBe(false);
  await field.evaluate((el, text) => {
    (el as HTMLInputElement).value = text;
    el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste", data: text }));
  }, target);
  await expect(field).toHaveValue("");
  await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", "0");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("button", {name: /start 60-kana sprint/i})).toBeEnabled();
  await expect(page.getByRole("checkbox", { name: /10-key flick/ })).toHaveCount(0);
});
