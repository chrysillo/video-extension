// Hides Instagram's footer of links (About, Help, Press, API, Jobs,
// Privacy, Terms, Locations, Language, "© Instagram from Meta"): the one at
// the bottom of the right-hand column and the one at the bottom of pages.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:no-footer')) return;

  if (window.top !== window) return;

  const MARK = 'data-nvl-footer';
  const COPYRIGHT = /^©\s*\d{4}\s+Instagram from Meta$/i;

  const { addStyle, onDomChange } = NoVideoLoop;

  addStyle(`[${MARK}] { display: none !important; }`);

  // How far above the copyright line the footer's box can be.
  const MAX_DEPTH = 12;
  // A box holding any of these is part of the page, not the footer. (The
  // footer's own links sit in a <nav>, so that can't count.)
  const PAGE_PARTS = 'main, article, video, img, a[href="/"], a[href="/reels/"]';

  // The footer's first link.
  const isAboutLink = (a) =>
    a.textContent.trim() === 'About' || /about\.(instagram|meta)\.com/.test(a.getAttribute('href') || '');

  // The footer around the copyright line: the smallest box that holds both
  // the copyright and the footer's "About" link.
  const footerAround = (copyright) => {
    let el = copyright.parentElement;
    for (let depth = 0; el && el !== document.body && depth < MAX_DEPTH; depth++, el = el.parentElement) {
      if ([...el.querySelectorAll('a, [role="link"]')].some(isAboutLink)) {
        return el.matches(PAGE_PARTS) || el.querySelector(PAGE_PARTS) ? null : el;
      }
    }
    return null;
  };

  const hideIn = (root) => {
    if (!/Instagram from Meta/i.test(root.textContent ?? '')) return;
    for (const el of [root, ...root.querySelectorAll('span, div')]) {
      // The innermost box holding just the copyright line.
      if (!COPYRIGHT.test(el.textContent.trim())) continue;
      if ([...el.children].some((child) => COPYRIGHT.test(child.textContent.trim()))) continue;
      const footer = footerAround(el);
      if (footer && !footer.hasAttribute(MARK)) footer.setAttribute(MARK, '');
    }
  };

  // Hidden as soon as Instagram adds the footer, before it's drawn.
  onDomChange((added) => added.forEach(hideIn));
  // Text filled in later arrives as an added text node, whose parent is
  // passed in too, so no page-wide scan is needed: reading the whole page's
  // text on a timer stalled scrolling.
})();
