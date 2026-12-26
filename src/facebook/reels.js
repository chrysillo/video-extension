// Shared by the reel features: which reel an address is for, and which video
// on the page it is.
(() => {
  'use strict';

  const reelId = (path) => path.match(/^\/reel\/(\d+)/)?.[1];
  const isReelPage = () => location.pathname.startsWith('/reel/');

  // The video with the most of it on screen.
  const findReel = () => {
    let reel = null;
    let most = 0;
    for (const video of document.querySelectorAll('video')) {
      const r = video.getBoundingClientRect();
      const area = r.width * (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      if (area > most) {
        reel = video;
        most = area;
      }
    }
    return reel;
  };

  Object.assign(NoVideoLoop, { reelId, isReelPage, findReel });
})();
