// Adds an X button next to the three-dots button on a kind of video tile.
// The X picks one item from the tile's menu in a single click (see
// YouTubeMenu.pick); the three dots keep working as before. Each feature
// says which tiles, on which pages, and which item.
//
// YouTubeXButton({ name, tiles, pages, items, title })
// - name: short id, used for the button's class.
// - tiles: selector for the tiles that get an X.
// - pages: optional test of location.pathname; all pages when left out.
// - items: menu item labels to pick, first match wins.
// - title: tooltip on the X.
const YouTubeXButton = (() => {
  'use strict';

  // Buttons over the thumbnail (Watch later, Add to queue) aren't the menu.
  const NOT_MENU = 'a, yt-thumbnail-view-model, ytd-thumbnail';
  // The wrapper around the three-dots button that the X goes in front of.
  const WRAPPERS = 'button-view-model, yt-button-shape, ytd-menu-renderer, yt-icon-button';
  const X_CLASS = 'nvl-x-button';

  const css = `
    .${X_CLASS} {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      width: 36px;
      height: 36px;
      margin: 0;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: transparent;
      color: #0f0f0f;
      font-size: 18px;
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
      vertical-align: middle;
    }
    html[dark] .${X_CLASS} { color: #f1f1f1; }
    .${X_CLASS}:hover { background: rgba(128, 128, 128, 0.2); }
  `;

  let styled = false;
  const addStyle = () => {
    if (styled) return;
    styled = true;
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  };

  return ({ name, tiles, pages = () => true, items, title }) => {
    const kind = `nvl-x-${name}`;
    const labels = items.map((label) => label.toLowerCase());
    const rule = ({ text }) => labels.includes(text.toLowerCase());
    // three-dots button -> its X
    const added = new WeakMap();

    // The three-dots button is the tile's button without text; others, such
    // as Undo after an item is used, are left alone.
    const isMenuButton = (button) =>
      !button.classList.contains(X_CLASS) &&
      button.textContent.trim() === '' &&
      !button.parentElement?.closest(NOT_MENU);

    const makeX = (menuButton) => {
      const x = document.createElement('button');
      x.type = 'button';
      x.className = `${X_CLASS} ${kind}`;
      x.textContent = '✕';
      x.title = title;
      x.setAttribute('aria-label', title);
      x.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        YouTubeMenu.pick(menuButton, rule);
      });
      return x;
    };

    const update = () => {
      const active = pages(location.pathname);
      for (const x of document.querySelectorAll(`.${kind}`)) {
        if (!active || !x.isConnected) x.remove();
      }
      if (!active) return;
      for (const button of document.querySelectorAll(`:is(${tiles}) button`)) {
        if (!isMenuButton(button)) continue;
        const existing = added.get(button);
        if (existing?.isConnected) continue;
        const anchor = button.parentElement?.closest(WRAPPERS) || button;
        if (!anchor.parentElement || !anchor.closest(tiles)) continue;
        const x = makeX(button);
        added.set(button, x);
        anchor.before(x);
      }
    };

    const start = () => {
      addStyle();
      update();
      new MutationObserver(update).observe(document.documentElement, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  };
})();
