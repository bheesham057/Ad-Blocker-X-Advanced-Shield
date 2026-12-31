# Architecture
The popup and settings page only write `storage.local`. The background worker reacts by replacing its dynamic rules and re-registering content scripts.

- `src/shared`: types, rule construction, storage, config
- `src/background`: applies protection, records statistics
- `src/content`: popup guard (page context) and cosmetic CSS
- `src/popup`, `src/options`, `src/ui`: interface

## Why duplicate IDs cannot happen
Each rule purpose has a fixed ID (`RULE_ID` in `rules.ts`); custom rules start at 100. Updates run one at a time through a queue, remove every existing and incoming ID, and are checked for uniqueness. If the browser refuses an update, it is retried without custom rules and link cleaning, and the UI shows a message.

## Priorities
Trusted sites 1000, custom exceptions 5, header changes 3, your blocks 2, built-in blocks and link cleaning 1.

## Levels
| Level | Domains | Extra |
|---|---|---|
| ON | 8 | popup guard |
| FREE | 25 | ad box hiding |
| MID | 36 | link cleaning, one popup per click |
| ADVANCED | 40 | third-party cookie removal, third-party beacon blocking, same-site popups only |
