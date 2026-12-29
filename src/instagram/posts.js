// Finds the post a video belongs to, and the headers for asking Instagram's
// own web API about it.
(() => {
  'use strict';

  // Instagram's web client sends this app id with its own API calls.
  const APP_ID = '936619743392459';

  const cookie = (name) =>
    document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';

  const apiHeaders = () => ({
    'X-IG-App-ID': APP_ID,
    'X-CSRFToken': cookie('csrftoken'),
    'X-IG-WWW-Claim': sessionStorage.getItem('www-claim-v2') || '0',
    'X-Requested-With': 'XMLHttpRequest',
  });

  // The post's own link (its date links to it in the feed), or the page's
  // when the video isn't in a feed post (a post or Reel page, the viewer).
  const postUrl = (video) => {
    const post = video.closest('article');
    const link = post?.querySelector('a[href*="/p/"], a[href*="/reel/"]');
    return link ? new URL(link.getAttribute('href'), location.href).href : location.href;
  };

  Object.assign(NoVideoLoop, { cookie, apiHeaders, postUrl });
})();
