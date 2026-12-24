import { expect, test, type Page } from "@playwright/test";
import {
  fillUsername,
  flickKey,
  isOnResultsPage,
  mockLeaderboard,
  readShareCode,
  readTarget,
  startSprint,
  typeCurrentWordWithKeyboard,
} from "./helpers";

/** Types a whole 60-kana sprint with the native keyboard capture field. */
async function completeRunWithKeyboard(page: Page, options: { pacePerKanaMs?: number; targets?: string[] } = {}): Promise<number> {
  const pace = options.pacePerKanaMs ?? 0;
  let words = 0;
  for (let i = 0; i < 80; i++) {
    if (await isOnResultsPage(page)) break;
    const target = await readTarget(page);
    options.targets?.push(target);
    if (pace && options.targets) {
      for (const kana of target) {
        await page.keyboard.insertText(kana);
        await page.waitForTimeout(pace);
      }
    } else {
      await typeCurrentWordWithKeyboard(page);
    }
    words += 1;
    if (await isOnResultsPage(page)) break;
    if (pace > 0 && !options.targets) {
      // Pause between words so the active clock produces a human-scale CPM.
      await page.waitForTimeout(Math.max(650, target.length * pace));
    }
  }
  await expect(
    page.getByRole("heading", { name: /your result card|unranked sprint results/i }).first(),
  ).toBeVisible();
  return words;
}

test("landing page: hero, rank simulator, optional pad sandbox and sample share link", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Flick kana\.\s*Chase the sun\./ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "8,337 real words" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Bring your own/i })).toBeVisible();

  // Rank simulator: 28s = 128.6 CPM / A+, slowest = F, fastest = S.
  const slider = page.locator("#rank-speed");
  await expect(page.getByText("128.6 CPM")).toBeVisible();
  await expect(page.getByLabel("Grade A+")).toBeVisible();
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(page.getByLabel("Grade F")).toBeVisible();
  await expect(page.getByText("200.0")).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.getByLabel("Grade S")).toBeVisible();
  await expect(page.getByText("180.0 CPM")).toBeVisible();

  // Optional built-in pad sandbox (drag flicks and 小/゛ modifiers).
  const sandbox = page.locator("#flick-pad");
  await sandbox.scrollIntoViewIfNeeded();
  await sandbox.getByRole("button", { name: "Clear" }).click();
  await flickKey(page, "a", "left"); // い
  await flickKey(page, "a", "up"); // う
  await expect(sandbox.locator("output")).toHaveText("いう");
  await sandbox.getByRole("button", { name: "Clear" }).click();
  await flickKey(page, "ta", "tap"); // た
  await flickKey(page, "ta", "up"); // つ
  await flickKey(page, "small", "tap"); // っ
  await flickKey(page, "ha", "tap"); // は
  await flickKey(page, "dakuten", "tap"); // ば
  await flickKey(page, "dakuten", "tap"); // ぱ
  await expect(sandbox.locator("output")).toHaveText("たっぱ");
  await flickKey(page, "backspace", "tap");
  await expect(sandbox.locator("output")).toHaveText("たっ");

  // Sample result card linked from the Compete section.
  await page.getByRole("link", { name: /See a live result card/i }).click();
  await expect(page).toHaveURL(/\/r\/[A-Za-z0-9_-]+$/);
  await expect(page.getByRole("heading", { level: 1, name: /Can you flick faster\?/ })).toBeVisible();
  await expect(page.locator("article[aria-label*='Kana Flicker']")).toBeVisible();
  await expect(page.getByRole("link", { name: /Beat Kana Flicker's 128\.4 CPM/i })).toBeVisible();
});

test("desktop hands off competition to a phone and allows local practice", async ({page, context}) => {
  const board = await mockLeaderboard(context);
  await page.goto("/play");
  await expect(page.getByRole("img", { name: "Scan to play on your phone" })).toBeVisible();
  await expect(page.getByLabel("Username")).toHaveCount(0);
  await expect(page.getByText(/Keyboard choice is on the honor system/)).toBeVisible();
  await page.getByRole("button", { name: "Practice & Learn" }).click();
  await typeCurrentWordWithKeyboard(page);
  expect(board.starts).toEqual([]);
});

test.describe("wide mobile browser", () => {
test.use({ userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/132 Mobile Safari/537.36", hasTouch: true });
test("install page: device tabs switch panels and the unified sprint lobby hydrates with its dictionary", async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  await mockLeaderboard(context);
  await page.goto("/install");
  const iosTab = page.getByRole("tab", { name: /iPhone & iPad/i });
  const androidTab = page.getByRole("tab", { name: /^Android/i });
  const desktopTab = page.getByRole("tab", { name: /^Desktop/i });
  await expect(iosTab).toBeVisible();

  await androidTab.click();
  await expect(androidTab).toHaveAttribute("aria-selected", "true");
  await expect(iosTab).toHaveAttribute("aria-selected", "false");
  await expect(page.getByRole("heading", { level: 3, name: "Open KanaFlick in Chrome", exact: true })).toBeVisible();
  await expect(page.getByText(/Gboard Settings → Languages → Add keyboard/i)).toBeVisible();

  await desktopTab.click();
  await expect(desktopTab).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { level: 3, name: "Open KanaFlick in Chrome or Edge", exact: true })).toBeVisible();
  await expect(page.getByText(/Install page as app/i)).toBeVisible();

  await iosTab.click();
  await expect(iosTab).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { level: 3, name: "Open KanaFlick in Safari", exact: true })).toBeVisible();
  await expect(page.getByText(/Add to Home Screen/i).first()).toBeVisible();

  // Old mode URLs resolve to the single 60-kana sprint lobby and hydrate.
  await page.goto("/play?mode=practice");
  await expect(page.getByRole("heading", { level: 1, name: /Sixty kana/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /practice & learn/i })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /start 60-kana sprint/i })).toBeDisabled();
  await fillUsername(page, "Hydration");
  await expect(page.getByRole("button", { name: /start 60-kana sprint/i })).toBeEnabled();
  await page.getByRole("button", { name: /start 60-kana sprint/i }).click();
  await expect(page.locator("[data-kana-cell]").first()).toBeVisible();
});

