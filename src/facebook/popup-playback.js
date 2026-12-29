// Videos in a post opened in a popup play in place too. Facebook would
// otherwise take a click on the picture as asking for its full-size viewer.
// The address is the post's by then, so the popup is recognised by its role.
(() => {
  'use strict';

  NoVideoLoop.playsInPlace = (video) => Boolean(video.closest('[role="dialog"]'));
})();
