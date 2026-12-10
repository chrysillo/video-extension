// Remove YouTube's Download button: the one in the row under a video and the
// "Download" item in three-dots menus.
(() => {
  'use strict';

  YouTubeMenu.hideItem(({ icon, text }) =>
    icon === 'DOWNLOAD' || icon === 'OFFLINE_DOWNLOAD' || text === 'Download');

  // In case the button under the video comes from somewhere the data filter
  // doesn't reach.
  const start = () => {
    const style = document.createElement('style');
    style.textContent = 'ytd-download-button-renderer, yt-download-list-item-view-model { display: none !important; }';
    (document.head || document.documentElement).appendChild(style);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
