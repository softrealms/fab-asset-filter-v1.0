<p align="center">
  <img src="icons/icon128.png" alt="Fab Filter" width="128" height="128">
</p>

<h1 align="center">Fab Filter</h1>

<p align="center">
  A Chrome extension that adds missing filter features to <a href="https://fab.com">fab.com</a> — hide assets you already own and highlight free ones you haven't claimed yet.
</p>

<p align="center">
  <a href="#installation">Installation</a> •
  <a href="#features">Features</a> •
  <a href="#usage">Usage</a> •
  <a href="#faq">FAQ</a> •
  <a href="#contributing">Contributing</a> •
  <a href="#support">Support</a>
</p>

---

## Why?

Fab is great, but it's missing a basic "Hide Owned" filter. After scrolling past hundreds of assets I already own for the hundredth time, I decided to fix it myself.

It also highlights free assets you haven't claimed yet with a green border and "FREE" badge, so you never miss a freebie.

## Features

- **Hide Owned Assets** — Filters out assets already in your library from the browse grid. Fab doesn't offer this natively.
- **Highlight Unclaimed Free Assets** — Adds a green border to free assets you haven't claimed, making them easy to spot.
- **Draggable Floating Panel** — A compact control panel that appears on fab.com pages. Drag it wherever you want.
- **Persistent Settings** — Your preferences (filters, panel position) are saved automatically and restored on next visit.
- **Dynamic Content Support** — Automatically detects new assets as you scroll (infinite scroll / lazy loading).
- **Lightweight** — No external API calls, no tracking, no analytics. Everything runs locally in your browser.
- **Privacy-First** — Zero data collection. See our [Privacy Policy](PRIVACY_POLICY.md).

## Installation

### Chrome Web Store

*(Coming soon)*

### Manual Installation (Developer Mode)

1. Download this repository (Code → Download ZIP) and extract it, or clone:
   ```bash
   git clone https://github.com/softrealms/fab-asset-filter-v1.0.git
   ```

2. Load in Chrome:
   - Open `chrome://extensions/`
   - Enable **Developer mode** (toggle in top-right)
   - Click **Load unpacked**
   - Select the downloaded folder (the one containing `manifest.json`)

