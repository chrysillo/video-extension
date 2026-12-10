// Adds an X button just right of a ⋯ button, on the same row. The X opens the ⋯ menu without
// showing it and clicks one of its items, so it takes a single click; the ⋯
// keeps working as before. Each feature says which ⋯ buttons and which item.
//
// InstagramXButton({ name, more, items, title })
// - name: short id, used for the button's class.
// - more: selector for the ⋯ icon (the svg inside the ⋯ button).
// - items: menu item labels to pick, first match wins.
// - title: tooltip on the X.
const InstagramXButton = (() => {
  'use strict';

  const X_CLASS = 'nvl-ig-x-button';
  // The box holding a ⋯ and its X: kept to one row so the X doesn't wrap
  // under the ⋯.
  const ROW_CLASS = 'nvl-ig-x-row';
  const HIDING_MENU = 'nvl-ig-menu-invisible';
  const GIVE_UP_MS = 3000;

  const css = `
    .${X_CLASS} {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      width: 32px;
      height: 32px;
      margin: 0 2px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: transparent;
      color: rgb(var(--ig-primary-text, 0, 0, 0));
      font-size: 16px;
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
    }
    .${ROW_CLASS} {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      width: auto !important;
    }
    .${X_CLASS}:hover { background: rgba(128, 128, 128, 0.2); }
    html.${HIDING_MENU} [role="dialog"],
    html.${HIDING_MENU} body > div:not(:has(main)):has([role="dialog"]) {
      opacity: 0 !important;
    }
  `;

  let styled = false;
  const addStyle = () => {
    if (styled) return;
    styled = true;
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  };

  const isShown = (el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };

  // A visible menu item whose label is one of labels.
  const findItem = (labels) => {
    for (const span of document.querySelectorAll('[role="dialog"] span, [role="menu"] span')) {
      if (span.firstElementChild || !labels.includes(span.textContent.trim().toLowerCase())) continue;
      const item = span.closest('[role="button"], [role="menuitem"], button');
      if (item && !item.classList.contains(X_CLASS) && isShown(item)) return item;
    }
    return null;
  };

  let pending = null;
  const stopPending = () => {
    if (!pending) return;
    pending.observer.disconnect();
    clearTimeout(pending.timer);
    clearInterval(pending.poll);
    pending = null;
    document.documentElement.classList.remove(HIDING_MENU);
  };

  const pick = (moreButton, labels) => {
    stopPending();
    document.documentElement.classList.add(HIDING_MENU);
    const check = () => {
      const item = findItem(labels);
      if (!item) return;
      stopPending();
      item.click();
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    pending = { observer, timer: setTimeout(stopPending, GIVE_UP_MS), poll: setInterval(check, 100) };
    moreButton.click();
  };

  return ({ name, more, items, title }) => {
    const kind = `nvl-ig-x-${name}`;
    const labels = items.map((label) => label.toLowerCase());
    // ⋯ button -> its X
    const added = new WeakMap();

    const update = () => {
      for (const icon of document.querySelectorAll(more)) {
        const button = icon.closest('[role="button"], button');
        if (!button?.parentElement || added.get(button)?.isConnected) continue;
        const x = document.createElement('button');
        x.type = 'button';
        x.className = `${X_CLASS} ${kind}`;
        x.textContent = '✕';
        x.title = title;
        x.setAttribute('aria-label', title);
        x.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          pick(button, labels);
        });
        added.set(button, x);
        button.parentElement.classList.add(ROW_CLASS);
        button.after(x);
      }
    };

    const start = () => {
      addStyle();
      update();
      new MutationObserver(update).observe(document.body, { childList: true, subtree: true });
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
  };
})();
