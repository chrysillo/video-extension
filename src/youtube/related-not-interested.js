// On a video's page, the three-dots button on related video tiles becomes
// an X that marks the video "Not interested" in one click.
NoVideoLoop.addYouTubeXButton({
  name: 'related-not-interested',
  tiles: ':is(#related, ytd-watch-next-secondary-results-renderer) ' +
    ':is(yt-lockup-view-model, ytd-compact-video-renderer)',
  pages: (path) => path === '/watch',
  items: ['Not interested'],
  title: 'Not interested',
});
