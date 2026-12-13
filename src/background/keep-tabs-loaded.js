// Stops Brave unloading Facebook and Instagram tabs in the background to
// save memory. An unloaded tab reloads when you come back to it, which looks
// just like the site refreshing itself.

const SITE_URLS = [
  '*://*.facebook.com/*',
  '*://*.instagram.com/*',
];

const SITE_PATTERN = /^https?:\/\/([^/]+\.)?(facebook|instagram)\.com\//;

// Each site's "Tabs aren't unloaded" switch in the popup.
const keepLoadedOn = async (url) => {
  const site = url.match(SITE_PATTERN)?.[2];
  const { [NVL_DISABLED_KEY]: disabled = [] } = await chrome.storage.sync.get(NVL_DISABLED_KEY);
  return !disabled.includes(nvlFeatureKey(site, 'keep-loaded'));
};

const keepLoaded = async (tab) => {
  if (!tab.url || !SITE_PATTERN.test(tab.url)) return;
  const on = await keepLoadedOn(tab.url);
  if (tab.autoDiscardable === on) {
    chrome.tabs.update(tab.id, { autoDiscardable: !on }).catch(() => {});
  }
};

const keepAllLoaded = async () => {
  const tabs = await chrome.tabs.query({ url: SITE_URLS });
  tabs.forEach(keepLoaded);
};

chrome.runtime.onInstalled.addListener(keepAllLoaded);
chrome.runtime.onStartup.addListener(keepAllLoaded);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && NVL_DISABLED_KEY in changes) keepAllLoaded();
});
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url || changeInfo.status === 'complete') keepLoaded(tab);
});

// The popup's reload button. Reloading picks up new code from disk; pages
// already open keep the old scripts until they're refreshed.
chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === 'reload-extension') chrome.runtime.reload();
});