test("lobby requires a persisted username and shows the tagged leaderboard", async ({ page, context }) => {
  await mockLeaderboard(context, {
    entries: [
      { name: "Yuki #7K3Q", cpm: 141.2 },
      { name: "Scott #AB12", cpm: 128.4 },
    ],
  });
  await page.goto("/play");
  const start = page.getByRole("button", { name: /start 60-kana sprint/i });
  await expect(page.getByRole("heading", { level: 1, name: /Sixty kana/i })).toBeVisible();
  await expect(start).toBeDisabled();
  await expect(page.getByText("Enter a username to unlock the sprint.")).toBeVisible();
  await expect(page.getByText("Yuki #7K3Q")).toBeVisible();
  await expect(page.getByText("Scott #AB12")).toBeVisible();
  await expect(page.getByText(/leaderboard is warming up/i)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /practice & learn/i })).toHaveCount(1);

  await page.getByLabel("Username").fill("Scott");
  await expect(start).toBeDisabled();
  await page.getByRole("checkbox", { name: /10-key flick/ }).check();
  await expect(start).toBeEnabled();
  expect(await page.evaluate(() => localStorage.getItem("kanaflick.nickname.v1"))).toBe("Scott");

  await start.click();
  await expect(page.getByLabel("Kana input")).toBeFocused();
  // The username and confirmation survive a reload.
  await page.reload();
  await expect(page.getByLabel("Username")).toHaveValue("Scott");
  await expect(page.getByRole("button", { name: /start 60-kana sprint/i })).toBeEnabled();
});

