import { expect, type BrowserContext, type Page } from "@playwright/test";

/** Reads the kana target from the word tiles (the space cell is shown as ␣). */
export async function readTarget(page: Page): Promise<string> {
  const cells = page.locator("[data-kana-cell]");
  return (await cells.allTextContents()).join("").replace(/␣/g, " ");
}

/** True once the sprint results screen (ranked or unranked) is showing. */
export async function isOnResultsPage(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const headings = [...document.querySelectorAll("h1, h2")];
    return headings.some((heading) =>
      /your result card|unranked sprint results|ranked sprint results|run ended early|practice results/i.test(
        heading.textContent || "",
      ),
    );
  });
}

/** Completes the current word via the hidden IME capture field. */
export async function typeCurrentWordWithKeyboard(page: Page): Promise<void> {
  const target = await readTarget(page);
  const before = await page.locator("[data-word-counter]").getAttribute("data-word-counter");
  await page.keyboard.insertText(target);
  await page.waitForFunction(
    (prev) => {
      const headings = [...document.querySelectorAll("h1, h2")];
      const done = headings.some((heading) =>
        /your result card|unranked sprint results|ranked sprint results|run ended early|practice results/i.test(
          heading.textContent || "",
        ),
      );
      const counter = document.querySelector("[data-word-counter]");
      const advanced = Boolean(counter && counter.getAttribute("data-word-counter") !== prev);
      return done || advanced;
    },
    before,
    { timeout: 8000 },
  );
}

/** Fills the persisted lobby username. */
export async function fillUsername(page: Page, name: string): Promise<void> {
  const input = page.getByLabel("Username");
  await expect(input).toBeVisible();
  await input.fill(name);
  const consent = page.getByRole("checkbox", { name: /10-key flick/ });
  if (await consent.isVisible()) await consent.check();
}

/** Checks the lobby start button is enabled and starts the 60-kana sprint. */
export async function startSprint(page: Page, name?: string): Promise<void> {
  if (name !== undefined) await fillUsername(page, name);
  if (name === undefined) {
    const consent = page.getByRole("checkbox", { name: /10-key flick/ });
    if (await consent.isVisible()) await consent.check();
  }
  const start = page.getByRole("button", { name: /start (60-kana sprint|ghost race)/i });
  await expect(start).toBeEnabled({ timeout: 15_000 });
  await start.click();
  await expect(page.locator("[data-kana-cell]").first()).toBeVisible();
}

/* -------------------------------------------------------------------------- */
/*  Mock leaderboard API                                                      */
/* -------------------------------------------------------------------------- */

export interface MockLeaderboardOptions {
  entries?: Array<{ name: string; cpm: number }>;
  /** Number of start attempts that should fail before succeeding. */
  failStarts?: number;
  /** Number of finish attempts that should fail before succeeding. */
  failFinishes?: number;
  errorMessage?: string;
}

export interface MockLeaderboardState {
  entries: Array<{ name: string; cpm: number }>;
  starts: string[];
  finishes: Array<{ token: string; cpm: number }>;
}

/**
 * Intercepts the leaderboard routes so UI tests are deterministic without a
 * cloud database. Exercises the same client calls, credentials, and payloads.
 */
