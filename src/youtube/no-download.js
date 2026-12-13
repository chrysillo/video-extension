// Remove YouTube's Download button: the one in the row under a video and the
// "Download" item in three-dots menus.
(() => {
  'use strict';

  const { youtubeMenu, addStyle } = NoVideoLoop;

  youtubeMenu.hideItem(({ icon, text }) =>
    icon === 'DOWNLOAD' || icon === 'OFFLINE_DOWNLOAD' || text === 'Download');

  // In case the button under the video comes from somewhere the data filter
  // doesn't reach.
  const start = () => {
    addStyle('ytd-download-button-renderer, yt-download-list-item-view-model { display: none !important; }');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
