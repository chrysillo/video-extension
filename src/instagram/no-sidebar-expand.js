// Stops Instagram's side navigation from expanding when the pointer moves
// over it. Instagram widens the panel by setting an inline width on it
// (238px when open) and fading in the item labels; both are held at their
// collapsed state here. Clicks still work.
(() => {
  'use strict';

  if (window.top !== window) return;

  const MARK = 'data-nvl-sidebar';
  const NAV_LINKS = 'a[href="/reels/"], a[href="/explore/"], a[href="/direct/inbox/"]';
  // Instagram's collapsed width, used until the panel has been seen closed.
  const DEFAULT_COLLAPSED = 72;
  const OPEN_WIDTH = 200;

  let collapsed = DEFAULT_COLLAPSED;
  const style = document.createElement('style');

  const writeStyle = () => {
    style.textContent = `
      [${MARK}] {
        width: ${collapsed}px !important;
        min-width: 0 !important;
        overflow: hidden !important;
      }
      /* Item labels, which slide and fade in when the panel opens. */
      [${MARK}] a div[style*="translateX"] { display: none !important; }
    `;
    if (!style.isConnected) (document.head || document.documentElement).appendChild(style);
  };

  // The panel: the nearest ancestor of the nav links with an inline width.
  const panelAround = (link) => {
    for (let node = link.parentElement; node && node !== document.body; node = node.parentElement) {
      if (node.style.width) return node;
    }
    return null;
  };

  const update = () => {
    for (const link of document.querySelectorAll(NAV_LINKS)) {
      const panel = panelAround(link);
      if (!panel) continue;
      if (!panel.hasAttribute(MARK)) panel.setAttribute(MARK, '');
      // Learn the real collapsed width from the inline style when closed.
      const width = parseFloat(panel.style.width);
      if (width > 0 && width < OPEN_WIDTH && width !== collapsed) {
        collapsed = width;
        writeStyle();
      }
      return;
    }
  };

  writeStyle();
  setInterval(update, 500);
})();
