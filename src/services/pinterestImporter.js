/**
 * OtakuVault Public Pinterest Board Pin Importer
 * Fetches public Pinterest board/profile RSS feeds via Vite proxy (/proxy/pinterest)
 * and normalizes extracted pin images into OtakuVault's asset schema.
 */

function titleCase(str = '') {
  return str
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Normalizes a Pinterest board URL or "user/board" path into an RSS path.
 * Examples:
 *  - https://www.pinterest.com/user/anime-art/ -> /user/anime-art.rss
 *  - https://in.pinterest.com/user/board.rss -> /user/board.rss
 *  - user/anime-art -> /user/anime-art.rss
 *  - https://www.pinterest.com/user/ -> /user/feed.rss
 */
export function normalizePinterestRssPath(input = '') {
  let raw = input.trim();
  if (!raw) throw new Error('Enter a public Pinterest board URL or username/board.');

  // Strip protocol + any country subdomain (www.pinterest.com, in.pinterest.com, pin.it)
  if (/^https?:\/\//i.test(raw)) {
    const parsed = new URL(raw);
    if (!parsed.hostname.includes('pinterest.')) {
      throw new Error('URL must be a public pinterest.com board or profile.');
    }
    raw = parsed.pathname;
  }

  raw = raw.replace(/^\/+|\/+$/g, '');
  if (!raw) throw new Error('Invalid Pinterest board path.');

  if (raw.endsWith('.rss')) {
    return `/${raw}`;
  }

  const segments = raw.split('/').filter(Boolean);
  if (segments.length === 1) {
    return `/${segments[0]}/feed.rss`;
  }
  return `/${segments[0]}/${segments[1]}.rss`;
}

function upgradePinImgUrl(url, sizeFolder = '736x') {
  if (!url) return '';
  return url.replace(
    /https?:\/\/i\.pinimg\.com\/(?:236x|474x|564x|736x)\//i,
    `https://i.pinimg.com/${sizeFolder}/`
  );
}

/**
 * Parses Pinterest RSS XML text into normalized OtakuVault assets.
 */
export function parsePinterestRssXml(xmlText, boardLabel = 'Pinterest Board') {
  if (!xmlText || !xmlText.includes('<item')) {
    return [];
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const items = Array.from(doc.querySelectorAll('item'));
  const channelTitle =
    doc.querySelector('channel > title')?.textContent?.trim() || boardLabel;

  const pins = [];

  items.forEach((item, idx) => {
    const title =
      item.querySelector('title')?.textContent?.trim() ||
      `${titleCase(channelTitle)} Pin #${idx + 1}`;
    const link = item.querySelector('link')?.textContent?.trim() || '';
    const pubDate = item.querySelector('pubDate')?.textContent?.trim() || '';
    const description =
      item.querySelector('description')?.textContent || '';

    // Extract image URL from <img src="..."> inside description HTML
    const imgMatch = description.match(/<img[^>]+src=["']([^"']+)["']/i);
    const mediaContent =
      item.getElementsByTagName('media:content')?.[0]?.getAttribute('url') || '';
    const rawImg = imgMatch?.[1] || mediaContent;
    if (!rawImg) return;

    const thumbUrl = upgradePinImgUrl(rawImg, '736x');
    const fullUrl = upgradePinImgUrl(rawImg, 'originals');
    const pinId =
      link.match(/\/pin\/([^/]+)/)?.[1] ||
      `${Date.now()}-${idx}`;

    const createdAt = pubDate
      ? (() => {
          const d = new Date(pubDate);
          return Number.isNaN(d.getTime())
            ? new Date().toISOString().slice(0, 10)
            : d.toISOString().slice(0, 10);
        })()
      : new Date().toISOString().slice(0, 10);

    pins.push({
      id: `pin-${pinId}`,
      sourceApi: 'Pinterest',
      title: title.slice(0, 90),
      series: titleCase(channelTitle),
      character: '',
      studio: 'Pinterest Board',
      category: '4K Wallpapers',
      aspectRatio: '4:5',
      width: 1080,
      height: 1350,
      fileSize: 'Pin Image',
      colorSpace: 'sRGB',
      format: 'PIN JPG',
      ext: 'jpg',
      isVideo: false,
      thumbUrl,
      fullUrl,
      sourceUrl: link || thumbUrl,
      palette: [],
      tags: ['pinterest', 'pin', channelTitle.toLowerCase()],
      downloads: 180 + idx * 14,
      createdAt,
      timestamp: `Pinterest • ${titleCase(channelTitle)}`,
      featuredRank: idx,
    });
  });

  return pins;
}

/**
 * Fetches and imports all pins from a public Pinterest board URL.
 */
export async function importPinterestBoard(boardUrlOrPath) {
  const rssPath = normalizePinterestRssPath(boardUrlOrPath);
  const remoteUrl = `https://www.pinterest.com${rssPath}`;
  const fetchUrl = `/proxy/pinterest${rssPath}`;

  let res = await fetch(fetchUrl, { signal: AbortSignal.timeout(9000) });
  if (!res.ok && import.meta.env.VITE_CORS_PROXY) {
    const p = import.meta.env.VITE_CORS_PROXY;
    const fallbackUrl = p.includes('{url}')
      ? p.replace('{url}', encodeURIComponent(remoteUrl))
      : `${p}${encodeURIComponent(remoteUrl)}`;
    res = await fetch(fallbackUrl, { signal: AbortSignal.timeout(9000) });
  }
  if (!res.ok) {
    throw new Error(`Pinterest returned HTTP ${res.status} for ${rssPath}`);
  }

  const xmlText = await res.text();
  const boardSlug = rssPath.split('/').filter(Boolean)[1]?.replace('.rss', '') || 'Pinterest';
  const pins = parsePinterestRssXml(xmlText, boardSlug);

  if (pins.length === 0) {
    throw new Error(
      'No public pins found in that RSS feed. Ensure the board is public (e.g. pinterest.com/user/board).'
    );
  }

  return {
    boardName: titleCase(boardSlug),
    rssUrl: remoteUrl,
    pins,
  };
}
