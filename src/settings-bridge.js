// Copies the settings page's switched-off features into the site's localStorage,
// where the page scripts (which can't reach the extension's settings) read
// them as they start. Runs in the extension's own context on each page
// load; the settings page also writes open tabs straight away when a switch
// changes, so one refresh applies it.
chrome.storage.sync.get('disabled').then(({ disabled = [] }) => {
  try {
    localStorage.setItem('nvl-disabled', JSON.stringify(disabled));
  } catch {}
});
