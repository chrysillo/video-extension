# Browser (background)

Runs in the extension's background worker, not on the page.

- Facebook and Instagram tabs are marked so the browser (such as Brave) doesn't unload them in the background to save memory. An unloaded tab reloads when you come back, which looks like the site refreshing itself.
- This is applied:
  - to every open Facebook and Instagram tab when the extension is installed or updated, and when the browser starts;
  - to a tab whenever it goes to a new address or finishes loading on one of those sites.
- Tabs on other sites are left alone.
- Each site's "Tabs aren't unloaded in the background" switch turns this off for that site.

## Toolbar popup

- Clicking the extension's toolbar icon opens a small popup showing the version.
- Its settings button opens the settings page.
- Its small reload button (circular arrow) reloads the extension from its folder on disk, so code changes take effect without going to the extensions page.
- Open pages aren't refreshed. They keep the old code until you refresh them yourself.

## Settings page

- Opens in its own tab, from the popup's settings button or the extension's Options in the browser.
- It lists switches for a few Instagram features (those marked `inSettings` in `src/features.js`). Every other feature is always on.
- Everything is on until switched off. Switches are saved with the browser's synced settings.
- A switch takes effect on pages opened or refreshed after the change; "Refresh open pages to apply" appears as a reminder.

## Switching features on and off

- `src/features.js` lists every feature per site and the files it needs; `manifest.json` loads all of them, in that order (a test checks they match).
- Switched-off features are saved in the browser's synced settings, and copied into the site's own storage: by a small script on each page load, and straight into open tabs when a switch changes.
- A feature with a switch reads that storage as it starts and does nothing when switched off. Stylesheets do the same through a `data-nvl-off` attribute on the page.
- A change applies when the page is refreshed.
