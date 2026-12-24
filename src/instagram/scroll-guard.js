// Lets a script stop Instagram scrolling the page for a while. The user's
// own scrolling, and scrolling inside a side panel, always work.
(() => {
  'use strict';

  let isBlocked = () => false;
  const blockPageScroll = (when) => {
    isBlocked = when;
  };

  const isOutsidePanel = (el) => !NoVideoLoop.sidePanel?.contains(el);
  const isPage = (el) => el === window || el === document.documentElement || el === document.body;

  const origScrollTo = window.scrollTo;
  const scrollPageTo = (y) => origScrollTo.call(window, { top: y, behavior: 'instant' });

  for (const target of [window, Element.prototype]) {
    for (const name of ['scroll', 'scrollTo', 'scrollBy']) {
      const orig = target[name];
      target[name] = function (...args) {
        const el = this ?? window;
        if (isBlocked() && isPage(el)) return undefined;
        return orig.apply(el, args);
      };
    }
  }

  const scrollTop = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
  Object.defineProperty(Element.prototype, 'scrollTop', {
    ...scrollTop,
    set(value) {
      if (isBlocked() && isPage(this)) return;
      scrollTop.set.call(this, value);
    },
  });

  const origIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (...args) {
    if (isBlocked() && isOutsidePanel(this)) return undefined;
    return origIntoView.apply(this, args);
  };

  // Giving an element focus scrolls it into view, unless told not to.
  const origFocus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (options) {
    if (isBlocked() && isOutsidePanel(this)) return origFocus.call(this, { ...options, preventScroll: true });
    return origFocus.call(this, options);
  };

  Object.assign(NoVideoLoop, { blockPageScroll, scrollPageTo });
})();