3. Navigate to [fab.com](https://fab.com) — the floating panel will appear automatically.



## Usage

1. Visit any page on [fab.com](https://fab.com)
2. A floating **Fab Filter** panel appears in the top-right corner
3. Toggle the filters:
   - **Hide Owned Assets** — hides assets marked "Saved in My Library"
   - **Highlight Unclaimed Free** — adds a green border to free assets you don't own
4. Click **Refresh** if new assets load and aren't detected
5. Drag the panel by its header to reposition it

### Tips

- For best performance, run the script on a single product type or category page (e.g., 3D assets or Game Templates) instead of the full marketplace.
- The extension detects dynamically loaded content automatically via MutationObserver
- Panel position is saved per session — drag it once and it stays
- Enable browser hardware acceleration for best performance on pages with 500+ assets



## How It Works

The extension injects a content script into fab.com pages that:

1. Scans the page for asset cards by finding links to `/listings/`
2. Walks up the DOM to find each card's container element
3. Reads the text content of each card to detect ownership ("Saved in My Library") and price ("Free")
4. Applies CSS `display: none` to hide owned assets when the filter is enabled
5. Adds a CSS class with a green `box-shadow` to highlight unclaimed free assets
6. Uses a `MutationObserver` to automatically re-apply filters when new content loads (infinite scroll)

No API calls are made. No data leaves your browser. The extension only reads the DOM of pages you're actively viewing on fab.com.

## Permissions Explained

| Permission | Why |
|---|---|
| `storage` | Save your filter preferences and panel position locally |
| `activeTab` | Apply filters on the current fab.com tab |
| `host_permissions` (fab.com) | Inject the filter UI and content script on Fab pages only |

## FAQ

**Q: Does this extension access my Fab account?**
A: No. It reads the page DOM to detect which assets are marked as owned. It never accesses your credentials, cookies, or account data.

**Q: Will this get my account banned?**
A: The extension only manipulates the visual display of the page in your browser (hiding/highlighting elements). It doesn't automate any actions, scrape data, or make API calls. This is equivalent to using browser DevTools to hide elements.

**Q: The panel isn't showing up?**
A: Make sure you're on `fab.com` (not a subdomain like `dev.fab.com`). Try refreshing the page. Check that the extension is enabled in `chrome://extensions/`.

**Q: Assets aren't being detected correctly?**
A: Fab loads assets dynamically as you scroll. Wait for the page to fully load, then click **Refresh** in the panel. If Fab changes their DOM structure, the extension may need an update.

**Q: Does it work on Firefox / Edge / Safari?**
A: Currently Chrome only. Edge (Chromium-based) may work with manual installation. Firefox and Safari are not supported yet.

**Q: The count seems wrong?**
A: Fab uses infinite scroll — only assets currently in the DOM are counted. Scroll down to load more, then click Refresh.

## Development

Source code is included in `src/`. To modify and rebuild:

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- npm

### Setup

```bash
npm install
```

### Build

```bash
# Production build (minified)
npm run build

# Development build (with source maps)
npm run build:dev

# Watch mode (auto-rebuild on changes)
npm run watch
```

### Project Structure

```
fab-filter/
├── manifest.json           # Chrome extension manifest (Manifest V3)
├── package.json            # Dependencies and build scripts
├── tsconfig.json           # TypeScript configuration
├── webpack.config.js       # Webpack build configuration
├── icons/                  # Extension icons (16, 32, 48, 128px)
├── src/                    # Source code (TypeScript)
│   ├── background/
│   │   └── background.ts  # Service worker (settings management)
│   ├── content/
│   │   └── content.ts     # Content script (filtering logic)
│   └── popup/
│       ├── popup.html      # Extension popup UI
│       ├── popup.css       # Popup styles
│       └── popup.ts        # Popup controller
└── dist/                   # Built extension (ready to load in Chrome)
    ├── background/
    │   └── background.js
    ├── content/
    │   └── content.js
    └── popup/
        ├── popup.html
        ├── popup.css
        └── popup.js
```

### Tech Stack

- **TypeScript** — Type-safe development
- **Webpack** — Bundling & build
- **Chrome Manifest V3** — Modern extension architecture

## Contributing

Contributions are welcome! Here's how:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Install dependencies: `npm install`
4. Make your changes in `src/`
5. Build: `npm run build`
6. Test manually by reloading the extension in Chrome
7. Commit: `git commit -m "Add my feature"`
8. Push: `git push origin feature/my-feature`
9. Open a Pull Request

### Reporting Bugs

Open an [issue](https://github.com/softrealms/fab-asset-filter-v1.0/issues) with:
- Browser version
- Extension version
- Steps to reproduce
- Expected vs actual behavior
- Screenshots if applicable

## Privacy

This extension collects **zero data**. No analytics, no tracking, no external requests. Your filter preferences are stored locally in your browser using Chrome's storage API and never leave your device.

Full details: [PRIVACY_POLICY.md](PRIVACY_POLICY.md)

## Disclaimer

This is an unofficial community tool. **Not affiliated with, endorsed by, or associated with Epic Games or Fab.**

This extension operates entirely within your browser. It does not make API calls, scrape data, automate actions, or access your account credentials. It only modifies the visual display of pages you are actively viewing — functionally equivalent to using browser DevTools to hide page elements.

While we believe this falls within normal browser extension usage, **use this extension at your own discretion and risk.** We make no guarantees regarding compliance with Fab's Terms of Service. You are responsible for reviewing and complying with [Fab's Terms of Service](https://www.fab.com/terms-of-service) and [Epic Games' Terms of Service](https://www.epicgames.com/site/en-US/tos).

## License

This project is licensed under the [GNU Lesser General Public License v3.0](LICENSE) (LGPL-3.0).

## Support

If this extension saved you time, consider supporting development:

[![PayPal](https://img.shields.io/badge/PayPal-Support-blue?logo=paypal)](https://paypal.me/softrealms)

---

Made for the Unreal Engine community
