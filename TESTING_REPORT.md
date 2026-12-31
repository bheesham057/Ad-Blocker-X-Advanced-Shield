# Testing report (31 December 2026)

## Passed
- TypeScript strict check, lint, builds for all five targets with path validation
- 10 unit tests (`npm test`): levels, unique IDs, input validation, storage repair, concurrent updates, popup modes
- 20 browser checks (`tests/e2e.py`) in ungoogled Chromium 159 with local test servers: both original errors gone; each level's blocking; link cleaning; GPC header; trusted site; off switch; blocked site and exception; rapid level switching; statistics; UI actions; no manifest or runtime errors
- `web-ext lint` on the Firefox build
- Both original errors were reproduced on the old build first

## Failed
None in the final run.

## Not tested
- Branded Chrome, Edge, Brave; running Firefox or Safari
- Cookie header removal and third-party beacon blocking on live traffic (rules are accepted by the browser)
- Real websites, store review, screen reader use
- Extension restart after a full browser restart

## Check by hand
Install, visit a few news sites, confirm sign-ins and videos work at your chosen level.

## Known limitations
- Small built-in domain list
- Popup protection covers script popups only, not ordinary links that open new tabs
- Embedded frames from other sites on a trusted page may still get popup protection and ad hiding
- Page changes apply after reload
- ADVANCED can break sign-ins, payments and embeds
