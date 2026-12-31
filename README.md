<!-- ============ HEADER ============ -->
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,14,24,18&height=220&section=header&text=Ad%20Blacker%20x%20Advanced%20Shield&fontSize=36&fontColor=F8FAFC&animation=fadeIn&fontAlignY=35&desc=Browser%20extension%20for%20ad%2C%20tracker%20and%20popup%20blocking&descAlignY=58&descSize=17" alt="Ad Blacker x Advanced Shield banner" />
</p>

<!-- <p align="center">
  <img src="assets/icons/icon-128.png" alt="Extension icon" width="96" />
</p> -->

<p align="center">
  <img src="https://img.shields.io/badge/Version-2.0.0-A78BFA?style=for-the-badge&labelColor=0F172A" alt="Version" />
  <img src="https://img.shields.io/badge/Manifest-V3-7E22CE?style=for-the-badge&labelColor=0F172A" alt="Manifest" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">
  <a href="#-screenshots">Screenshots</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-protection-levels">Levels</a> ·
  <a href="#-installation">Install</a> ·
  <a href="#-custom-rules">Custom rules</a> ·
  <a href="#-limitations">Limitations</a> ·
  <a href="#-connect">Connect</a>
</p>

<p align="center">
  <img src="assets/thumbinals/thumbinal.png" alt="Ad Blacker x Advanced Shield thumbnail" width="100%" />
</p>

---

## 📸 Screenshots

### Extension in action
<p align="center">
  <img src="assets/thumbinals/Extension%20Working.png" alt="Extension working in the browser" width="100%" />
</p>

<table>
  <tr>
    <td width="50%" align="center" valign="top"><img src="assets/thumbinals/Dashboard.png" alt="Dashboard" width="100%" /><br><b>Dashboard</b></td>
    <td width="50%" align="center" valign="top"><img src="assets/thumbinals/Protection.png" alt="Protection levels" width="100%" /><br><b>Protection levels</b></td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><img src="assets/thumbinals/website.png" alt="Trusted and blocked sites" width="100%" /><br><b>Trusted and blocked sites</b></td>
    <td width="50%" align="center" valign="top"><img src="assets/thumbinals/custom.png" alt="Custom rules" width="100%" /><br><b>Custom rules</b></td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><img src="assets/thumbinals/privecy.png" alt="Privacy settings" width="100%" /><br><b>Privacy settings</b></td>
    <td width="50%" align="center" valign="top"><img src="assets/thumbinals/general.png" alt="General settings" width="100%" /><br><b>General settings</b></td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><img src="assets/thumbinals/about.png" alt="About page" width="100%" /><br><b>About page</b></td>
  </tr>
</table>

---

## ✨ Features

- 🛡️ **Four protection levels**, from basic to maximum
- 🚫 **Ad and tracker blocking** using the browser's built-in request filtering
- 🪟 **Popup protection** for script-opened windows
- 🧹 **Link cleaning** that removes tracking tags such as `utm_source` and `fbclid`
- ✅ **Trusted sites, blocked sites and custom rules**
- 📊 **Dashboard** with block counts and recent activity (Chromium, unpacked install)
- 🌓 **Light and dark themes**
- 🔒 **Private by design:** no account, no analytics, no data sent anywhere

---

## 🎚️ Protection Levels

| Level | Name | What it does |
| :--- | :--- | :--- |
| **ON** | Basic | Major ad networks and unprompted popups |
| **FREE** | Standard | Adds more ad networks, common trackers and ad box hiding |
| **MID** | Enhanced | Adds link shorteners, popunder networks, link cleaning and one popup per click |
| **ADVANCED** | Maximum | Adds fingerprinting domains, third-party cookie removal, beacon blocking and same-site popups only |

> ⚠️ ADVANCED can break some sign-ins, payments and embedded videos.

---

## 📦 Installation

Click **Code → Download ZIP** on this page and unzip it.

### Chrome, Edge, Brave
1. Open `chrome://extensions`, `edge://extensions` or `brave://extensions`
2. Turn on **Developer mode**
3. Click **Load unpacked**
4. Choose `dist/chrome`, `dist/edge` or `dist/brave`
5. Pin the extension and reload open pages

### Firefox (temporary)
Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick `dist/firefox/manifest.json`.

### Safari
Needs a Mac with Xcode. Run `sh safari/convert-safari.sh`. This has not been tested yet.

---

## ✍️ Custom Rules

```
! Lines starting with ! are notes
||ads.example.com^
/banners/
@@||example.org^
```

---

## 🛠️ Development

```bash
npm install
npm test
npm run build
```

Built with **TypeScript, HTML, CSS** and WebExtension Manifest V3. More details: [Architecture](ARCHITECTURE.md) · [Development](DEVELOPMENT.md) · [Testing report](TESTING_REPORT.md) · [Privacy](PRIVACY.md) · [Compatibility](BROWSER_COMPATIBILITY.md)

---

## ⚠️ Limitations

- The built-in list has about 40 domains, so it is not a full filter-list blocker
- Block counts do not update in store-installed versions or in Firefox
- Tested in Chromium; not yet tested in branded Chrome, Edge, Brave, Firefox or Safari by the automated tests

---

## 📫 Connect

**Dev By: Bheesham057 * PahechanCoding :>**

<p align="center">
  <a href="https://github.com/bheesham057"><img src="https://img.shields.io/badge/GitHub-bheesham057-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" /></a>
  <a href="https://linkedin.com/in/bheesham057"><img src="https://img.shields.io/badge/LinkedIn-bheesham057-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" /></a>
  <a href="https://www.youtube.com/@bheesham057"><img src="https://img.shields.io/badge/YouTube-PahechanCoding-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube" /></a>
  <a href="mailto:bheesham057@gmail.com"><img src="https://img.shields.io/badge/Email-Contact-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email" /></a>
</p>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,14,24,18&height=110&section=footer" alt="footer" />
</p>
