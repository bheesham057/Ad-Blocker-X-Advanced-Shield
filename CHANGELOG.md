# Changelog
## 2.0.0
Fixed
- Duplicate rule ID crash (overlapping updates)
- `background.scripts` in the Manifest V3 build
- Off and trusted sites did not stop popup blocking or ad hiding
- Header changes were counted as blocked requests (old totals may be inflated); simultaneous counts could be lost
- Ad hiding matched unrelated elements such as `upload-slot`
- Trusted sites did not cover the page visit itself
- ADVANCED described cookie controls it did not apply; FREE described redirect blocking it did not do

Added
- New interface, settings and dashboard page, icons, custom rules, activity log, link cleaning, popunder domains, per-level popup modes, confirmations

Removed
- `tabs` permission; unused `siteOverrides` setting
