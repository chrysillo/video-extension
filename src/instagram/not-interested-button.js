// Suggested feed posts get an X next to their ⋯ button that marks the post
// "Not interested" in one click. Instagram only offers "Not interested" on
// suggested posts (accounts you don't follow), so other posts get no X.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:not-interested-button')) return;

  if (window.top !== window) return;

  // A post from an account you don't follow: labelled "Suggested for you",
  // or with a Follow link in its header (not always a button: any element
  // whose own text is "Follow"). Checked again as the post fills in, a few
  // times at most: reading a whole post's text on every page change slowed
  // scrolling.
  const suggestedPost = NoVideoLoop.cachedLookup((post) => {
    const found = /suggested for you/i.test(post.textContent) ||
      [...post.querySelectorAll('button, [role="button"], a, span, div')]
        .some((el) => !el.firstElementChild && el.textContent.trim() === 'Follow');
    return found ? post : null;
  }, 10);
  const isSuggested = (button) => {
    const post = button.closest('article');
    return !!post && !!suggestedPost(post);
  };

  NoVideoLoop.addInstagramXButton({
    name: 'not-interested',
    more: 'article svg[aria-label="More options"]',
    items: ['Not interested'],
    title: 'Not interested',
    onlyIf: isSuggested,
  });
})();
