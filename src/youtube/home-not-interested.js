// On the home page, video tiles get an X below the three-dots button that
// marks the video "Not interested" in one click.
NoVideoLoop.addYouTubeXButton({
  name: 'home-not-interested',
  tiles: 'yt-lockup-view-model, ytd-rich-grid-media',
  pages: (path) => path === '/',
  items: ['Not interested'],
  title: 'Not interested',
});
