// Hides Instagram's footer of links (About, Help, Press, API, Jobs,
// Privacy, Terms, Locations, Language, "© Instagram from Meta"): the one at
// the bottom of the right-hand column and the one at the bottom of pages.
(() => {
  'use strict';

  if (window.top !== window) return;

  const MARK = 'data-nvl-footer';
  const COPYRIGHT = /^©\s*\d{4}\s+Instagram from Meta$/i;
  // The footer's text from its first link to the copyright at its end.
  const FOOTER_TEXT = /^(About|Meta)[\s\S]*Instagram from Meta$/i;

  const style = document.createElement('style');
  style.textContent = `[${MARK}] { display: none !important; }`;
  (document.head || document.documentElement).appendChild(style);

  // The footer around the copyright line: the outermost box whose text runs
  // from the first link to the copyright. Its parent holds other things
  // too (the account switcher, the page itself).
  const footerAround = (copyright) => {
    let footer = null;
    for (let el = copyright; el && el !== document.body; el = el.parentElement) {
      if (el.localName === 'main' || el.localName === 'nav' || el.localName === 'article') break;
      if (!FOOTER_TEXT.test(el.textContent.trim())) break;
      footer = el;
    }
    return footer;
  };

  const hideIn = (root) => {
    if (!/Instagram from Meta/i.test(root.textContent ?? '')) return;
    for (const el of root.querySelectorAll('span, div')) {
      if (el.firstElementChild || !COPYRIGHT.test(el.textContent.trim())) continue;
      const footer = footerAround(el);
      if (footer && !footer.hasAttribute(MARK)) footer.setAttribute(MARK, '');
    }
  };

  // Hidden as soon as Instagram adds the footer, before it's drawn.
  new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) hideIn(node);
        else if (node.nodeType === Node.TEXT_NODE && node.parentElement) hideIn(node.parentElement);
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
