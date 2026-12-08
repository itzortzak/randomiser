# Randomiser

A lightweight classroom tool for drawing integers with or without replacement.
[Open the published app](https://itzortzak.github.io/randomiser/).

## Use

1. Enter two whole-number limits (inclusive; at most 10,000 integers).
2. Select **No repeats** for sampling without replacement, or deselect it for independent draws.
3. Select **Draw** to draw a number, or **Draw all remaining** for a random ordering of the remaining pool.
4. **New round** restores the pool and keeps the history. Changing limits or sampling mode also starts a new round.
5. **Clear history** clears the recorded draws without restoring the pool.
6. **Export history (CSV)** downloads up to the latest 10,000 recorded draws; the screen shows the latest 100.

The session is stored in this browser when local storage is available. There is no account, server-side storage, analytics or transmission of draw history by the application code. If browser storage is blocked, the session is temporary. Do not enter personal data in a shared classroom environment.

## Development

Serve the repository directory with a static HTTP server, or use GitHub Pages.
Run `node --test tests/*.test.cjs` with Node.js 22.
The draw logic uses uniform array index selection with Math.random and swap-and-pop removal. It is intended for educational use, not cryptographic or legally regulated lotteries.

## Greek / English and number-only groups

Select Ελληνικά or English from the language menu; the choice is stored locally when available. Group allocation uses the full inclusive numeric range, independently of draw history. Enter a group count (1–100, no more than the number of participants). Up to 1,000 numbers are supported; each appears exactly once, with group sizes differing by at most one. Export the allocation as a separate CSV. Groups are temporary and do not alter the draw pool. The app does not accept or store names or class rosters.

## Activity timer and classroom presentation

Choose countdown (1–1,440 whole minutes, with 1/3/5/10/15 minute presets) or stopwatch. Start, pause, resume or reset independently of numeric draws. The timer computes elapsed time rather than counting interval callbacks; it is temporary and resets when the page is reloaded. Optional sound is off by default and subject to browser audio permissions; a visual end notification remains available.

Open Presentation view to display the current draw, numeric groups or timer at larger sizes. Controls remain available in the presentation dialog. Native full screen is optional and may be unsupported on some browsers; the presentation dialog works separately when supported. Close or press Escape to return to the ordinary view.

## Offline use and installation

Open the app over HTTPS at least once with a working internet connection and wait for the offline-ready message. The service worker precaches the app shell; it does not cache unrelated sites or repositories. Draws, groups, timer and CSV export then work offline while browser storage remains available. External citation and release links still require a connection. Browser storage can be evicted; a fresh visit may be required. Install from the browser menu when available; on iOS, use Safari Share → Add to Home Screen. When a new shell is ready, close all Randomiser windows and reopen to activate the update. Developers must change the service worker VERSION whenever app shell files change.

## Accessibility and performance

Includes labeled form controls, visible keyboard focus, a skip link, minimum button heights, keyboard-scrollable history, localized status messages, reduced-motion and forced-colors styles, and timer polling only while running. These changes target accessibility; they are not a certification of WCAG 2.2 AA conformance. Manual assistive-technology and physical-device tests remain necessary.

## Browser and accessibility validation

Run `npm install --no-audit --no-fund --no-package-lock`, then `npx playwright install --with-deps chromium firefox webkit` and `npm run test:browser`. The suite covers Chromium, Firefox, WebKit and two emulated mobile profiles (Pixel 7 and iPhone 13). It uses a local test server under /randomiser/ to exercise the GitHub Pages subpath, downloads, language persistence, offline reload, timer, groups, presentation and axe-core checks in Greek and English. GitHub Actions uploads the browser report and failure traces.

Automated tests do not establish native installation, device compatibility or full WCAG 2.2 AA conformance. See [manual validation checklist](docs/manual-validation.md) for physical-device and assistive-technology checks.

## Version 1.1.0

- Explicit round lifecycle, bounded safe integer ranges and persistent session.
- Independent draw history and CSV export.
- Automated regression tests.
- Bilingual Greek/English UI and balanced number-only groups.
- Classroom presentation view, countdown and stopwatch with optional sound.
- Offline shell and installation support, accessibility improvements and offline unit tests.
- Browser test suite and accessibility audit tooling; real-device and assistive-technology checks remain necessary. Class lists are explicitly out of scope.

## Citation and licence

See [CITATION.cff](CITATION.cff), [releases](https://github.com/itzortzak/randomiser/releases) and [MIT licence](LICENSE). The earlier archived release (not v1.1.0) has DOI [10.5281/zenodo.18974863](https://doi.org/10.5281/zenodo.18974863).
