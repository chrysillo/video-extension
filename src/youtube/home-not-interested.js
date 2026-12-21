// On the home page, the three-dots button on video tiles becomes an X that
// marks the video "Not interested" in one click.
NoVideoLoop.addYouTubeXButton({
  name: 'home-not-interested',
  tiles: 'yt-lockup-view-model, ytd-rich-grid-media',
  pages: (path) => path === '/',
  items: ['Not interested'],
  title: 'Not interested',
});
