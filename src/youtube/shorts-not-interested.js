// Turn the three-dots menu button on Shorts tiles (home feed, shelves,
// search) into an X that marks the Short "Not interested" in one click.
// Menus on regular videos are left alone.
(() => {
  'use strict';

  const TILE_BUTTONS = ':is(ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2) button';
  // The three-dots button is the tile's only button without text; others,
  // such as Undo after marking a Short, keep their own look.
  const MARK = 'nvl-shorts-x';
  const MENU_BUTTON = `button.${MARK}`;

  const markButtons = () => {
    for (const button of document.querySelectorAll(TILE_BUTTONS)) {
      button.classList.toggle(MARK, button.textContent.trim() === '');
    }
  };

  YouTubeMenu.autoPick(MENU_BUTTON, ({ text }) => text.toLowerCase() === 'not interested');

  const css = `
    ${MENU_BUTTON} { position: relative !important; }
    ${MENU_BUTTON} > * { visibility: hidden !important; }
    ${MENU_BUTTON}::after {
      content: "\\2715";
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      font-weight: 600;
      line-height: 1;
      color: inherit;
      pointer-events: none;
    }
  `;

  const start = () => {
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
    markButtons();
    new MutationObserver(markButtons).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
