// Toolbar popup: shows the version and reloads the extension from disk.
const versionLabel = document.getElementById('version');
const reloadButton = document.getElementById('reload');
const hint = document.getElementById('option-hint');

versionLabel.textContent = `v${chrome.runtime.getManifest().version}`;

reloadButton.addEventListener('click', () => {
  reloadButton.disabled = true;
  reloadButton.classList.add('spinning');
  hint.textContent = 'Reloading… refresh pages to apply';
  chrome.runtime.sendMessage({ type: 'reload-extension' });
});

// A switch for each feature marked inPopup in features.js, in one list.
// Everything else is always on.
const sitesBox = document.getElementById('sites');
const applyHint = document.getElementById('apply-hint');

// Page scripts read the switches from the site's localStorage as they
// start (see settings-bridge.js). Write it in open tabs now, so a single
// refresh applies a change.
const copyToOpenTabs = async (list) => {
  const urls = NVL_SITES.flatMap((site) => site.matches);
  const tabs = await chrome.tabs.query({ url: urls }).catch(() => []);
  await Promise.all(tabs.map((tab) => chrome.scripting.executeScript({
    target: { tabId: tab.id, allFrames: true },
    func: (value) => {
      try { localStorage.setItem('nvl-disabled', value); } catch {}
    },
    args: [JSON.stringify(list)],
  }).catch(() => {})));
};

const renderSwitches = async () => {
  const { [NVL_DISABLED_KEY]: stored = [] } = await chrome.storage.sync.get(NVL_DISABLED_KEY);
  const disabled = new Set(stored);
  const several = NVL_SITES.filter((site) => site.features.some((f) => f.inPopup)).length > 1;

  for (const site of NVL_SITES) {
    for (const feature of site.features.filter((f) => f.inPopup)) {
      const key = nvlFeatureKey(site.id, feature.id);
      const row = document.createElement('label');
      row.className = 'switch-row';
      const text = document.createElement('span');
      text.textContent = several ? `${site.name}: ${feature.label}` : feature.label;
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.className = 'switch';
      input.checked = !disabled.has(key);
      input.addEventListener('change', async () => {
        if (input.checked) disabled.delete(key);
        else disabled.add(key);
        await chrome.storage.sync.set({ [NVL_DISABLED_KEY]: [...disabled] });
        await copyToOpenTabs([...disabled]);
        applyHint.hidden = false;
      });
      row.append(text, input);
      sitesBox.append(row);
    }
  }
};

renderSwitches();
