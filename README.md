# KanaFlick

**How fast can you type 60 kana?** Race the clock with your own Japanese keyboard, climb the global leaderboard, and send a friend a challenge they can open in a browser. Free to play, with no account required.

[Play a sprint](https://kanaflick.com/play) · [Try the flick demo](https://kanaflick.com/#flick-pad) · [Set up your keyboard](https://kanaflick.com/install#keyboard) · [Report an issue](https://github.com/dezryth/kanaflickweb/issues/new/choose)

[![KanaFlick homepage with the sunset illustration and live typing example](docs/screenshots/home.png)](https://kanaflick.com)

## Why learn flick typing?

Try typing **さかな** (fish). Romaji takes six letters, *s-a-k-a-n-a*. On a Japanese 10-key keyboard, tap **さ**, **か**, **な**. Three taps. To reach the other sounds in the か row, start on か and flick left for き, up for く, right for け or down for こ.

| Try a flick | Type the prompt | Challenge a friend |
| :---: | :---: | :---: |
| ![Interactive 10-key demo](docs/screenshots/demo.png) | ![A sprint with the reading ききん](docs/screenshots/sprint.png) | ![An A+ challenge at 128.4 CPM](docs/screenshots/challenge.png) |

## Play your first sprint

1. Enable Japanese Kana on iPhone or a Japanese 12-key layout on Android. A desktop Japanese IME works too. The homepage keypad is a demo.
2. Choose a public nickname, start a sprint and switch to Japanese. The clock starts on your first keystroke.
3. Type the reading under each word. Hiragana works for katakana targets. Finish the word that takes you to 60 kana. Every character in that word counts.
4. Check your speed in kana per minute (CPM). [Explore the ranks](https://kanaflick.com/ranks) or send your result card to a friend.

Open the [leaderboard](https://kanaflick.com/play#leaderboard) and choose Global or a country. Each country tracks your best eligible sprint completed there. Vercel estimates your country from your IP address, so a VPN may change the result. Scores store the country code without the IP address. Earlier scores and runs without a country stay on the global board only.

The fastest eligible score for each player appears on the leaderboard. Players with the same nickname get different tags. A private browser cookie identifies you. Clearing site data, switching browsers or installing the app in a separate browser profile can give you a new identity. Challenge links include your nickname, result, dictionary IDs and timed changes in correct kana count. Raw keystrokes stay on your device.

### Fair play

Ranked sprints and ghost races require mobile Japanese 10-key flick input. Desktop browsers can practice, see rankings and scan the QR code to continue on a phone. Existing scores remain on the boards. Browsers cannot verify the keyboard layout. Repeated letter-key events or bulk word completions flag a sprint in server logs for review without automatically rejecting it. No key values are logged.

### Ghost races

Open a new shared result and choose **Race their ghost**. The first input starts both clocks. Purple marks the rival’s progress and gold marks yours. Every rematch uses the same words and finish line. Replayable races are excluded from the leaderboards and personal records. Older links without timing data still offer a CPM challenge.

Choose **Create ghost link** to store a compact replay in Neon. Short links reference unverified replays. Card-only sharing skips replay storage. The [replay format](src/lib/ghost.ts) uses dictionary version 1, so preserve the order and readings of existing entries. Runs exceeding 300 progress changes fall back to a score-only link.

[Install KanaFlick](https://kanaflick.com/install) on your home screen for quick access. Open the game online first to cache it. Offline and paused runs are unranked.

## Getting updates

Installed copies check for a new build on launch, when returning to the foreground or reconnecting, and every 15 minutes while visible. The lobby refreshes after five seconds of inactivity. Playing, pausing, viewing results, editing your name and opening Settings all defer automatic refresh.

To check manually, open **Play → Settings → Check for updates**. Choose **Refresh now** in the lobby when an update is ready. You can keep your player cookie and scores by updating in place.

## Run locally

Use Node.js 24 and npm. No cloud account is needed for development.

```sh
git clone https://github.com/dezryth/kanaflickweb.git
cd kanaflickweb
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For phone testing, use the LAN address printed by Next.js. Development uses SQLite in `.next/` unless you set `DATABASE_URL`. Use a production build over HTTPS or localhost to test offline behavior.

## Find your way around

| Area | Entry point |
| --- | --- |
| Next.js App Router, React and TypeScript | [Pages and API routes](src/app) |
| Kana matching, timing and grades | [Session engine](src/lib/session.ts) · [Ranks](src/lib/ranks.ts) |
| Japanese IME composition | [Input controller](src/components/play/captureInput.ts) |
| Neon Postgres, sprint tokens and personal bests | [Leaderboard](src/server/leaderboard) · [SQL schema](db/schema.sql) |
| Share links and social previews | [Share codes](src/lib/share.ts) · [Image renderer](src/lib/og.tsx) |
| Offline caching | [Service worker](public/sw.js) |

## Deploy a fork

Use the Next.js preset with Node 24 on Vercel. Set the following before building. See [.env.example](.env.example) for local configuration.

- `DATABASE_URL` holds the server-only Neon Postgres connection string. Use a separate database for previews. The schema initializes on first use. Without a production database, runs are unranked.
- `NEXT_PUBLIC_SITE_URL` sets the canonical HTTPS origin for metadata and result cards. Set this to your deployment’s public URL.

Keep production secrets out of pull request workflows. Test the leaderboard and a fresh result link after deployment.

## Help improve KanaFlick

Found a strange reading, a missing definition or an input bug on your phone? [Open an issue](https://github.com/dezryth/kanaflickweb/issues/new/choose) or read the [contribution guide](CONTRIBUTING.md). Report vulnerabilities [privately](SECURITY.md).

Created by [Scott R. Christian](https://scottrchristian.com).

## License

- Application code — [MIT](LICENSE)
- [Japanese vocabulary dictionary](public/data/words.json) — [CC BY 4.0](public/data/LICENSE.txt), with attribution to Scott R. Christian
- KanaFlick branding, logo, original artwork and screenshots — all rights reserved

See [asset notices](NOTICE.md) for attribution instructions and font licenses.
