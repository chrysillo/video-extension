// On the Subscriptions page, the three-dots button on video and Shorts
// tiles becomes an X that hides the video in one click.
NoVideoLoop.addYouTubeXButton({
  name: 'subscriptions-hide',
  tiles: 'ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-video-renderer, ' +
    'yt-lockup-view-model, ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2',
  pages: (path) => path.startsWith('/feed/subscriptions'),
  items: ['Hide'],
  title: 'Hide',
});
