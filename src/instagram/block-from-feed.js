// Adds "Block" to the ⋯ menu of posts in the feed. It blocks the account the
// same way the profile page does, then hides that account's posts already
// on the page.
(() => {
  'use strict';

  if (window.top !== window) return;

  const ITEM_MARK = 'data-nvl-block-item';
  // Instagram's web client sends this app id with its own API calls.
  const APP_ID = '936619743392459';
  const MENU_WAIT_MS = 4000;

  // First path segments that aren't account names.
  const NOT_PROFILES = new Set([
    'explore', 'reels', 'reel', 'p', 'stories', 'direct', 'accounts', 'tv', 'about', 'legal', 'web',
  ]);

  const usernameOfLink = (link) => {
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return null;
    const parts = url.pathname.split('/').filter(Boolean);
    return parts.length === 1 && !NOT_PROFILES.has(parts[0]) ? parts[0] : null;
  };

  // The account that posted: the first profile link in the post.
  const authorOf = (post) => {
    for (const link of post.querySelectorAll('a[href]')) {
      const name = usernameOfLink(link);
      if (name) return name;
    }
    return null;
  };

  const cookie = (name) =>
    document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';

  const apiHeaders = () => ({
    'X-IG-App-ID': APP_ID,
    'X-CSRFToken': cookie('csrftoken'),
    'X-IG-WWW-Claim': sessionStorage.getItem('www-claim-v2') || '0',
    'X-Requested-With': 'XMLHttpRequest',
  });

  // The account's numeric id from the data React rendered the post with.
  const userIdFromPost = (post, username) => {
    const fiberKey = post && Object.keys(post).find((k) => k.startsWith('__reactFiber$'));
    const seen = new Set();
    const search = (value, depth) => {
      if (!value || typeof value !== 'object' || value instanceof Node || depth > 6 || seen.has(value)) return null;
      seen.add(value);
      if (value.username === username && /^\d+$/.test(String(value.pk ?? value.id ?? ''))) {
        return String(value.pk ?? value.id);
      }
      for (const key of Object.keys(value)) {
        if (key === 'children' || key.startsWith('_')) continue;
        const found = search(value[key], depth + 1);
        if (found) return found;
      }
      return null;
    };
    for (let fiber = fiberKey && post[fiberKey], i = 0; fiber && i < 30; fiber = fiber.return, i++) {
      const found = search(fiber.memoizedProps, 0);
      if (found) return found;
    }
    return null;
  };

  const userIdFromApi = async (username) => {
    const res = await fetch(
      `/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`,
      { headers: apiHeaders(), credentials: 'include' },
    );
    if (!res.ok) return null;
    return (await res.json().catch(() => null))?.data?.user?.id ?? null;
  };

  const userIdFromProfilePage = async (username) => {
    const res = await fetch(`/${encodeURIComponent(username)}/`, { credentials: 'include' });
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/"profile_id":"(\d+)"/) || html.match(/"page_id":"profilePage_(\d+)"/) ||
      html.match(/"user_id":"(\d+)"/);
    return match?.[1] ?? null;
  };

  // Tokens Instagram's page carries for its own GraphQL calls.
  const pageToken = (module) => {
    try {
      const token = window.require?.(module)?.token;
      if (token) return token;
    } catch {}
    for (const script of document.querySelectorAll('script')) {
      const match = script.textContent.match(new RegExp(`"${module}",\\[\\],\\{"token":"([^"]+)"`));
      if (match) return match[1];
    }
    return '';
  };

  // The mutation Instagram's own Block button sends.
  const BLOCK_DOC_ID = '40422712927343498';

  const blockById = async (userId) => {
    const dtsg = pageToken('DTSGInitialData');
    const lsd = pageToken('LSD');
    if (!dtsg) throw new Error('missing page token');
    const jazoest = `2${[...dtsg].reduce((sum, c) => sum + c.charCodeAt(0), 0)}`;
    const form = new URLSearchParams({
      av: cookie('ds_user_id'),
      __d: 'www',
      __user: '0',
      __a: '1',
      __comet_req: '7',
      fb_dtsg: dtsg,
      jazoest,
      lsd,
      fb_api_caller_class: 'RelayModern',
      fb_api_req_friendly_name: 'usePolarisBlockManyMutation',
      server_timestamps: 'true',
      variables: JSON.stringify({ is_auto_block_enabled: null, surface: null, target_user_ids: [String(userId)] }),
      doc_id: BLOCK_DOC_ID,
    });
    const res = await fetch('/graphql/query', {
      method: 'POST',
      headers: {
        ...apiHeaders(),
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-FB-LSD': lsd,
        'X-FB-Friendly-Name': 'usePolarisBlockManyMutation',
      },
      credentials: 'include',
      body: form,
    });
    const text = await res.text();
    const body = (() => {
      try { return JSON.parse(text.replace(/^for \(;;\);/, '')); } catch { return null; }
    })();
    if (!res.ok || !body || body.errors?.length || !body.data) {
      const reason = body?.errors?.[0]?.message || `status ${res.status}`;
      throw new Error(`block failed (${reason})`);
    }
  };

  const blockAccount = async (username, post) => {
    const userId = userIdFromPost(post, username) ||
      await userIdFromApi(username) ||
      await userIdFromProfilePage(username);
    if (!userId) throw new Error("couldn't find the account's id");

    await blockById(userId);
  };

  // The post around the ⋯ button: the nearest ancestor that also holds a
  // link to an account. Feed posts aren't always <article>s.
  const postAround = (el) => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      if (node.matches('article')) return node;
      if (authorOf(node)) return node.closest('article') || node.parentElement?.parentElement || node;
    }
    return null;
  };

  // Covers a blocked account's posts with an overlay instead of removing
  // them, so the feed's own layout is left alone. It's a stylesheet rule
  // matched on content rather than anything added to the post, because the
  // feed reuses post nodes as you scroll.
  let coverSheet = null;
  const blocked = new Set();
  const hidePostsBy = (username) => {
    blocked.add(username);
    if (!coverSheet) {
      coverSheet = document.createElement('style');
      coverSheet.setAttribute('data-nvl-blocked', '');
      document.head.appendChild(coverSheet);
    }
    coverSheet.textContent = [...blocked].map((name) => {
      const post = `article:has(a[href="/${CSS.escape(name)}/"])`;
      return `${post} { position: relative !important; }
${post}::after {
  content: ${JSON.stringify(`Blocked ${name}`)};
  position: absolute; inset: 0; z-index: 10;
  display: flex; align-items: center; justify-content: center;
  background: rgb(0 0 0 / 0.85); color: #fff; font-weight: 600;
  pointer-events: auto;
}`;
    }).join('\n');
  };

  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  // Menu items are role="button" divs (or links) whose label is a leaf span.
  const labelOf = (item) =>
    [...item.querySelectorAll('span')].find((el) => !el.firstElementChild && el.textContent.trim());

  const itemNamed = (root, text) =>
    [...root.querySelectorAll('[role="button"], [role="link"], button')].find((el) =>
      labelOf(el)?.textContent.trim() === text);

  // The post menu: the list holding a "Report" item next to the usual post
  // items. Older versions show it as a dialog, newer ones as a dropdown.
  const findPostMenu = () => {
    for (const span of document.querySelectorAll('span')) {
      if (span.firstElementChild || span.textContent.trim() !== 'Report') continue;
      const item = span.closest('[role="button"], button');
      const list = item?.parentElement;
      if (!list || !isVisible(item) || list.querySelector(`[${ITEM_MARK}]`)) continue;
      if (['Copy link', 'Go to post', 'About this account', 'Unfollow'].some((t) => itemNamed(list, t))) {
        return { list, model: item };
      }
    }
    return null;
  };

  const closeMenu = (list) => {
    const cancel = itemNamed(list.closest('[role="dialog"]') || list, 'Cancel');
    if (cancel) return cancel.click();
    const opts = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true };
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', opts));
    document.dispatchEvent(new KeyboardEvent('keydown', opts));
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
      document.body.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 1, clientY: 1 }));
    }
  };

  const addItem = ({ list, model }, username, post) => {
    // A copy of Instagram's own "Report" item, so it looks the same. Copies
    // carry none of Instagram's handlers.
    const item = model.cloneNode(true);
    item.setAttribute(ITEM_MARK, '');
    labelOf(item).textContent = 'Block';
    // Under "Not interested" when the menu has it, otherwise under "Report".
    let anchor = itemNamed(list, 'Not interested');
    while (anchor && anchor.parentElement !== list) anchor = anchor.parentElement;
    (anchor || model).after(item);

    item.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(list);
      if (!confirm(`Block ${username}? They won't be able to find your profile, posts or story.`)) return;
      try {
        await blockAccount(username, post);
        hidePostsBy(username);
      } catch (err) {
        alert(`Couldn't block ${username}: ${err.message}`);
      }
    });
  };

  // The ⋯ button opens the menu as a dialog elsewhere in the page, so note
  // whose post it was on press and add the item once the dialog shows up.
  const MORE = 'svg[aria-label*="option" i], [aria-label*="more option" i]';
  let attempt = 0;
  window.addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof Element)) return;
    const more = e.target.closest(MORE) ||
      e.target.closest('[role="button"], button')?.querySelector(MORE);
    if (!more) return;
    const post = postAround(more);
    const username = post && authorOf(post);
    if (!username) return;

    const mine = ++attempt;
    const started = performance.now();
    const tryAdd = () => {
      if (mine !== attempt) return;
      const menu = findPostMenu();
      if (menu) return addItem(menu, username, post);
      if (performance.now() - started < MENU_WAIT_MS) requestAnimationFrame(tryAdd);
    };
    requestAnimationFrame(tryAdd);
  }, true);
})();