export async function mockLeaderboard(
  context: BrowserContext,
  options: MockLeaderboardOptions = {},
): Promise<MockLeaderboardState> {
  const state: MockLeaderboardState = {
    entries: (options.entries ?? []).map((entry) => ({ ...entry })),
    starts: [],
    finishes: [],
  };
  const tokens = new Map<string, string>();
  let failStarts = options.failStarts ?? 0;
  let failFinishes = options.failFinishes ?? 0;
  const errorMessage = options.errorMessage ?? "Leaderboard is temporarily unavailable";

  await context.route(/\/api\/leaderboard(?:\/|$)/, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/\/+$/, "");

    if (path === "/api/leaderboard" && request.method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ entries: state.entries }),
      });
      return;
    }

    if (path === "/api/leaderboard/sprints" && request.method() === "POST") {
      if (failStarts > 0) {
        failStarts -= 1;
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "unavailable", message: errorMessage } }),
        });
        return;
      }
      const body = (request.postDataJSON() ?? {}) as { name?: string };
      const name = typeof body.name === "string" ? body.name : "";
      state.starts.push(name);
      const token = `mock-run-${state.starts.length}`;
      tokens.set(token, name);
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        headers: {
          "set-cookie": `kf_lb_player=mock-player-${state.starts.length}; Path=/; HttpOnly; SameSite=Lax`,
        },
        body: JSON.stringify({ token, expiresAt: Date.now() + 600_000 }),
      });
      return;
    }

    if (path === "/api/leaderboard/sprints/finish" && request.method() === "POST") {
      const body = (request.postDataJSON() ?? {}) as { token?: string; cpm?: number };
      const token = typeof body.token === "string" ? body.token : "";
      const cpm = typeof body.cpm === "number" ? body.cpm : Number.NaN;
      state.finishes.push({ token, cpm });
      if (failFinishes > 0) {
        failFinishes -= 1;
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "unavailable", message: errorMessage } }),
        });
        return;
      }
      const name = tokens.get(token);
      if (name === undefined || !Number.isFinite(cpm)) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "invalid_sprint", message: "Invalid sprint token." } }),
        });
        return;
      }
      const tagged = /\s#\w+$/.test(name) ? name : `${name} #MOCK`;
      const existing = state.entries.find((entry) => entry.name === tagged);
      if (existing) {
        existing.cpm = Math.max(existing.cpm, cpm);
      } else {
        state.entries.push({ name: tagged, cpm });
      }
      state.entries.sort((a, b) => b.cpm - a.cpm);
      await route.fulfill({ json: { standings: { global: { rank: 42, cpm }, country: { code: "JP", rank: 7, cpm } } } });
      return;
    }

    await route.fallback();
  });

  return state;
}

/* -------------------------------------------------------------------------- */
/*  Flick pad gesture helpers                                                 */
/* -------------------------------------------------------------------------- */

export type Direction = "tap" | "left" | "up" | "right" | "down";

export async function flickKey(page: Page, keyId: string, direction: Direction = "tap"): Promise<void> {
  const locator = page.locator(`[data-flick-key="${keyId}"]`).first();
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error(`Flick key "${keyId}" has no bounding box`);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  if (direction !== "tap") {
    const distance = 26;
    const dx = direction === "left" ? -distance : direction === "right" ? distance : 0;
    const dy = direction === "up" ? -distance : direction === "down" ? distance : 0;
    await page.mouse.move(cx + dx, cy + dy, { steps: 3 });
  }
  await page.mouse.up();
}

type Gesture = [string, Direction];

const BASE: Record<string, Gesture> = {
  あ: ["a", "tap"], い: ["a", "left"], う: ["a", "up"], え: ["a", "right"], お: ["a", "down"],
  か: ["ka", "tap"], き: ["ka", "left"], く: ["ka", "up"], け: ["ka", "right"], こ: ["ka", "down"],
  さ: ["sa", "tap"], し: ["sa", "left"], す: ["sa", "up"], せ: ["sa", "right"], そ: ["sa", "down"],
  た: ["ta", "tap"], ち: ["ta", "left"], つ: ["ta", "up"], て: ["ta", "right"], と: ["ta", "down"],
  な: ["na", "tap"], に: ["na", "left"], ぬ: ["na", "up"], ね: ["na", "right"], の: ["na", "down"],
  は: ["ha", "tap"], ひ: ["ha", "left"], ふ: ["ha", "up"], へ: ["ha", "right"], ほ: ["ha", "down"],
  ま: ["ma", "tap"], み: ["ma", "left"], む: ["ma", "up"], め: ["ma", "right"], も: ["ma", "down"],
  や: ["ya", "tap"], ゆ: ["ya", "up"], よ: ["ya", "right"],
  ら: ["ra", "tap"], り: ["ra", "left"], る: ["ra", "up"], れ: ["ra", "right"], ろ: ["ra", "down"],
  わ: ["wa", "tap"], を: ["wa", "left"], ん: ["wa", "up"], ー: ["wa", "right"],
};

