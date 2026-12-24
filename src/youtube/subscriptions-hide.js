// On the Subscriptions page, video and Shorts tiles get an X below the
// three-dots button that hides the video in one click.
NoVideoLoop.addYouTubeXButton({
  name: 'subscriptions-hide',
  tiles: 'ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-video-renderer, ' +
    'yt-lockup-view-model, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2',
  pages: (path) => path.startsWith('/feed/subscriptions'),
  items: ['Hide'],
  title: 'Hide',
});
