// Adds an X button next to the three-dots button on a kind of video tile.
// The X picks one item from the tile's menu in a single click (see
// youtubeMenu.pick); the three dots keep working as before. Each feature
// says which tiles, on which pages, and which item.
//
// addYouTubeXButton({ name, tiles, pages, items, title, afterMenu })
// - name: short id, used for the button's class.
// - tiles: selector for the tiles that get an X.
// - pages: optional test of location.pathname; all pages when left out.
// - items: menu item labels to pick, first match wins.
// - title: tooltip on the X.
// - afterMenu: true puts the X after the three dots instead of before.
(() => {
  'use strict';

  const { addStyle, onDomChange, createXButton, X_BUTTON_CLASS, youtubeMenu } = NoVideoLoop;

  // Buttons over the thumbnail (Watch later, Add to queue) aren't the menu.
  const NOT_MENU = 'a, yt-thumbnail-view-model, ytd-thumbnail';
  // The wrapper around the three-dots button that the X goes next to.
  const WRAPPERS = 'button-view-model, yt-button-shape, ytd-menu-renderer, yt-icon-button';

  let styled = false;
  const addOwnStyle = () => {
    if (styled) return;
    styled = true;
    addStyle(`
      .${X_BUTTON_CLASS} {
        width: 36px;
        height: 36px;
        margin: 0;
        color: #0f0f0f;
        font-size: 18px;
        vertical-align: middle;
      }
      html[dark] .${X_BUTTON_CLASS} { color: #f1f1f1; }
    `);
  };

  // The three-dots button is the tile's button without text; others, such
  // as Undo after an item is used, are left alone.
  const isMenuButton = (button) =>
    !button.classList.contains(X_BUTTON_CLASS) &&
    button.textContent.trim() === '' &&
    !button.parentElement?.closest(NOT_MENU);

  const addYouTubeXButton = ({ name, tiles, pages = () => true, items, title, afterMenu = false }) => {
    const kind = `nvl-x-${name}`;
    const labels = items.map((label) => label.toLowerCase());
    const rule = ({ text }) => labels.includes(text.toLowerCase());
    // three-dots button -> its X
    const added = new WeakMap();

    const update = () => {
      if (!pages(location.pathname)) {
        for (const x of document.querySelectorAll(`.${kind}`)) x.remove();
        return;
      }
      for (const button of document.querySelectorAll(`:is(${tiles}) button`)) {
        if (added.get(button)?.isConnected || !isMenuButton(button)) continue;
        const anchor = button.parentElement?.closest(WRAPPERS) || button;
        if (!anchor.parentElement || !anchor.closest(tiles)) continue;
        const x = createXButton({ kind, title, onClick: () => youtubeMenu.pick(button, rule) });
        added.set(button, x);
        if (afterMenu) anchor.after(x);
        else anchor.before(x);
      }
    };

    const start = () => {
      addOwnStyle();
      update();
      onDomChange(update);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  };

  Object.assign(NoVideoLoop, { addYouTubeXButton });
})();
