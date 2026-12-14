/**
 * OtakuVault Global Anime & Pinterest Discovery Search
 * Uses mkt=en-US&setLang=en&safeSearch=strict&form=HDRSC2 via /proxy/bing-images
 * without boolean/site: operator poisoning, and enforces strict token relevance.
 */

export const EXPLORE_THEMES = [
  {
    q: 'cyberpunk anime city night neon 4k wallpaper',
    bucket: 'Neon/Cyber',
    seriesLabel: 'Cyberpunk Nocturne',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
  },
  {
    q: 'anime sword action fight dark aesthetic wallpaper',
    bucket: 'Action/Dark',
    seriesLabel: 'Action & Blade Cuts',
    category: 'Sakuga & Clips',
    aspectRatio: '16:9',
  },
  {
    q: 'studio ghibli nature scenery aesthetic wallpaper',
    bucket: 'Nature/Pastoral',
    seriesLabel: 'Ghibli Nature Scenery',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
  },
  {
    q: 'anime manga panel black and white aesthetic',
    bucket: 'Manga Ink',
    seriesLabel: 'Manga Ink Panels',
    category: 'Manga Panels',
    aspectRatio: '4:5',
  },
  {
    q: 'makoto shinkai twilight train station anime wallpaper',
    bucket: 'Twilight/Shinkai',
    seriesLabel: 'Shinkai Skyscapes',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
  },
  {
    q: 'anime character portrait aesthetic 4k pinterest',
    bucket: 'Character Art',
    seriesLabel: 'Character Portraits',
    category: 'PNG Renders',
    aspectRatio: '4:5',
  },
  {
    q: 'dark fantasy anime berserk frieren wallpaper',
    bucket: 'Dark Fantasy',
    seriesLabel: 'Dark Fantasy Archive',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
  },
  {
    q: '90s retro anime lofi aesthetic screencap',
    bucket: '90s Retro',
    seriesLabel: '90s Retro Cel Archive',
    category: '4K Wallpapers',
    aspectRatio: '4:5',
  },
];

const NON_ANIME_BLOCKLIST = [
  'viksit bharat',
  'amrita drawing',
  'roman catholic',
  'openai',
  'chatgpt',
  'cars.com',
  'bmw m5',
  'microscopy',
  'britannica',
  'stock_photos',
];

const QUERY_SYNONYMS = {
  frieren: ['frieren', 'sousou', 'beyond journey'],
  'demon slayer': ['demon slayer', 'kimetsu', 'tanjiro', 'nezuko', 'hashira'],
  'attack on titan': ['attack on titan', 'shingeki', 'eren', 'levi', 'mikasa'],
  'your name': ['your name', 'kimi no na wa', 'mitsuha', 'taki'],
  ghibli: ['ghibli', 'spirited away', 'chihiro', 'totoro', 'mononoke', 'howl', 'miyazaki'],
  cyberpunk: ['cyberpunk', 'edgerunners', 'lucy', 'david martinez', 'rebecca'],
  'jujutsu kaisen': ['jujutsu kaisen', 'jjk', 'gojo', 'itadori', 'sukuna', 'megumi'],
  'violet evergarden': ['violet evergarden', 'kyoani'],
};

function titleCase(str = '') {
  return str
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getRelevantTokens(query = '') {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const tokens = new Set(clean.split(/\s+/).filter((t) => t.length >= 2));

  for (const [key, aliases] of Object.entries(QUERY_SYNONYMS)) {
    if (clean.includes(key) || aliases.some((a) => clean.includes(a))) {
      aliases.forEach((a) => tokens.add(a));
    }
  }
  return Array.from(tokens);
}

function isCardRelevantToQuery(card, query = '') {
  const haystack = `${card.t || ''} ${card.desc || ''} ${card.purl || ''} ${card.murl || ''}`.toLowerCase();
  if (NON_ANIME_BLOCKLIST.some((bad) => haystack.includes(bad))) {
    return false;
  }

  const clean = query.trim().toLowerCase();
  if (!clean) return true;

  const tokens = getRelevantTokens(clean);
  if (tokens.length === 0) return true;
  return tokens.some((tok) => haystack.includes(tok));
}

async function fetchBingSearchPage(
  queryStr,
  firstOffset = 1,
  limit = 12,
  themeMeta = {},
  strictQuery = ''
) {
  const qs = `q=${encodeURIComponent(
    queryStr
  )}&mkt=en-US&setLang=en&safeSearch=strict&form=HDRSC2&first=${firstOffset}`;
  const url = `/proxy/bing-images/images/search?${qs}`;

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

      if (!isCardRelevantToQuery(card, strictQuery)) continue;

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
        sourceApi: isPinterest ? 'Pinterest' : 'Anime Web',
        themeBucket: themeMeta.bucket || 'Editorial Stills',
        title: titleText,
        series: themeMeta.seriesLabel || titleCase(strictQuery || queryStr),
        character: '',
        studio: isPinterest ? 'Pinterest Pin' : 'Global Anime Index',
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
          'anime',
          ...(isPinterest ? ['pinterest'] : []),
          ...(strictQuery ? [strictQuery.toLowerCase()] : []),
          (themeMeta.bucket || '').toLowerCase(),
        ].filter(Boolean),
        downloads: 480 + (limit - idx) * 18,
        createdAt: new Date().toISOString().slice(0, 10),
        timestamp: isPinterest
          ? `Pinterest • ${themeMeta.bucket || 'Pin'}`
          : `${themeMeta.bucket || 'Anime'}`,
        featuredRank: idx * 4,
      });
    } catch {
      // Skip malformed card entry
    }
  }

  return results;
}

/**
 * Queries global en-US anime images for a keyword OR rotates across 8 explore themes.
 */
export async function searchPinterestPins(query = '', page = 1) {
  const cleanQ = query?.trim();

  if (cleanQ) {
    const first = (page - 1) * 35 + 1;
    const [fanartRes, pinRes] = await Promise.allSettled([
      fetchBingSearchPage(
        `${cleanQ} anime wallpaper fanart`,
        first,
        20,
        {
          bucket: titleCase(cleanQ),
          seriesLabel: titleCase(cleanQ),
          category: cleanQ.toLowerCase().includes('manga')
            ? 'Manga Panels'
            : '4K Wallpapers',
        },
        cleanQ
      ),
      fetchBingSearchPage(
        `${cleanQ} anime pinterest`,
        first,
        15,
        {
          bucket: titleCase(cleanQ),
          seriesLabel: titleCase(cleanQ),
          category: cleanQ.toLowerCase().includes('manga')
            ? 'Manga Panels'
            : '4K Wallpapers',
          aspectRatio: '4:5',
        },
        cleanQ
      ),
    ]);

    const merged = [];
    if (pinRes.status === 'fulfilled') merged.push(...pinRes.value);
    if (fanartRes.status === 'fulfilled') merged.push(...fanartRes.value);
    return merged;
  }

  // Empty query: pick 4 themes for this page
  const batchStart = ((page - 1) % 2) * 4;
  const activeThemes = EXPLORE_THEMES.slice(batchStart, batchStart + 4);
  const paginationCycle = Math.floor((page - 1) / 2);
  const firstOffset = paginationCycle * 20 + 1;

  const settled = await Promise.allSettled(
    activeThemes.map((theme) =>
      fetchBingSearchPage(theme.q, firstOffset, 8, theme, '')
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

export const fetchRotatingPinterestThemes = searchPinterestPins;
