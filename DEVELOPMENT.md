# Development
Needs Node.js 20+ and TypeScript (`tsc` on PATH; `npm install` then works through npm scripts).

- `npm run typecheck`, `npm test`, `npm run lint`
- `npm run build` (or `build:chrome`, `:edge`, `:brave`, `:firefox`, `:safari`)
- `npm run package` rebuilds and creates the ZIP (needs `zip` and `unzip`)
- `CHROME_PATH=/path/to/chrome python3 tests/e2e.py` runs the real-browser test (needs Python Playwright, a display, and port 8765)

Plain CSS is used instead of Tailwind: the project has no bundler and this keeps it dependency-free.
