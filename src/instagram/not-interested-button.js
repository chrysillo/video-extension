// Feed posts get an X next to their ⋯ button that marks the post
// "Not interested" in one click.
(() => {
  'use strict';

  if (window.top !== window) return;

  InstagramXButton({
    name: 'not-interested',
    more: 'article svg[aria-label="More options"]',
    items: ['Not interested'],
    title: 'Not interested',
  });
})();
