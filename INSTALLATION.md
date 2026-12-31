# Installation

Unzip the download first. Keep the folder somewhere permanent: the browser reads the extension from it.

## Chrome
1. Open `chrome://extensions`.
2. If an older Ad Blacker is listed, click **Remove** (this also clears its old settings).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the `dist/chrome` folder.
5. Click the puzzle icon in the toolbar and pin **Ad Blacker x Advanced Shield**.
6. Reload any pages that were already open.

## Edge and Brave
Same steps at `edge://extensions` (folder `dist/edge`) or `brave://extensions` (folder `dist/brave`).

## Firefox (temporary)
Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and pick `dist/firefox/manifest.json`. It is removed when Firefox closes. Permanent use needs Mozilla signing. If the popup asks for site access, click **Allow**.

## Safari (Mac only)
Install Xcode, then run `sh safari/convert-safari.sh` in Terminal from the project folder, open the project it creates, sign it and press Run.
