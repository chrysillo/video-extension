// A download button in each video's playback bar that saves the video as an
// MP4. The player only has a stream made in the page, so the file's address
// comes from Instagram's web API.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:download-button')) return;

  const { apiHeaders, postUrl } = NoVideoLoop;

  const DOWNLOAD_ICON = ['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14'];
  const BUSY_ICON = ['M12 3v4M12 17v4M3 12h4M17 12h4'];
  // How far a file's length may be from the player's, in seconds.
  const DURATION_SLACK = 1;
  const RELEASE_AFTER_MS = 60000;

  const ID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // Longer codes (private accounts) have a key after the id.
  const ID_CODE_LENGTH = 11;

  const shortcodeOf = (url) =>
    new URL(url).pathname.match(/^\/(?:[^/]+\/)?(?:p|reels?|tv)\/([\w-]+)/)?.[1] ?? null;

  // The post's numeric id, which its short code spells in base 64.
  const mediaIdOf = (shortcode) => {
    let id = 0n;
    for (const c of shortcode.slice(0, ID_CODE_LENGTH)) id = id * 64n + BigInt(ID_ALPHABET.indexOf(c));
    return String(id);
  };

  // The address of the largest file for the video playing. A carousel can
  // hold several videos, told apart by their length.
  const pickVideoFile = (item, duration) => {
    const videos = (item?.carousel_media ?? [item]).filter((media) => media?.video_versions?.length);
    const distance = (media) => Math.abs(media.video_duration - duration);
    const media = videos.length > 1
      ? videos.filter((m) => distance(m) <= DURATION_SLACK).sort((a, b) => distance(a) - distance(b))[0]
      : videos[0];
    if (!media) return null;
    return media.video_versions.reduce((best, v) => (v.width * v.height > best.width * best.height ? v : best)).url;
  };

  const save = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), RELEASE_AFTER_MS);
  };

  const download = async (video) => {
    const { duration } = video;
    const shortcode = shortcodeOf(postUrl(video));
    if (!shortcode) throw new Error("couldn't find the post");
    const info = await fetch(`/api/v1/media/${mediaIdOf(shortcode)}/info/`, {
      headers: apiHeaders(), credentials: 'include',
    });
    if (!info.ok) throw new Error(`Instagram answered ${info.status}`);
    const item = (await info.json()).items?.[0];
    const url = pickVideoFile(item, duration);
    if (!url) throw new Error("couldn't find the video's file");
    const file = await fetch(url, { credentials: 'omit' });
    if (!file.ok) throw new Error(`the file's server answered ${file.status}`);
    save(await file.blob(), `${item.user?.username ?? 'instagram'}_${shortcode}.mp4`);
  };

  const busy = new WeakSet();

  NoVideoLoop.addBarControl?.({
    end: true,
    label: 'Download video',
    iconPaths: DOWNLOAD_ICON,
    onClick: async (video) => {
      if (busy.has(video)) return;
      busy.add(video);
      try {
        await download(video);
      } catch (err) {
        alert(`Couldn't download the video: ${err.message}`);
      } finally {
        busy.delete(video);
      }
    },
    state: (video) => (busy.has(video) ? { label: 'Downloading…', iconPaths: BUSY_ICON } : {}),
  });

  Object.assign(NoVideoLoop, { shortcodeOf, mediaIdOf, pickVideoFile });
})();
