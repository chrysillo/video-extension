// Tells other scripts when a post's comments button, comment count or
// "View all comments" link is clicked, before Instagram hears about it.
(() => {
  'use strict';

  const { safely, iconBeforeCount } = NoVideoLoop;

  const COMMENT_ICON = 'svg[aria-label="Comment"]';

  const handlers = [];
  const onCommentsClick = (fn) => {
    handlers.push(fn);
  };

  // "View all 1,234 comments", or a link to a post's comments.
  const VIEW_ALL = /^view (?:all )?[\d.,\s]*[KkMm]?\s*comments?$/i;
  const MAX_DEPTH = 4;

  // The button, count or link that opens a post's comments, or null.
  const commentsControl = (target) => {
    const button = target.closest('button, [role="button"], a[href]');
    // Links are left out: thumbnails on profiles show a comment icon too.
    if (button && !button.matches('a[href]') && button.querySelector(COMMENT_ICON)) return button;
    if (!target.closest('article')) return null;
    if (iconBeforeCount(target)?.matches(COMMENT_ICON)) return target;
    for (let el = target, depth = 0; el && depth < MAX_DEPTH; el = el.parentElement, depth++) {
      if (VIEW_ALL.test(el.textContent.trim())) return el;
    }
    return null;
  };

  window.addEventListener('click', (e) => {
    const control = e.target instanceof Element ? commentsControl(e.target) : null;
    if (!control) return;
    for (const fn of handlers) safely(fn, control);
  }, true);

  Object.assign(NoVideoLoop, { onCommentsClick });
})();