const VOICE: Record<string, [string, string]> = {
  // base char → [flicked base char, dakuten count]
  が: ["か", "dakuten"], ぎ: ["き", "dakuten"], ぐ: ["く", "dakuten"], げ: ["け", "dakuten"], ご: ["こ", "dakuten"],
  ざ: ["さ", "dakuten"], じ: ["し", "dakuten"], ず: ["す", "dakuten"], ぜ: ["せ", "dakuten"], ぞ: ["そ", "dakuten"],
  だ: ["た", "dakuten"], ぢ: ["ち", "dakuten"], づ: ["つ", "dakuten"], で: ["て", "dakuten"], ど: ["と", "dakuten"],
  ば: ["は", "dakuten"], び: ["ひ", "dakuten"], ぶ: ["ふ", "dakuten"], べ: ["へ", "dakuten"], ぼ: ["ほ", "dakuten"],
  ぱ: ["は", "dakuten2"], ぴ: ["ひ", "dakuten2"], ぷ: ["ふ", "dakuten2"], ぺ: ["へ", "dakuten2"], ぽ: ["ほ", "dakuten2"],
  ゔ: ["う", "dakuten"],
};

const SMALL: Record<string, string> = {
  ぁ: "あ", ぃ: "い", ぅ: "う", ぇ: "え", ぉ: "お", っ: "つ", ゃ: "や", ゅ: "ゆ", ょ: "よ", ゎ: "わ",
};

/** Converts a kana target (hiragana or katakana) into pad gestures. */
export function targetToGestures(target: string): Array<"space" | "small" | "dakuten" | Gesture> {
  const steps: Array<"space" | "small" | "dakuten" | Gesture> = [];
  for (const raw of target) {
    if (raw === " ") {
      steps.push("space");
      continue;
    }
    const code = raw.codePointAt(0) ?? 0;
    // Katakana targets are typed as hiragana; the game converts them.
    const ch = code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : raw;
    if (BASE[ch]) {
      steps.push(BASE[ch]);
    } else if (SMALL[ch]) {
      steps.push(BASE[SMALL[ch]], "small");
    } else if (VOICE[ch]) {
      const [base, voice] = VOICE[ch];
      steps.push(BASE[base]);
      steps.push("dakuten");
      if (voice === "dakuten2") steps.push("dakuten");
    } else {
      throw new Error(`No flick-pad mapping for "${raw}" in "${target}"`);
    }
  }
  return steps;
}

export async function typeCurrentWordWithPad(page: Page): Promise<void> {
  const target = await readTarget(page);
  const before = await page.locator("[data-word-counter]").getAttribute("data-word-counter");
  for (const step of targetToGestures(target)) {
    if (step === "space") await flickKey(page, "space", "tap");
    else if (step === "small" || step === "dakuten") await flickKey(page, step, "tap");
    else await flickKey(page, step[0], step[1]);
  }
  await page.waitForFunction(
    (prev) => {
      const headings = [...document.querySelectorAll("h1, h2")];
      const done = headings.some((heading) =>
        /your result card|unranked sprint results|ranked sprint results|run ended early|practice results/i.test(
          heading.textContent || "",
        ),
      );
      const counter = document.querySelector("[data-word-counter]");
      const advanced = Boolean(counter && counter.getAttribute("data-word-counter") !== prev);
      return done || advanced;
    },
    before,
    { timeout: 8000 },
  );
}

/** Extracts the share code from the result page's save-image link. */
export async function readShareCode(page: Page): Promise<string> {
  const image = page.locator("a[href*='/opengraph-image'], dialog img[src*='/opengraph-image']").first();
  const href = await image.evaluate(el => el.getAttribute("href") ?? el.getAttribute("src"));
  const code = href?.match(/\/r\/([^/]+)\/opengraph-image/)?.[1];
  expect(code, "share code in result image URL").toBeTruthy();
  return code as string;
}
