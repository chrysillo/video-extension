// Shared handling of YouTube's three-dots menus. Features register rules
// here instead of each watching the page for menus.
//
// - hideItem(rule): drop matching items. Applied to YouTube's data before a
//   menu is drawn (page data and API responses), and to drawn menus as a
//   fallback for items the data didn't cover.
// - autoPick(buttonSelector, rule): when the user clicks a button matching
//   buttonSelector and the menu it opens has a matching item, that item is
//   clicked for them without the menu being shown.
// - pick(menuButton, rule): the same, started from code: opens the menu
//   behind menuButton and picks the matching item.
//
// A rule gets { type, icon, text }: type is YouTube's name for the item
// (such as "menuServiceItemRenderer"), icon its icon name (such as
// "DOWNLOAD"), text its label. In drawn menus only text is known.
const YouTubeMenu = (() => {
  'use strict';

  const hideRules = [];
  const ITEM_TYPES = new Set([
    'menuServiceItemRenderer',
    'menuServiceItemDownloadRenderer',
    'menuNavigationItemRenderer',
    'toggleMenuServiceItemRenderer',
    'menuFlexibleItemRenderer',
    'downloadButtonRenderer',
    'listItemViewModel',
  ]);
  const POPUPS = 'tp-yt-iron-dropdown, yt-sheet-view-model, ytd-menu-popup-renderer';
  const DOM_ITEMS = 'yt-list-item-view-model, ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer';
  const HIDDEN_ITEM = 'nvl-menu-hidden';
  const HIDING_MENU = 'nvl-menu-invisible';
  const GIVE_UP_MS = 2500;

  const textOf = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (value.simpleText) return value.simpleText;
    if (value.content) return value.content;
    if (Array.isArray(value.runs)) return value.runs.map((run) => run.text).join('');
    return '';
  };

  // { type, icon, text } for a menu item in YouTube's data, or null.
  const describe = (entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
    const keys = Object.keys(entry);
    if (keys.length !== 1 || !ITEM_TYPES.has(keys[0])) return null;
    const type = keys[0];
    const body = entry[type] || {};
    if (type === 'menuFlexibleItemRenderer') {
      const inner = describe(body.menuItem) || describe(body.topLevelButton);
      return inner && { ...inner, type };
    }
    const icon = body.icon?.iconType ||
      body.leadingImage?.sources?.[0]?.clientResource?.imageName ||
      (type.includes('Download') || type.startsWith('download') ? 'DOWNLOAD' : null);
    return { type, icon, text: (textOf(body.text) || textOf(body.title)).trim() };
  };

  const shouldHide = (item) => hideRules.some((rule) => rule(item));

  const filterData = (node, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 200) return;
    if (Array.isArray(node)) {
      for (let i = node.length - 1; i >= 0; i--) {
        const item = describe(node[i]);
        if (item && shouldHide(item)) node.splice(i, 1);
        else filterData(node[i], depth + 1);
      }
      return;
    }
    for (const key in node) filterData(node[key], depth + 1);
  };

  const filterResponse = (data) => {
    if (hideRules.length && data && typeof data === 'object' && 'responseContext' in data) filterData(data);
    return data;
  };

  // API responses.
  const originalJson = Response.prototype.json;
  Response.prototype.json = function json() {
    return originalJson.call(this).then(filterResponse);
  };
  const originalParse = JSON.parse;
  JSON.parse = function parse(...args) {
    return filterResponse(originalParse.apply(this, args));
  };

  // Data built into the page.
  for (const name of ['ytInitialData', 'ytInitialPlayerResponse']) {
    let value;
    try {
      Object.defineProperty(window, name, {
        configurable: true,
        get: () => value,
        set: (next) => { value = filterResponse(next); },
      });
    } catch {}
  }

  // Drawn menus.
  const css = `
    .${HIDDEN_ITEM} { display: none !important; }
    html.${HIDING_MENU} tp-yt-iron-dropdown,
    html.${HIDING_MENU} tp-yt-iron-overlay-backdrop,
    html.${HIDING_MENU} yt-sheet-view-model {
      opacity: 0 !important;
    }
  `;

  const isShown = (el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };

  const domItem = (el) => ({ type: el.localName, icon: null, text: el.textContent.trim() });

  const clickTarget = (el) => el.querySelector('[role="menuitem"]') || el.closest('[role="menuitem"]') || el;

  const hideDrawnItems = () => {
    if (!hideRules.length) return;
    for (const el of document.querySelectorAll(`:is(${POPUPS}) :is(${DOM_ITEMS}):not(.${HIDDEN_ITEM})`)) {
      if (shouldHide(domItem(el))) el.classList.add(HIDDEN_ITEM);
    }
  };

  const start = () => {
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
    hideDrawnItems();
    new MutationObserver(hideDrawnItems).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();

  // Auto-picking.
  const pickers = [];
  let pending = null;

  const stopPending = () => {
    if (!pending) return;
    pending.observer.disconnect();
    clearTimeout(pending.timer);
    clearInterval(pending.poll);
    pending = null;
    document.documentElement.classList.remove(HIDING_MENU);
  };

  const checkPending = () => {
    if (!pending) return;
    const open = [...document.querySelectorAll(POPUPS)].filter(isShown);
    for (const menu of open) {
      for (const el of menu.querySelectorAll(DOM_ITEMS)) {
        if (pending.rule(domItem(el))) {
          stopPending();
          clickTarget(el).click();
          return;
        }
      }
    }
    // A menu without the item opened: show it as normal.
    if (open.some((menu) => !pending.alreadyOpen.has(menu))) stopPending();
  };

  const startPending = (rule) => {
    stopPending();
    document.documentElement.classList.add(HIDING_MENU);
    const observer = new MutationObserver(checkPending);
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
    pending = {
      rule,
      alreadyOpen: new Set([...document.querySelectorAll(POPUPS)].filter(isShown)),
      observer,
      timer: setTimeout(stopPending, GIVE_UP_MS),
      poll: setInterval(checkPending, 100),
    };
  };

  document.addEventListener('click', (event) => {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    const picker = pickers.find(({ buttonSelector }) => event.target.closest(buttonSelector));
    if (picker) startPending(picker.rule);
  }, true);

  return {
    hideItem: (rule) => { hideRules.push(rule); },
    autoPick: (buttonSelector, rule) => { pickers.push({ buttonSelector, rule }); },
    // Open the menu behind menuButton and pick the matching item, now.
    pick: (menuButton, rule) => {
      startPending(rule);
      menuButton.click();
    },
  };
})();
