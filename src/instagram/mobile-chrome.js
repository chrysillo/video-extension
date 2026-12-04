// Marks Instagram's mobile top bar and bottom tab bar so mobile-chrome.css
// can hide them. The bars have no stable class names, so find them from
// the links and logo they hold: the nearest fixed or sticky ancestor that
// spans the viewport is the bar.
(() => {
  'use strict';

  const MARK = 'data-nvl-mobile-bar';
  const CONTENTS = [
    'svg[aria-label="Instagram"]',
    'a[href="/direct/inbox/"]',
    'a[href="/explore/"]',
    'a[href="/reels/"]',
  ].join(', ');
  // Share of the viewport's width a bar spans.
  const MIN_WIDTH_SHARE = 0.9;
  const MAX_BAR_HEIGHT = 120;
  const REFRESH_INTERVAL_MS = 500;
  const MOBILE_QUERY = matchMedia('(max-width: 767px)');

  const barAround = (el) => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      const { position } = getComputedStyle(node);
      if (position !== 'fixed' && position !== 'sticky') continue;
      const r = node.getBoundingClientRect();
      const isBar = r.width >= innerWidth * MIN_WIDTH_SHARE && r.height <= MAX_BAR_HEIGHT;
      return isBar ? node : null;
    }
    return null;
  };

  const markBars = () => {
    if (!MOBILE_QUERY.matches) return;
    for (const el of document.querySelectorAll(CONTENTS)) {
      if (el.closest(`[${MARK}]`)) continue;
      barAround(el)?.setAttribute(MARK, '');
    }
  };

  setInterval(markBars, REFRESH_INTERVAL_MS);
  MOBILE_QUERY.addEventListener('change', markBars);
})();
