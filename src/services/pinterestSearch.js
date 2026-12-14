/**
 * OtakuVault Multi-Theme Rotating Pinterest Discovery Engine
 * When exploring the homepage feed (empty query), rotates across 8 distinct anime visual
 * themes per page via /proxy/bing-images so adjacent cards display high visual diversity.
 */

export const EXPLORE_THEMES = [
  // Page 1 batch (4 distinct vibes in parallel)
  {
    q: 'site:pinterest.com "cyberpunk anime" city night neon 4k',
    bucket: 'Neon/Cyber',
    seriesLabel: 'Cyberpunk Nocturne',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
  },
  {
    q: 'site:pinterest.com "anime sword" action fight dark aesthetic',
    bucket: 'Action/Dark',
    seriesLabel: 'Action & Blade Cuts',
    category: 'Sakuga & Clips',
    aspectRatio: '16:9',
  },
  {
    q: 'site:pinterest.com "studio ghibli" nature scenery aesthetic',
    bucket: 'Nature/Pastoral',
    seriesLabel: 'Ghibli Nature Scenery',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
  },
  {
    q: 'site:pinterest.com "anime manga panel" black and white aesthetic',
    bucket: 'Manga Ink',
    seriesLabel: 'Manga Ink Panels',
    category: 'Manga Panels',
    aspectRatio: '4:5',
  },
  // Page 2+ batch (rotates automatically as user scrolls)
  {
    q: 'site:pinterest.com "makoto shinkai" twilight train station anime',
    bucket: 'Twilight/Shinkai',
    seriesLabel: 'Shinkai Skyscapes',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
  },
  {
    q: 'site:pinterest.com "anime character" portrait aesthetic 4k',
    bucket: 'Character Art',
    seriesLabel: 'Character Portraits',
    category: 'PNG Renders',
    aspectRatio: '4:5',
  },
  {
    q: 'site:pinterest.com "dark fantasy anime" berserk frieren wallpaper',
    bucket: 'Dark Fantasy',
    seriesLabel: 'Dark Fantasy Archive',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
  },
  {
    q: 'site:pinterest.com "90s retro anime" lo-fi aesthetic screencap',
    bucket: '90s Retro',
    seriesLabel: '90s Retro Cel Archive',
    category: '4K Wallpapers',
    aspectRatio: '4:5',
  },
];

function titleCase(str = '') {
  return str
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function fetchBingSearchPage(queryStr, firstOffset = 1, limit = 10, themeMeta = {}) {
  const qs = `q=${encodeURIComponent(queryStr)}&form=HDRSC2&first=${firstOffset}&adlt=strict`;
  const url = import.meta.env.DEV
    ? `/proxy/bing-images/images/search?${qs}`
    : `https://www.bing.com/images/search?${qs}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  let html = '';
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    html = await res.text();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }

  const matches = [...html.matchAll(/m="(\{[^"]+\})"/g)];
  const results = [];

  for (let idx = 0; idx < matches.length && results.length < limit; idx++) {
    try {
      const decoded = matches[idx][1]
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
      const card = JSON.parse(decoded);
      if (!card?.murl || !/^https?:\/\//i.test(card.murl)) continue;

      const isPinterest =
        card.murl.includes('pinimg.com') ||
        (card.purl || '').includes('pinterest.');
      const extMatch = card.murl.split('?')[0].match(/\.([a-zA-Z0-9]{3,4})$/);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
      const titleText = (
        card.t ||
        card.desc ||
        `${themeMeta.seriesLabel || 'Anime'} Visual`
      ).slice(0, 88);

      const inferredCategory =
        themeMeta.category ||
        (titleText.toLowerCase().includes('manga')
          ? 'Manga Panels'
          : '4K Wallpapers');

      results.push({
        id: `pin-s-${card.cid || `${firstOffset}-${idx}`}`,
        sourceApi: isPinterest ? 'Pinterest' : 'Pinterest Search',
        themeBucket: themeMeta.bucket || 'Editorial Stills',
        title: titleText,
        series: themeMeta.seriesLabel || titleCase(queryStr),
        character: '',
        studio: isPinterest ? 'Pinterest Pin' : 'Web Curated',
        category: inferredCategory,
        aspectRatio:
          themeMeta.aspectRatio || (isPinterest ? '4:5' : '16:9'),
        width: inferredCategory === 'Manga Panels' || isPinterest ? 1080 : 1920,
        height: inferredCategory === 'Manga Panels' || isPinterest ? 1350 : 1080,
        fileSize: 'HD Source',
        colorSpace: 'sRGB',
        format: ext.toUpperCase(),
        ext,
        isVideo: false,
        thumbUrl: card.turl || card.murl,
        fullUrl: card.murl,
        sourceUrl: card.purl || card.murl,
        palette: [],
        tags: [
          'pinterest',
          'anime',
          (themeMeta.bucket || '').toLowerCase(),
        ].filter(Boolean),
        downloads: 480 + (limit - idx) * 18,
        createdAt: new Date().toISOString().slice(0, 10),
        timestamp: isPinterest
          ? `Pinterest • ${themeMeta.bucket || 'Pin'}`
          : `${themeMeta.bucket || 'Explore'}`,
        featuredRank: idx * 4,
      });
    } catch {
      // Skip malformed card entry
    }
  }

  return results;
}

/**
 * Fetches either a targeted keyword search OR a 4-theme rotating batch
 * from the 8 distinct anime visual themes when browsing the explore feed.
 */
export async function fetchRotatingPinterestThemes(query = '', page = 1) {
  const trimmed = query?.trim();

  if (trimmed) {
    const first = (page - 1) * 35 + 1;
    return fetchBingSearchPage(
      `site:pinterest.com ${trimmed} anime`,
      first,
      28,
      {
        bucket: titleCase(trimmed),
        seriesLabel: titleCase(trimmed),
        category: trimmed.toLowerCase().includes('manga')
          ? 'Manga Panels'
          : '4K Wallpapers',
      }
    );
  }

  // Empty query: pick 4 themes for this page (Page 1 -> 0..3, Page 2 -> 4..7, Page 3 -> 0..3 with offset)
  const batchStart = ((page - 1) % 2) * 4;
  const activeThemes = EXPLORE_THEMES.slice(batchStart, batchStart + 4);
  const paginationCycle = Math.floor((page - 1) / 2);
  const firstOffset = paginationCycle * 20 + 1;

  const settled = await Promise.allSettled(
    activeThemes.map((theme) =>
      fetchBingSearchPage(theme.q, firstOffset, 8, theme)
    )
  );

  const collected = [];
  settled.forEach((res, i) => {
    if (res.status === 'fulfilled' && Array.isArray(res.value)) {
      collected.push(...res.value);
    } else {
      console.warn(
        `[OtakuVault] Theme "${activeThemes[i].bucket}" failed:`,
        res.reason?.message
      );
    }
  });

  return collected;
}
