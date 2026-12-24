// The bare counts Instagram shows beside a post's action icons (1,234 next
// to the heart), told apart by the icon they follow.
(() => {
  'use strict';

  const BARE_COUNT = /^\d[\d.,\s\u00a0\u202f]*\s*[KkMm]?$/;
  const ACTION_ICONS = ['Like', 'Unlike', 'Comment', 'Share', 'Share Post', 'Repost', 'Save', 'Remove']
    .map((label) => `svg[aria-label="${label}"]`).join(', ');

  // How far above the click target to look for the icon, and the longest
  // text that can still be just the count rather than a whole post.
  const MAX_DEPTH = 8;
  const MAX_TEXT_LENGTH = 80;

  // The action icon closest before the bare count at `target`, whether or not
  // they share a wrapper with the other icons. Null if it isn't a count.
  const iconBeforeCount = (target) => {
    let el = target;
    while (el && el.textContent.trim().length <= MAX_TEXT_LENGTH && !BARE_COUNT.test(el.textContent.trim())) {
      el = el.parentElement;
      if (!el || el.querySelector('svg')) return null;
    }
    if (!el || el.querySelector('svg')) return null;
    for (let anc = el.parentElement, depth = 0; anc && depth < MAX_DEPTH; anc = anc.parentElement, depth++) {
      const icons = [...anc.querySelectorAll(ACTION_ICONS)]
        .filter((icon) => icon.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (icons.length) return icons[icons.length - 1];
    }
    return null;
  };

  Object.assign(NoVideoLoop, { BARE_COUNT, iconBeforeCount });
})();
