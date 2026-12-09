// Reads account names out of Instagram links.
(() => {
  'use strict';

  // First path segments that aren't account names.
  const NOT_PROFILES = new Set([
    'explore', 'reels', 'reel', 'p', 'stories', 'direct', 'accounts', 'tv', 'about', 'legal', 'web',
  ]);

  // The link's path segments, or null if it goes to another site.
  const pathParts = (link) => {
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return null;
    return url.pathname.split('/').filter(Boolean);
  };

  // The account a profile link ("/name/") goes to.
  const usernameOfLink = (link) => {
    const parts = pathParts(link);
    return parts?.length === 1 && !NOT_PROFILES.has(parts[0]) ? parts[0] : null;
  };

  // The account whose story a ringed avatar ("/stories/name/") opens.
  const storyOwnerOfLink = (link) => {
    const parts = pathParts(link);
    return parts?.length === 2 && parts[0] === 'stories' && parts[1] !== 'highlights' ? parts[1] : null;
  };

  Object.assign(NoVideoLoop, { usernameOfLink, storyOwnerOfLink });
})();
