// Opening a post with its comments button doesn't start the video. The post
// opens under the pointer, so the click would otherwise count as a click on
// the video itself.
(() => {
  'use strict';

  const { forgetPointer } = NoVideoLoop;

  const COMMENT_ICON = 'svg[aria-label="Comment"]';

  window.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const button = e.target.closest('button, [role="button"], a[href]');
    // Links are left out: thumbnails on profiles show a comment icon too.
    if (!button || button.matches('a[href]') || !button.querySelector(COMMENT_ICON)) return;
    forgetPointer();
  }, true);
})();
