# Contributing to KanaFlick

[Open an issue](https://github.com/dezryth/kanaflickweb/issues/new/choose) for input bugs, vocabulary corrections or feature requests. For security issues, follow [SECURITY.md](SECURITY.md).

Fork the repository, create a topic branch and follow the [local setup](README.md#run-locally). Keep each pull request focused. Explain the user-visible change, include screenshots for UI changes and add a regression test for bug fixes.

```sh
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

The browser suite uses Google Chrome and starts a production build on port 3100. For keyboard changes, also check a real mobile IME, including voiced kana, corrections and moving between words. Report what you tested.

For dictionary fixes, include the spelling, reading, English meaning and a reference. Avoid importing third-party lists without clear redistribution terms.

By submitting a contribution, you agree to license code under [MIT](LICENSE) and dictionary entries or corrections under [CC BY 4.0](public/data/LICENSE.txt).
