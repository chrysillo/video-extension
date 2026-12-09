// Hovering over an account name anywhere on Instagram no longer pops up the
// profile preview card.
(() => {
  'use strict';

  const { usernameOfLink, storyOwnerOfLink } = NoVideoLoop;

  // A ringed avatar links to the account's story instead of its profile.
  const isProfileLink = (el) => {
    const link = el.closest('a[href]');
    if (!link) return null;
    return usernameOfLink(link) || storyOwnerOfLink(link) ? link : null;
  };

  // Avatars aren't always links: one with a story ring is often a plain
  // button holding a canvas and the picture. Anything small with no text
  // that holds a profile picture counts.
  const isAvatar = (el) =>
    el.querySelector('img[alt*="profile picture" i]') &&
    !el.textContent.trim() &&
    el.querySelectorAll('*').length <= 20;

  const avatarOf = (node) => {
    let found = null;
    for (let el = node, i = 0; el instanceof Element && i < 6; el = el.parentElement, i++) {
      if (el.matches('img[alt*="profile picture" i]') || isAvatar(el)) found = el;
      else if (found) break;
    }
    return found;
  };

  // In comments the hover card hangs off a small wrapper around the name
  // (or avatar), not the link itself, so hovering the wrapper's padding
  // still opened it. A wrapper counts if it holds a profile link and no
  // other text than the link's.
  const wrappedProfileLink = (el) => {
    if (el.querySelectorAll('*').length > 20) return null;
    for (const a of el.querySelectorAll('a[href]')) {
      if (isProfileLink(a) === a && el.textContent.trim() === a.textContent.trim()) return a;
    }
    return null;
  };

  const profileLinkOf = (node) => {
    if (!(node instanceof Element)) return null;
    return isProfileLink(node) || wrappedProfileLink(node) || avatarOf(node);
  };

  // React works out "mouse entered X" mostly from the "out" event of the
  // element the mouse left, whose relatedTarget is X, so those have to be
  // stopped too, not just the "over" and "enter" events on the link.
  // The browser's own name tooltip comes from a title on the link or on any
  // element inside it, so those all have to go.
  const stripTitles = (link) => {
    link.removeAttribute('title');
    for (const el of link.querySelectorAll('[title]')) el.removeAttribute('title');
  };

  const stop = (e, link) => {
    stripTitles(link);
    if (e.target instanceof Element) e.target.removeAttribute('title');
    e.stopImmediatePropagation();
  };

  // Strip titles as soon as profile links appear, so no tooltip is ever
  // armed before the first hover event arrives.
  const sweep = (root) => {
    if (!(root instanceof Element)) return;
    const link = isProfileLink(root);
    if (link) stripTitles(link);
    for (const a of root.querySelectorAll('a[href]')) {
      if (isProfileLink(a) === a) stripTitles(a);
    }
  };

  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'attributes') sweep(r.target);
      else for (const n of r.addedNodes) sweep(n);
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });

  // Move events fire constantly over the same element, so reuse the answer
  // the last "over" or "enter" event worked out for it.
  let last = { target: null, link: null };
  const linkUnder = (e, isMove) => {
    if (!isMove || e.target !== last.target) last = { target: e.target, link: profileLinkOf(e.target) };
    return last.link;
  };

  for (const type of ['mouseover', 'pointerover', 'mouseenter', 'pointerenter', 'mousemove', 'pointermove']) {
    const isMove = type.endsWith('move');
    window.addEventListener(type, (e) => {
      const link = linkUnder(e, isMove);
      if (link) stop(e, link);
    }, true);
  }

  for (const type of ['mouseout', 'pointerout']) {
    window.addEventListener(type, (e) => {
      const link = profileLinkOf(e.relatedTarget);
      // Moving around inside the same link is fine to let through.
      if (link && !link.contains(e.target)) stop(e, link);
    }, true);
  }
})();