test("native IME composition replay clears the previous word and keeps capture focus", async ({ page, context }) => {
  test.setTimeout(90_000);
  await mockLeaderboard(context);
  await page.goto("/play");
  await startSprint(page, "IME Tester");
  const field = page.locator("input[aria-label='Kana input']");
  await expect(field).toBeFocused();

  const target = await readTarget(page);
  const previousField = await field.elementHandle();
  await previousField.evaluate((element, word) => {
    const input = element as HTMLInputElement;
    input.focus();
    // WebKit can synchronously commit marked text during the focus transfer.
    input.addEventListener("blur", () => {
      input.value = word;
      input.dispatchEvent(new InputEvent("input", { bubbles: true, data: word }));
    }, { once: true });
    input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }));
    input.value = word;
    input.dispatchEvent(
      new InputEvent("input", { bubbles: true, data: word, inputType: "insertCompositionText", isComposing: true }),
    );
  }, target);

  const counter = page.locator("[data-word-counter]");
  await expect(counter).toHaveAttribute("data-word-counter", "1");
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();

  // The IME replays the previous preedit on compositionend and via one more
  // input event; it must not leak into the next prompt.
  await expect.poll(() => previousField.evaluate(el => el.isConnected)).toBe(false);
  await previousField.evaluate((element, word) => {
    const input = element as HTMLInputElement;
    input.value = word;
    input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: word }));
    input.value = word;
    input.dispatchEvent(new InputEvent("input", { bubbles: true, data: word, inputType: "insertCompositionText" }));
  }, target);

  await expect(counter).toHaveAttribute("data-word-counter", "1");
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
  await expect(page.locator("[data-kana-cell][data-state='wrong']")).toHaveCount(0);

  // The following word still accepts clean input and keeps focus.
  await typeCurrentWordWithKeyboard(page);
  await expect(counter).toHaveAttribute("data-word-counter", "2");
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
});

