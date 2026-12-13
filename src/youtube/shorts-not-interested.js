// The three-dots button on Shorts tiles (home feed, shelves, search) becomes
// an X that marks the Short "Not interested" in one click.
NoVideoLoop.addYouTubeXButton({
  name: 'shorts-not-interested',
  tiles: 'ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2',
  pages: (path) => !path.startsWith('/feed/subscriptions'),
  items: ['Not interested'],
  title: 'Not interested',
});
