#!/bin/sh
# Run on a Mac with Xcode installed. Creates an Xcode project from dist/safari.
set -e
cd "$(dirname "$0")/.."
xcrun safari-web-extension-converter dist/safari --project-location safari/xcode --app-name "Ad Blacker x Advanced Shield" --macos-only --no-open
echo "Project created in safari/xcode. Open it, choose your signing team, then press Run."
