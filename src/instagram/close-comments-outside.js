// Clicking the feed closes the comments panel beside it. Videos, buttons and
// links in the feed keep working as usual and leave the panel open.
(() => {
  'use strict';

  const { closeComments, onCommentsClick, pointIsOver, isOwn } = NoVideoLoop;

  // Without the panel there's nothing to close.
  if (!closeComments) return;

  // A "button" holding an image this wide is the post's photo.
  const MIN_PHOTO_WIDTH = 200;

  // Menus and pop-ups opened from the comments sit outside the feed.
  const isInFeed = (el) => !!(el.closest('main') || el.querySelector('main'));

  const isControl = (el) => {
    if (el.closest('a[href], input, textarea')) return true;
    const button = el.closest('button, [role="button"]');
    return !!button && ![...button.querySelectorAll('img')]
      .some((img) => img.getBoundingClientRect().width >= MIN_PHOTO_WIDTH);
  };

  const isOverVideo = (x, y) =>
    document.elementsFromPoint(x, y).some((el) => el.localName === 'video' && pointIsOver(el, x, y));

  const isOutside = (e) => e.target instanceof Element && !NoVideoLoop.sidePanel?.contains(e.target) &&
    !e.composedPath().some(isOwn) && isInFeed(e.target);

  // Selecting text in the comments can end with the pointer over the feed.
  let pressedOutside = false;
  window.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutside(e);
  }, true);

  // Comment counts aren't always buttons.
  let opensComments = false;
  onCommentsClick(() => {
    opensComments = true;
  });

  window.addEventListener('click', (e) => {
    const skip = opensComments || !pressedOutside || NoVideoLoop.passNextClick;
    opensComments = false;
    if (skip || !NoVideoLoop.sidePanel || !isOutside(e)) return;
    if (isControl(e.target) || isOverVideo(e.clientX, e.clientY)) return;
    closeComments();
  }, true);
})();