test("60-kana sprint with native keyboard → synced result card → share metadata → challenge a friend", async ({
  page,
  context,
}) => {
  test.setTimeout(150_000);
  const board = await mockLeaderboard(context, {
    entries: [{ name: "Yuki #7K3Q", cpm: 141.2 }],
  });
  await page.goto("/play?mode=ranked");
  await expect(page.getByRole("button", { name: /start 60-kana sprint/i })).toBeDisabled();
  await startSprint(page, "Scott");

  // Native keyboard path: the capture field is focused synchronously and the
  // optional pad is nowhere to be seen.
  await expect(page.locator("input[aria-label='Kana input']")).toBeFocused();
  await expect(page.locator("[data-flick-key]")).toHaveCount(0);
  await expect(page.getByText(/Unranked sprint/i)).toHaveCount(0);

  const targets: string[] = [];
  const words = await completeRunWithKeyboard(page, { pacePerKanaMs: 165, targets });
  expect(words).toBeGreaterThanOrEqual(6);
  expect(board.starts).toEqual(["Scott"]);
  expect(board.finishes).toHaveLength(1);
  expect(board.finishes[0].token).toBe("mock-run-1");
  expect(board.finishes[0].cpm).toBeGreaterThan(0);
  expect(board.finishes[0].cpm).toBeLessThan(500);

  // Synced result card, local record and no name editing on the results page.
  await expect(page.getByText("Score saved to the leaderboard.")).toBeVisible();
  await expect(page.getByText("First sprint complete")).toBeVisible();
  await expect(page.getByText("#42", { exact: true })).toBeVisible();
  await expect(page.getByText("#7", { exact: true })).toBeVisible();
  await expect(page.locator("article[aria-label*=\"Scott's KanaFlick result card\"]")).toBeVisible();
  await expect(page.locator("#card-name")).toHaveCount(0);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("kanaflick.records.v1") ?? "[]") as Array<{ cpm: number }>);
  expect(stored.length).toBe(1);
  expect(stored[0].cpm).toBeGreaterThan(0);
  expect(stored[0].cpm).toBeLessThan(500);

  // Copy link works and matches the generated share code.
  await page.getByRole("button", { name: "Create ghost link" }).click();
  const code = await readShareCode(page);
  expect(code).toMatch(/^g-[A-Za-z0-9_-]{12}$/);
  await page.getByRole("button", { name: "Copy result link" }).click();
  await expect(page.getByText("Result link copied", { exact: false })).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain(`/r/${code}`);

  // Public share page: real HTML + Open Graph/Twitter metadata + 1200×630 PNG.
  const share = await context.newPage();
  await share.goto(`/r/${code}`);
  await expect(share.getByRole("heading", { level: 1, name: /Scott hit .* rank\./ })).toBeVisible();
  await expect(share.locator("article[aria-label*=\"Scott's KanaFlick result card\"]")).toBeVisible();
  await expect(share.getByText("Global #42 · Japan #7", { exact: true })).toBeVisible();
  await expect(share.getByText(/Leaderboard positions as of \d{4}-\d{2}-\d{2} UTC/)).toBeVisible();
  const meta = await share.evaluate(() => ({
    title: document.title,
    ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute("content") ?? "",
    twitterImage: document.querySelector('meta[name="twitter:image"]')?.getAttribute("content") ?? "",
    description: document.querySelector('meta[property="og:description"]')?.getAttribute("content") ?? "",
  }));
  expect(meta.title).toContain("Scott hit");
  expect(meta.ogImage).toContain(`/r/${code}/opengraph-image`);
  expect(meta.twitterImage).toContain(`/r/${code}/twitter-image`);
  expect(meta.description).toContain("Think you can flick faster?");
  for (const imageUrl of [meta.ogImage, meta.twitterImage]) {
    // Metadata URLs are absolute (https://kanaflick.com/...); request the same
    // path from the local test server.
    const parsed = new URL(imageUrl);
    expect(parsed.origin).toBe("https://kanaflick.com");
    const response = await context.request.get(`${parsed.pathname}${parsed.search}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
    expect((await response.body()).length).toBeGreaterThan(20_000);
  }

  // A shared run must replay the same sequence without starting another ranked run.
  const challengeCta = share.getByRole("link", { name: /Race Scott’s ghost/i });
  const challengeHref = await challengeCta.getAttribute("href");
  expect(challengeHref).toMatch(/^\/play\?ghost=[\w-]+$/);
  await challengeCta.click();
  await share.waitForURL(/\/play\?ghost=/);
  await expect(share.getByText(/Challenge from Scott/i)).toBeVisible();
  await expect(share.getByText(/Target: \d+\.\d/)).toBeVisible();
  await startSprint(share, "Rival");
  await expect(share.locator("input[aria-label='Kana input']")).toBeFocused();
  // Type the first kana of the word: the live rival readout appears.
  const target = await readTarget(share);
  expect(target).toBe(targets[0]);
  await share.keyboard.insertText(target[0]);
  await expect(share.locator("[data-ghost-position]")).toHaveAttribute("data-ghost-position", /[1-9]/);
  await expect(share.locator("[data-kana-cell]").first()).toHaveCSS("box-shadow", /196, 165, 255/);
  if (target.length > 1) await share.keyboard.insertText(target.slice(1));
  const replayTargets: string[] = [target];
  await completeRunWithKeyboard(share, { targets: replayTargets });
  expect(replayTargets).toEqual(targets);
  await expect(share.getByText("Ghost race · Unranked")).toBeVisible();
  await expect(share.getByRole("img", { name: /Correct kana over time/ })).toBeVisible();
  expect(board.starts).toEqual(["Scott"]);
  expect(board.finishes).toHaveLength(1);
  await share.getByRole("button", { name: "Create ghost link" }).click();
  const rematchCode = await readShareCode(share);
  expect(rematchCode).toMatch(/^g-[A-Za-z0-9_-]{12}$/);
  expect(rematchCode).not.toBe(code);
  await share.getByRole("button", { name: "Race again" }).click();
  expect(await readTarget(share)).toBe(targets[0]);
  await share.close();

  // The board reflects the synced tagged name back in the lobby.
  await page.getByRole("button", { name: /Back to menu/i }).click();
  await expect(page.getByText("Scott #MOCK")).toBeVisible();
  await expect(page.getByText("Yuki #7K3Q")).toBeVisible();
});

test("60-kana sprint: pause voids ranking and settings use only the device keyboard", async ({ page, context }) => {
  test.setTimeout(150_000);
  const board = await mockLeaderboard(context);
  await page.goto("/play?mode=practice");
  await expect(page.getByRole("button", { name: /practice & learn/i })).toHaveCount(1);
  await startSprint(page, "Pause Tester");
  const field = page.locator("input[aria-label='Kana input']");
  await expect(field).toBeFocused();

  // Type one word, then pause and confirm the clock is frozen and input is ignored.
  await typeCurrentWordWithKeyboard(page);
  await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", "1");
  await page.getByRole("button", { name: "Pause run" }).click();
  const dialog = page.getByRole("dialog", { name: /Take a breath/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: /finish/i })).toHaveCount(0);
  const frozen = await dialog.locator(".tabular-nums").first().innerText();
  await page.waitForTimeout(1100);
  expect(await dialog.locator(".tabular-nums").first().innerText()).toBe(frozen);
  const second = await readTarget(page);
  await page.keyboard.insertText(second); // ignored while paused
  expect(await readTarget(page)).toBe(second);

  // Resuming keeps typing unranked; a paused sprint never calls finishSprint.
  await dialog.getByRole("button", { name: /Resume run/i }).click();
  await expect(field).toBeFocused();
  await expect(page.getByText(/Unranked sprint/i).first()).toBeVisible();
  await expect(page.getByText(/Pausing ends your ranked attempt/i).first()).toBeVisible();
  const words = await completeRunWithKeyboard(page);
  expect(words).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole("heading", { name: /Unranked sprint results/i })).toBeVisible();
  await expect(page.getByText(/Pausing ends your ranked attempt/i).first()).toBeVisible();
  expect(board.finishes).toHaveLength(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kanaflick.records.v1") ?? "[]"))).toHaveLength(0);

  await page.getByRole("button", { name: /Back to menu/i }).click();
  await page.getByRole("button", { name: "Open settings" }).click();
  const settings = page.getByRole("dialog", { name: "Settings" });
  await expect(settings).toBeVisible();
  await expect(settings.getByRole("switch", { name: /Skip katakana words/i })).toHaveCount(0);
  await expect(settings.getByRole("button", { name: /Flick pad/i })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
});

test("leaderboard sync errors are shown honestly", async ({ page, context }) => {
  test.setTimeout(120_000);
  const board = await mockLeaderboard(context, {
    failFinishes: 1,
    errorMessage: "Leaderboard is temporarily unavailable",
  });
  await page.goto("/play");
  await startSprint(page, "Sync Tester");
  const words = await completeRunWithKeyboard(page);
  expect(words).toBeGreaterThanOrEqual(1);

  await expect(page.getByRole("heading", { name: /your result card/i })).toBeVisible();
  const alert = page.getByRole("alert").filter({ hasText: /Leaderboard sync failed/i });
  await expect(alert).toContainText(/Leaderboard is temporarily unavailable/i);
  await expect(alert).toContainText(/This score was not saved to the leaderboard/i);
  await expect(page.getByText("Score saved to the leaderboard.")).toHaveCount(0);
  expect(board.finishes).toHaveLength(1);

  // The failed score never appears on the board.
  await page.getByRole("button", { name: /Back to menu/i }).click();
  await expect(page.getByText("Sync Tester #MOCK")).toHaveCount(0);
  await expect(page.getByText("No scores yet.")).toBeVisible();
});

test("a failed leaderboard start falls back to a clearly unranked sprint", async ({ page, context }) => {
  test.setTimeout(120_000);
  const board = await mockLeaderboard(context, {
    failStarts: 1,
    errorMessage: "Leaderboard is temporarily unavailable",
  });
  await page.goto("/play");
  await startSprint(page, "Fallback Tester");
  await expect(page.getByText(/Leaderboard couldn't start this sprint/i).first()).toBeVisible();
  const words = await completeRunWithKeyboard(page);
  expect(words).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole("heading", { name: /Unranked sprint results/i })).toBeVisible();
  await expect(page.getByText(/Leaderboard is temporarily unavailable/i).first()).toBeVisible();
  expect(board.finishes).toHaveLength(0);
});

test("PWA: manifest, service worker, cached core pages and an offline unranked sprint", async ({
  page,
  context,
  request,
}) => {
  test.setTimeout(120_000);

  // Manifest and icons are served and installable.
  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({ name: "KanaFlick — 10-key kana typing game", display: "standalone", start_url: "/play?mode=ranked" });
  expect(manifest.icons).toHaveLength(4);
  for (const icon of manifest.icons as Array<{ src: string }>) {
    expect((await request.get(icon.src)).status()).toBe(200);
  }

  await page.goto("/play", { waitUntil: "networkidle" });
  const sw = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    return { active: Boolean(registration.active), scope: registration.scope };
  });
  expect(sw.active).toBe(true);

  // Load once more under SW control so every chunk and the dictionary are cached.
  await page.waitForTimeout(900);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.getByLabel("Username").waitFor({ state: "visible" });
  await fillUsername(page, "Offline Ace");
  await expect(page.getByRole("button", { name: /start 60-kana sprint/i })).toBeEnabled();
  await page.waitForTimeout(900);
  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    const entries: string[] = [];
    for (const name of names) {
      const cache = await caches.open(name);
      for (const req of await cache.keys()) entries.push(new URL(req.url).pathname);
    }
    return entries;
  });
  expect(cached).toEqual(expect.arrayContaining(["/play", "/offline", "/data/words.json", "/manifest.webmanifest"]));

  // Go offline, reload the cached shell, and finish a clearly unranked sprint.
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("Username")).toHaveValue("Offline Ace");
  await expect(page.getByText(/You're offline/i).first()).toBeVisible();
  await startSprint(page);
  await expect(page.locator("input[aria-label='Kana input']")).toBeFocused();
  await expect(page.getByText(/You're offline, so this run couldn't be ranked/i).first()).toBeVisible();
  await typeCurrentWordWithKeyboard(page);
  await expect(page.locator("[data-word-counter]")).toHaveAttribute("data-word-counter", "1");
  const words = await completeRunWithKeyboard(page);
  expect(words).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole("heading", { name: /Unranked sprint results/i })).toBeVisible();
  await expect(page.getByText(/You're offline, so this run couldn't be ranked/i).first()).toBeVisible();
  await context.setOffline(false);
});

test.describe("deployment updates", () => {
  // Intercept version responses independently of the offline worker.
  test.use({ serviceWorkers: "block" });

  test("Settings shows the current build, failed checks and manual refresh", async ({ page }) => {
    await page.goto("/play");
    await page.getByRole("button", { name: "Open settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Settings" });
    const version = await page.request.get("/api/version");
    expect(version.headers()["cache-control"]).toContain("no-store");
    const build = (await version.json()).version;
    expect(build).toBeTruthy();
    await expect(dialog.getByText("Version " + build.slice(0, 8))).toBeVisible();
    await expect(dialog.getByText("You’re up to date.")).toBeVisible();
    await page.route("**/api/version", route => route.abort(), { times: 1 });
    await dialog.getByRole("button", { name: "Check for updates" }).click();
    await expect(dialog.getByText(/Couldn’t check/)).toBeVisible();
    await page.route("**/api/version", route => route.fulfill({ json: { version: "new-build" } }), { times: 1 });
    await dialog.getByRole("button", { name: "Check for updates" }).click();
    const reload = page.waitForEvent("load");
    await dialog.getByText("Refresh now").click();
    await reload;
    await expect(dialog).toHaveCount(0);
  });

  test("foreground update waits through gameplay and results, then refreshes the idle lobby", async ({ page, context }) => {
    await mockLeaderboard(context);
    await page.goto("/play", { waitUntil: "networkidle" });
    await startSprint(page, "Kaori");
    await page.route("**/api/version", route => route.fulfill({ json: { version: "new-build" } }), { times: 1 });
    const response = page.waitForResponse("**/api/version");
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await response;
    await page.waitForTimeout(5300);
    await expect(page.locator("[data-play-screen=playing]")).toBeVisible();
    await expect(page.getByText("A fresh version is ready.")).toHaveCount(0);
    await completeRunWithKeyboard(page);
    await page.waitForTimeout(5300);
    await expect(page.locator("[data-play-screen=results]")).toBeVisible();
    await page.getByRole("button", { name: /Back to menu/i }).click();
    const name = page.getByPlaceholder("Your name");
    await name.focus();
    await page.waitForTimeout(5300);
    await expect(name).toBeFocused();
    const reload = page.waitForEvent("load", { timeout: 12000 });
    await name.blur();
    await reload;
    await expect(name).toHaveValue("Kaori");
  });
});

});
