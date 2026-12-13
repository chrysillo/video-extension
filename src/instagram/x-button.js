// Adds an X button just right of a ⋯ button, on the same row. The X opens
// the ⋯ menu without showing it and clicks one of its items, so it takes a
// single click; the ⋯ keeps working as before. Each feature says which ⋯
// buttons and which item.
//
// addInstagramXButton({ name, more, items, title })
// - name: short id, used for the button's class.
// - more: selector for the ⋯ icon (the svg inside the ⋯ button).
// - items: menu item labels to pick, first match wins.
// - title: tooltip on the X.
// - onlyIf: optional test of the ⋯ button; the X is added only where it
//   passes (checked again as the page changes).
(() => {
  'use strict';

  const { addStyle, isShown, onDomChange, pickFromMenu, createXButton, X_BUTTON_CLASS } = NoVideoLoop;

  // The box holding a ⋯ and its X: kept to one row so the X doesn't wrap
  // under the ⋯.
  const ROW_CLASS = 'nvl-ig-x-row';
  const HIDING_MENU = 'nvl-ig-menu-invisible';
  const GIVE_UP_MS = 3000;
  // Marks what Instagram adds to the page between the click and the pick:
  // the menu (a dialog in some versions, a dropdown in others) and its
  // backdrop. Hidden while picking; unmarked again afterwards.
  const NEW_LAYER = 'data-nvl-ig-menu-layer';
  // Fewest items an open menu has once drawn: a menu with this many and no
  // match doesn't have the item (posts from accounts you follow, ads).
  const MIN_MENU_ITEMS = 3;

  // Watches what's added while a pick runs.
  const watchNewLayers = () => {
    const layers = new Set();
    const observer = new MutationObserver((records) => {
      for (const { addedNodes } of records) {
        for (const node of addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE || node.closest('main, article')) continue;
          node.setAttribute(NEW_LAYER, '');
          layers.add(node);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    // Dialogs open before the click (a post opened in a popup) aren't ours.
    const before = new Set(document.querySelectorAll('[role="dialog"], [role="menu"]'));
    const roots = () => [
      ...layers,
      ...[...document.querySelectorAll('[role="dialog"], [role="menu"]')].filter((d) => !before.has(d)),
    ];
    const stop = () => {
      observer.disconnect();
      for (const layer of layers) layer.removeAttribute(NEW_LAYER);
      layers.clear();
    };
    return { roots, stop };
  };

  // The item labelled with one of labels in what was added; null while the
  // menu isn't drawn yet; false once it's drawn without one, so it's shown
  // at once instead of after the wait.
  const findItem = (labels, roots) => {
    let drawnItems = 0;
    const seen = new Set();
    for (const root of roots) {
      for (const el of [root, ...root.querySelectorAll('span, div')]) {
        if (seen.has(el) || el.firstElementChild || !isShown(el)) continue;
        seen.add(el);
        const text = el.textContent.trim();
        if (!text) continue;
        if (labels.includes(text.toLowerCase())) {
          return el.closest('[role="button"], [role="menuitem"], button, a, [tabindex]') || el;
        }
        drawnItems++;
      }
    }
    return drawnItems >= MIN_MENU_ITEMS ? false : null;
  };

  let styled = false;
  const addOwnStyle = () => {
    if (styled) return;
    styled = true;
    addStyle(`
      .${X_BUTTON_CLASS} {
        width: 32px;
        height: 32px;
        margin: 0 2px;
        color: rgb(var(--ig-primary-text, 0, 0, 0));
        font-size: 16px;
      }
      .${ROW_CLASS} {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        width: auto !important;
      }
      [${NEW_LAYER}] {
        opacity: 0 !important;
      }
    `);
  };

  const addInstagramXButton = ({ name, more, items, title, onlyIf = () => true }) => {
    const kind = `nvl-ig-x-${name}`;
    const labels = items.map((label) => label.toLowerCase());
    // ⋯ button -> its X
    const added = new WeakMap();

    const update = () => {
      for (const icon of document.querySelectorAll(more)) {
        const button = icon.closest('[role="button"], button');
        if (!button?.parentElement || added.get(button)?.isConnected || !onlyIf(button)) continue;
        const x = createXButton({
          kind,
          title,
          onClick: () => {
            const layers = watchNewLayers();
            // Unmarked once the pick is done either way, so a menu shown
            // after all isn't left half hidden.
            setTimeout(layers.stop, GIVE_UP_MS);
            pickFromMenu({
              open: () => button.click(),
              find: () => {
                const found = findItem(labels, layers.roots());
                // Shown at once when giving up; kept hidden a moment after
                // a pick, while the menu closes.
                if (found === false) layers.stop();
                else if (found) setTimeout(layers.stop, 400);
                return found;
              },
              hidingClass: HIDING_MENU,
              giveUpMs: GIVE_UP_MS,
            });
          },
        });
        added.set(button, x);
        button.parentElement.classList.add(ROW_CLASS);
        button.after(x);
      }
    };

    addOwnStyle();
    onDomChange(update);
    if (document.readyState !== 'loading') update();
  };

  Object.assign(NoVideoLoop, { addInstagramXButton });
})();
