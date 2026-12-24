// Tells other scripts when a post's comments button is clicked, before
// Instagram hears about it.
(() => {
  'use strict';

  const { safely } = NoVideoLoop;

  const COMMENT_ICON = 'svg[aria-label="Comment"]';

  const handlers = [];
  const onCommentsClick = (fn) => {
    handlers.push(fn);
  };

  window.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const button = e.target.closest('button, [role="button"], a[href]');
    // Links are left out: thumbnails on profiles show a comment icon too.
    if (!button || button.matches('a[href]') || !button.querySelector(COMMENT_ICON)) return;
    for (const fn of handlers) safely(fn, button);
  }, true);

  Object.assign(NoVideoLoop, { onCommentsClick });
})();
