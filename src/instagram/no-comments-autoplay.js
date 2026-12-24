// Opening a post with its comments button doesn't start the video. The post
// opens under the pointer, so the click would otherwise count as a click on
// the video itself.
(() => {
  'use strict';

  const { onCommentsClick, forgetPointer } = NoVideoLoop;

  onCommentsClick(forgetPointer);
})();
