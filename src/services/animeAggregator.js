/**
 * OtakuVault Real-Time Pinterest-First Multi-Source Anime Media Aggregator
 * Prioritizes Pinterest (RSS feeds + Bing Pinterest/Anime image search) on initial load
 * and keyword search, alongside Wallhaven, AniList, Sakugabooru (MP4/WebM),
 * Nekos.best (GIF loops), Waifu.im, Safebooru, and Jikan v4.
 */

import { parsePinterestRssXml } from './pinterestImporter';
import { searchPinterestPins } from './pinterestSearch';
import { CURATED_HERO_PINS } from '../data/curatedHeroPins';
import { deduplicateAssets } from '../utils/deduplicateAssets';
import { interleaveDiverseFeed } from '../utils/interleaveFeed';

const RELEVANCE_SYNONYMS = {
  frieren: ['frieren', 'sousou', 'beyond journey', 'fern', 'stark'],
  'demon slayer': ['demon slayer', 'kimetsu', 'tanjiro', 'nezuko', 'hashira', 'zenitsu'],
  'attack on titan': ['attack on titan', 'shingeki', 'eren', 'levi', 'mikasa'],
  'your name': ['your name', 'kimi no na wa', 'mitsuha', 'taki'],
  ghibli: ['ghibli', 'spirited away', 'chihiro', 'totoro', 'mononoke', 'howl', 'miyazaki', 'ponyo', 'kiki'],
  cyberpunk: ['cyberpunk', 'edgerunners', 'lucy', 'david', 'rebecca', 'night city'],
  'jujutsu kaisen': ['jujutsu kaisen', 'jjk', 'gojo', 'itadori', 'sukuna', 'megumi', 'shibuya'],
  'violet evergarden': ['violet evergarden', 'kyoani'],
};

/**
 * Strict client-side relevance check ensuring searched items actually match
 * the user's query (or known anime series synonyms) when a query is active.
 */
export function matchesSearchRelevance(asset, query = '') {
  const clean = (query || '').trim().toLowerCase();
  if (!clean) return true;
  if (!asset) return false;

  const haystack = [
    asset.title,
    asset.series,
    asset.character,
    asset.studio,
    asset.sourceUrl,
    asset.fullUrl,
    ...(asset.tags || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  // Check full phrase or expanded series aliases
  if (haystack.includes(clean)) return true;

  for (const [key, aliases] of Object.entries(RELEVANCE_SYNONYMS)) {
    if (clean.includes(key) || aliases.some((a) => clean.includes(a))) {
      if (aliases.some((alias) => haystack.includes(alias))) {
        return true;
      }
    }
  }

  // Fallback: all meaningful tokens (length >= 3) must appear
  const tokens = clean.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length === 0) return haystack.includes(clean);
  return tokens.every((tok) => haystack.includes(tok));
}

const BOORU_TAG_ALIASES = {
  demon_slayer: 'kimetsu_no_yaiba',
  attack_on_titan: 'shingeki_no_kyojin',
  my_hero_academia: 'boku_no_hero_academia',
  spirited_away: 'sen_to_chihiro_no_kamikakushi',
  your_name: 'kimi_no_na_wa',
  jujutsu_kaisen: 'jujutsu_kaisen',
  frieren: 'sousou_no_frieren',
  cyberpunk_edgerunners: 'cyberpunk:_edgerunners',
  cyberpunk: 'cyberpunk:_edgerunners',
};

const DEFAULT_PUBLIC_RELAYS = [
  (url) => `https://corsproxy.io/?url=${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
];

const VERIFIED_FALLBACK_WALLHAVEN = [
  {
    q: 'Demon Slayer',
    id: '6oog7q',
    w: 6344,
    h: 3480,
    size: 18640619,
    type: 'image/jpeg',
    colors: ['#424153', '#000000', '#333399', '#993399'],
    path: 'https://w.wallhaven.cc/full/6o/wallhaven-6oog7q.jpg',
    thumb: 'https://th.wallhaven.cc/lg/6o/6oog7q.jpg',
    url: 'https://wallhaven.cc/w/6oog7q',
  },
  {
    q: 'Frieren',
    id: 'gpl8d3',
    w: 4500,
    h: 3048,
    size: 2223988,
    type: 'image/jpeg',
    colors: ['#000000', '#424153', '#abbcda', '#663399'],
    path: 'https://w.wallhaven.cc/full/gp/wallhaven-gpl8d3.jpg',
    thumb: 'https://th.wallhaven.cc/lg/gp/gpl8d3.jpg',
    url: 'https://wallhaven.cc/w/gpl8d3',
  },
  {
    q: 'Violet Evergarden',
    id: 'q6vemq',
    w: 3500,
    h: 2333,
    size: 2480296,
    type: 'image/jpeg',
    colors: ['#424153', '#999999', '#000000', '#ffffff'],
    path: 'https://w.wallhaven.cc/full/q6/wallhaven-q6vemq.jpg',
    thumb: 'https://th.wallhaven.cc/lg/q6/q6vemq.jpg',
    url: 'https://wallhaven.cc/w/q6vemq',
  },
  {
    q: 'Cyberpunk Edgerunners',
    id: '571998',
    w: 3840,
    h: 2160,
    size: 7363071,
    type: 'image/png',
    colors: ['#000000', '#424153', '#e7d8b1', '#996633'],
    path: 'https://w.wallhaven.cc/full/57/wallhaven-571998.png',
    thumb: 'https://th.wallhaven.cc/lg/57/571998.jpg',
    url: 'https://wallhaven.cc/w/571998',
  },
  {
    q: 'Ghibli',
    id: 'yx5kml',
    w: 3840,
    h: 2160,
    size: 206038,
    type: 'image/jpeg',
    colors: ['#424153', '#000000', '#333399', '#999999'],
    path: 'https://w.wallhaven.cc/full/yx/wallhaven-yx5kml.jpg',
    thumb: 'https://th.wallhaven.cc/lg/yx/yx5kml.jpg',
    url: 'https://wallhaven.cc/w/yx5kml',
  },
  {
    q: 'Jujutsu Kaisen',
    id: 'mlzoy1',
    w: 3840,
    h: 2160,
    size: 14570359,
    type: 'image/png',
    colors: ['#424153', '#000000', '#663399', '#993399'],
    path: 'https://w.wallhaven.cc/full/ml/wallhaven-mlzoy1.png',
    thumb: 'https://th.wallhaven.cc/lg/ml/mlzoy1.jpg',
    url: 'https://wallhaven.cc/w/mlzoy1',
  },
  {
    q: 'Evangelion',
    id: 'kw6x56',
    w: 6600,
    h: 3000,
    size: 1395331,
    type: 'image/jpeg',
    colors: ['#66cccc', '#0099cc', '#424153', '#000000'],
    path: 'https://w.wallhaven.cc/full/kw/wallhaven-kw6x56.jpg',
    thumb: 'https://th.wallhaven.cc/lg/kw/kw6x56.jpg',
    url: 'https://wallhaven.cc/w/kw6x56',
  },
  {
    q: 'Your Name',
    id: '8oy372',
    w: 3840,
    h: 2160,
    size: 592611,
    type: 'image/jpeg',
    colors: ['#424153', '#333399', '#663399', '#000000'],
    path: 'https://w.wallhaven.cc/full/8o/wallhaven-8oy372.jpg',
    thumb: 'https://th.wallhaven.cc/lg/8o/8oy372.jpg',
    url: 'https://wallhaven.cc/w/8oy372',
  },
];

function inferAspectRatio(width, height) {
  if (!width || !height) return '16:9';
  const r = width / height;
  if (r >= 2.0) return '21:9';
  if (r >= 1.45) return '16:9';
  if (r >= 0.9 && r <= 1.12) return '1:1';
  if (r <= 0.72) return '9:16';
  return '4:5';
}

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(Number(bytes))) return 'HD Source';
  const n = Number(bytes);
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

function normalizeBooruTag(query) {
  const base = (query || '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '_');
  if (!base) return '';
  return BOORU_TAG_ALIASES[base] || base;
}

function titleCase(str = '') {
  return str
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Builds candidate URLs to fetch remote media bytes or image pixels with CORS safety.
 */
export function getCorsCandidateUrls(targetUrl, preferDirectFirst = false) {
  const candidates = [];
  const customProxy = import.meta.env.VITE_CORS_PROXY;

  if (preferDirectFirst) candidates.push(targetUrl);
  if (import.meta.env.DEV) {
    candidates.push(`/__otaku_proxy?url=${encodeURIComponent(targetUrl)}`);
  }
  if (customProxy) {
    const formatted = customProxy.includes('{url}')
      ? customProxy.replace('{url}', encodeURIComponent(targetUrl))
      : `${customProxy}${encodeURIComponent(targetUrl)}`;
    candidates.push(formatted);
  }
  if (!preferDirectFirst) candidates.push(targetUrl);
  for (const relay of DEFAULT_PUBLIC_RELAYS) {
    candidates.push(relay(targetUrl));
  }

  return Array.from(new Set(candidates));
}

async function fetchJsonFast(url, options = {}, timeoutMs = 5500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim().startsWith('<')) {
      throw new Error('Non-JSON response');
    }
    return JSON.parse(text);
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

async function fetchProxiedJson(proxyPath, remoteUrl, timeoutMs = 5500) {
  try {
    return await fetchJsonFast(proxyPath, {}, timeoutMs);
  } catch {
    const customProxy = import.meta.env.VITE_CORS_PROXY;
    if (customProxy) {
      const proxied = customProxy.includes('{url}')
        ? customProxy.replace('{url}', encodeURIComponent(remoteUrl))
        : `${customProxy}${encodeURIComponent(remoteUrl)}`;
      return fetchJsonFast(proxied, {}, timeoutMs);
    }
    try {
      return await fetchJsonFast(remoteUrl, {}, timeoutMs);
    } catch {
      return fetchJsonFast(DEFAULT_PUBLIC_RELAYS[0](remoteUrl), {}, timeoutMs);
    }
  }
}

function normalizeWallhavenItem(item, queryLabel, idx, categoryOverride = '4K Wallpapers') {
  const w = Number(item.dimension_x || item.w) || 1920;
  const h = Number(item.dimension_y || item.h) || 1080;
  const rawType = item.file_type || item.type || 'image/jpeg';
  const ext = rawType.split('/')[1]?.toUpperCase() || 'JPG';
  const rawTags = Array.isArray(item.tags)
    ? item.tags.map((t) => (typeof t === 'string' ? t : t?.name)).filter(Boolean)
    : [];
  const resTag = w >= 3840 ? '4K' : w >= 2560 ? '2K' : 'HD';
  const seriesName = titleCase(item.q || queryLabel || 'Anime Collection');

  return {
    id: `wh-${categoryOverride === 'Sakuga & Clips' ? 'sak-' : ''}${item.id}`,
    sourceApi: 'Wallhaven',
    title: rawTags.length
      ? titleCase(rawTags.slice(0, 3).join(' • '))
      : `${seriesName} Still #${String(item.id).toUpperCase()}`,
    series: seriesName,
    character: '',
    studio: 'Wallhaven Archive',
    category: categoryOverride,
    aspectRatio: inferAspectRatio(w, h),
    width: w,
    height: h,
    fileSize: formatBytes(item.file_size || item.size),
    colorSpace: 'sRGB',
    format:
      categoryOverride === 'Sakuga & Clips'
        ? `KEY ${ext === 'JPEG' ? 'JPG' : ext}`
        : `${resTag} ${ext === 'JPEG' ? 'JPG' : ext}`,
    ext: ext === 'JPEG' ? 'jpg' : ext.toLowerCase(),
    isVideo: false,
    thumbUrl:
      item.thumbs?.large || item.thumbs?.original || item.thumb || item.path,
    fullUrl: item.path,
    sourceUrl: item.url || item.short_url || item.source || item.path,
    palette: Array.isArray(item.colors) ? item.colors.slice(0, 4) : [],
    tags: [...rawTags, 'wallhaven', 'anime', seriesName.toLowerCase()].filter(
      Boolean
    ),
    downloads: Number(item.favorites || 12) * 12 + Number(item.views || 120),
    createdAt: (item.created_at || new Date().toISOString()).slice(0, 10),
    timestamp: `Wallhaven • ${w}×${h}`,
    featuredRank: idx * 5 + 1,
  };
}

async function fetchTextFast(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

/**
 * 0A. Pinterest Board RSS Feed (Primary curated pins when reachable)
 */
async function fetchPinterestFeed(query, page) {
  if (page > 1) return [];
  const rssPaths = ['/anime/feed.rss'];
  if (query?.trim()) {
    const slug = query.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    rssPaths.unshift(`/${slug}/feed.rss`);
  }

  for (const rssPath of rssPaths) {
    try {
      const url = `/proxy/pinterest${rssPath}`;
      const xml = await fetchTextFast(url, {}, 5000);
      const pins = parsePinterestRssXml(xml, query || 'Pinterest Anime');
      if (pins.length > 0) return pins;
    } catch {
      // Try next RSS path
    }
  }
  return [];
}

const WALLHAVEN_ROTATING_QUERIES = [
  'cyberpunk anime',
  'ghibli scenery',
  'dark fantasy anime',
  'samurai anime',
  'mecha anime',
  'makoto shinkai',
];

/**
 * 1A. Wallhaven Anime API -> 4K Wallpapers (rotates diverse queries when feed query is empty)
 */
async function fetchWallhaven(query, page) {
  const q = query?.trim()
    ? query.trim()
    : WALLHAVEN_ROTATING_QUERIES[(page - 1) % WALLHAVEN_ROTATING_QUERIES.length];
  const qs = `categories=010&purity=100&sorting=relevance&q=${encodeURIComponent(
    q
  )}&page=${page}`;
  const json = await fetchProxiedJson(
    `/proxy/wallhaven/search?${qs}`,
    `https://wallhaven.cc/api/v1/search?${qs}`,
    6000
  );
  const rows = Array.isArray(json?.data) ? json.data : [];
  return rows.map((item, idx) => normalizeWallhavenItem(item, q, idx, '4K Wallpapers'));
}

/**
 * 1B. AniList GraphQL API (CORS-Native) ->
 *     Populates 4K Wallpapers (Anime banners/covers), Manga Panels (Manga covers/banners),
 *     and PNG Renders (High-res Character portraits) on every page.
 */
async function fetchAniListAll(query, page) {
  const q = query?.trim() || '';
  const gql = `query ($page: Int, $perPage: Int, $search: String) {
    anime: Page(page: $page, perPage: $perPage) {
      media(type: ANIME, search: $search, sort: POPULARITY_DESC, isAdult: false) {
        id
        title { romaji english }
        bannerImage
        coverImage { extraLarge color }
        studios(isMain: true) { nodes { name } }
        genres
        siteUrl
        popularity
        seasonYear
      }
    }
    manga: Page(page: $page, perPage: $perPage) {
      media(type: MANGA, search: $search, sort: POPULARITY_DESC, isAdult: false) {
        id
        title { romaji english }
        bannerImage
        coverImage { extraLarge color }
        genres
        siteUrl
        popularity
        startDate { year }
      }
    }
    chars: Page(page: $page, perPage: $perPage) {
      characters(search: $search, sort: FAVOURITES_DESC) {
        id
        name { full }
        image { large }
        favourites
        siteUrl
        media(perPage: 1) { nodes { title { romaji english } } }
      }
    }
  }`;

  const variables = {
    page,
    perPage: 15,
    ...(q ? { search: q } : {}),
  };

  const json = await fetchJsonFast(
    'https://graphql.anilist.co',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query: gql, variables }),
    },
    6500
  );

  const items = [];
  const data = json?.data;
  if (!data) return items;

  // Anime banners (16:9) & key covers (9:16) -> 4K Wallpapers
  (data.anime?.media || []).forEach((m, idx) => {
    const title = m.title?.english || m.title?.romaji || 'Anime';
    const studio = m.studios?.nodes?.[0]?.name || 'AniList Archive';
    const palette = m.coverImage?.color ? [m.coverImage.color] : [];
    const genres = (m.genres || []).map((g) => g.toLowerCase());

    if (m.bannerImage) {
      items.push({
        id: `al-ab-${m.id}`,
        sourceApi: 'AniList',
        title: `${title} — Widescreen Banner`,
        series: title,
        character: '',
        studio,
        category: '4K Wallpapers',
        aspectRatio: '16:9',
        width: 1920,
        height: 400,
        fileSize: 'Banner JPG',
        colorSpace: 'sRGB',
        format: 'HD BANNER',
        ext: 'jpg',
        isVideo: false,
        thumbUrl: m.bannerImage,
        fullUrl: m.bannerImage,
        sourceUrl: m.siteUrl,
        palette,
        tags: [...genres, 'anilist', 'banner', studio.toLowerCase()],
        downloads: Math.round((m.popularity || 1000) / 120),
        createdAt: `${m.seasonYear || 2025}-01-01`,
        timestamp: m.seasonYear ? `AniList • ${m.seasonYear}` : 'AniList Banner',
        featuredRank: idx * 5 + 2,
      });
    }

    if (m.coverImage?.extraLarge) {
      items.push({
        id: `al-ac-${m.id}`,
        sourceApi: 'AniList',
        title: `${title} — Key Visual`,
        series: title,
        character: '',
        studio,
        category: '4K Wallpapers',
        aspectRatio: '9:16',
        width: 920,
        height: 1300,
        fileSize: 'Key Visual',
        colorSpace: 'sRGB',
        format: 'KEY ART',
        ext: 'jpg',
        isVideo: false,
        thumbUrl: m.coverImage.extraLarge,
        fullUrl: m.coverImage.extraLarge,
        sourceUrl: m.siteUrl,
        palette,
        tags: [...genres, 'anilist', 'key visual', studio.toLowerCase()],
        downloads: Math.round((m.popularity || 1000) / 140),
        createdAt: `${m.seasonYear || 2025}-01-01`,
        timestamp: `AniList • ${studio}`,
        featuredRank: idx * 5 + 3,
      });
    }
  });

  // Manga covers & banners -> Manga Panels
  (data.manga?.media || []).forEach((m, idx) => {
    const title = m.title?.english || m.title?.romaji || 'Manga';
    const imgUrl = m.coverImage?.extraLarge || m.bannerImage;
    if (!imgUrl) return;
    const palette = m.coverImage?.color ? [m.coverImage.color] : [];
    const genres = (m.genres || []).map((g) => g.toLowerCase());

    items.push({
      id: `al-mg-${m.id}`,
      sourceApi: 'AniList Manga',
      title: `${title} — Manga Visual`,
      series: title,
      character: '',
      studio: 'Manga Archive',
      category: 'Manga Panels',
      aspectRatio: '4:5',
      width: 920,
      height: 1300,
      fileSize: 'Manga Cover',
      colorSpace: 'sRGB',
      format: 'MANGA ART',
      ext: imgUrl.endsWith('.png') ? 'png' : 'jpg',
      isVideo: false,
      thumbUrl: imgUrl,
      fullUrl: imgUrl,
      sourceUrl: m.siteUrl,
      palette,
      tags: [...genres, 'manga', 'anilist'],
      downloads: Math.round((m.popularity || 800) / 100),
      createdAt: `${m.startDate?.year || 2024}-01-01`,
      timestamp: m.startDate?.year ? `Manga • ${m.startDate.year}` : 'AniList Manga',
      featuredRank: idx * 5 + 4,
    });
  });

  // Character portraits -> PNG Renders
  (data.chars?.characters || []).forEach((c, idx) => {
    const imgUrl = c.image?.large;
    if (!imgUrl || imgUrl.includes('default.jpg')) return;
    const seriesTitle =
      c.media?.nodes?.[0]?.title?.english ||
      c.media?.nodes?.[0]?.title?.romaji ||
      'Anime Character';

    items.push({
      id: `al-ch-${c.id}`,
      sourceApi: 'AniList Character',
      title: c.name?.full || 'Character Portrait',
      series: seriesTitle,
      character: c.name?.full || '',
      studio: 'Character Render',
      category: 'PNG Renders',
      aspectRatio: '4:5',
      width: 800,
      height: 1120,
      fileSize: 'Character Art',
      colorSpace: 'sRGB',
      format: imgUrl.endsWith('.png') ? 'PNG CUT' : 'CHAR ART',
      ext: imgUrl.endsWith('.png') ? 'png' : 'jpg',
      isVideo: false,
      thumbUrl: imgUrl,
      fullUrl: imgUrl,
      sourceUrl: c.siteUrl,
      palette: [],
      tags: ['character', 'render', 'anilist', seriesTitle.toLowerCase()],
      downloads: Number(c.favourites || 250),
      createdAt: '2026-01-01',
      timestamp: `Character • ${seriesTitle}`,
      featuredRank: idx * 5 + 5,
    });
  });

  return items;
}

/**
 * 2. Sakugabooru API -> Sakuga & Clips (MP4/WebM) + Live Loops (GIF)
 *    If narrow query returns < 6 clips, falls back to tags=order:score so tab is populated.
 */
async function fetchSakugabooru(query, page) {
  const tagPart = normalizeBooruTag(query);
  const sakugaTags = tagPart ? `${tagPart} order:score` : 'order:score';

  const fetchPosts = async (tagsStr) => {
    const qs = `tags=${encodeURIComponent(tagsStr)}&limit=25&page=${page}`;
    const rows = await fetchProxiedJson(
      `/proxy/sakuga/post.json?${qs}`,
      `https://www.sakugabooru.com/post.json?${qs}`,
      5500
    );
    return Array.isArray(rows) ? rows : [];
  };

  const rows = await fetchPosts(sakugaTags);
  const videoPosts = rows.filter((p) =>
    ['mp4', 'webm', 'gif'].includes((p.file_ext || '').toLowerCase())
  );

  // Only fall back to top-scored sakuga cuts when browsing (empty query), never pollute a specific search
  if (!tagPart && videoPosts.length < 6) {
    const fallbackRows = await fetchPosts('order:score');
    const seen = new Set(videoPosts.map((p) => p.id));
    for (const p of fallbackRows) {
      if (
        !seen.has(p.id) &&
        ['mp4', 'webm', 'gif'].includes((p.file_ext || '').toLowerCase())
      ) {
        videoPosts.push(p);
      }
    }
  }

  return videoPosts.map((post, idx) => {
    const ext = (post.file_ext || 'mp4').toLowerCase();
    const isGif = ext === 'gif';
    const w = Number(post.width) || 1920;
    const h = Number(post.height) || 1080;
    const tagList = (post.tags || '').split(/\s+/).filter(Boolean);
    const primaryTag =
      tagList.find(
        (t) =>
          !['animated', 'presumed', 'effects', 'character_acting'].includes(t)
      ) ||
      query ||
      'Sakuga Cut';

    return {
      id: `sb-${post.id}`,
      sourceApi: 'Sakugabooru',
      title: `${titleCase(primaryTag)} — Cut #${post.id}`,
      series: titleCase(query || tagList[0] || 'Sakuga Archive'),
      character: '',
      studio: post.author ? `Key: ${post.author}` : 'Sakugabooru',
      category: isGif ? 'Live Loops' : 'Sakuga & Clips',
      aspectRatio: inferAspectRatio(w, h),
      width: w,
      height: h,
      fileSize: formatBytes(post.file_size),
      colorSpace: 'Rec.709',
      format: `${h >= 1080 ? '1080p' : `${h}p`} ${ext.toUpperCase()}`,
      ext,
      duration: isGif ? 'GIF Loop' : 'Sakuga Clip',
      isVideo: !isGif,
      thumbUrl: post.preview_url || post.sample_url || post.file_url,
      fullUrl: post.file_url,
      sourceUrl:
        post.source || `https://www.sakugabooru.com/post/show/${post.id}`,
      palette: [],
      tags: [...tagList.slice(0, 10), 'sakuga', ext],
      downloads: Math.max(120, Number(post.score || 10) * 45),
      createdAt: post.created_at
        ? new Date(post.created_at * 1000).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      timestamp: `Sakugabooru • #${post.id}`,
      featuredRank: idx * 5 + 2,
    };
  });
}

/**
 * 3. Nekos.best API (CORS-Native) -> Live Loops (20+ looping anime GIFs)
 */
async function fetchNekosBest(query, page) {
  const q = query?.trim();
  const loopCats = ['wave', 'dance', 'wink', 'happy'];
  const requests = [];

  if (q) {
    requests.push(
      fetchJsonFast(
        `https://nekos.best/api/v2/search?query=${encodeURIComponent(
          q
        )}&type=2&amount=20`,
        {},
        5000
      )
    );
  } else {
    // Only pull generic reaction loops on homepage explore (not during specific anime searches)
    const catA = loopCats[(page - 1) % loopCats.length];
    const catB = loopCats[page % loopCats.length];
    requests.push(
      fetchJsonFast(`https://nekos.best/api/v2/${catA}?amount=10`, {}, 5000),
      fetchJsonFast(`https://nekos.best/api/v2/${catB}?amount=10`, {}, 5000)
    );
  }

  const settled = await Promise.allSettled(requests);
  const allRows = [];
  settled.forEach((r) => {
    if (r.status === 'fulfilled' && Array.isArray(r.value?.results)) {
      allRows.push(...r.value.results);
    }
  });

  if (allRows.length === 0) {
    throw new Error('Nekos.best unavailable');
  }

  return allRows
    .filter((item) => item?.url)
    .map((item, idx) => ({
      id: `nb-${page}-${item.url.split('/').pop() || idx}`,
      sourceApi: 'Nekos.best',
      title: item.anime_name
        ? `${item.anime_name} — Loop`
        : `Anime GIF Loop #${idx + 1}`,
      series: item.anime_name || 'Anime Loops',
      character: '',
      studio: 'Nekos.best',
      category: 'Live Loops',
      aspectRatio: '16:9',
      width: 540,
      height: 304,
      fileSize: 'GIF Loop',
      colorSpace: 'sRGB',
      format: 'GIF',
      ext: 'gif',
      duration: 'GIF Loop',
      isVideo: false,
      thumbUrl: item.url,
      fullUrl: item.url,
      sourceUrl: item.url,
      palette: [],
      tags: [
        'gif',
        'loop',
        'nekos.best',
        (item.anime_name || '').toLowerCase(),
      ].filter(Boolean),
      downloads: 420 + idx * 19,
      createdAt: new Date().toISOString().slice(0, 10),
      timestamp: 'Nekos.best • GIF',
      featuredRank: idx * 5 + 3,
    }));
}

/**
 * 4A. Waifu.im API (CORS-Native) -> PNG Renders & Character Art (browse mode only)
 */
async function fetchWaifuIm(query) {
  if (query?.trim()) return [];
  const url = `https://api.waifu.im/search?included_tags=maid&many=true&is_nsfw=false`;
  const json = await fetchJsonFast(url, {}, 5500);
  const rows = Array.isArray(json?.images) ? json.images : [];

  return rows.map((img, idx) => {
    const w = Number(img.width) || 1200;
    const h = Number(img.height) || 1600;
    const ext = (img.extension || '.png').replace('.', '').toLowerCase();
    const palette = img.dominant_color ? [img.dominant_color] : [];
    const tagNames = (img.tags || []).map((t) => t.name).filter(Boolean);

    return {
      id: `wim-${img.image_id || idx}`,
      sourceApi: 'Waifu.im',
      title: tagNames.length
        ? `${titleCase(tagNames[0])} Character Art`
        : `Character Render #${img.image_id}`,
      series: 'Waifu.im Curated',
      character: '',
      studio: img.artist?.name || 'Character Render',
      category: 'PNG Renders',
      aspectRatio: inferAspectRatio(w, h),
      width: w,
      height: h,
      fileSize: formatBytes(img.byte_size),
      colorSpace: 'sRGB',
      format: ext === 'png' ? 'PNG RENDER' : `${ext.toUpperCase()} ART`,
      ext,
      isVideo: false,
      thumbUrl: img.url,
      fullUrl: img.url,
      sourceUrl: img.source || img.url,
      palette,
      tags: [...tagNames, 'render', 'character', 'waifu.im'],
      downloads: Number(img.favorites || 40) * 8,
      createdAt: (img.uploaded_at || new Date().toISOString()).slice(0, 10),
      timestamp: `Waifu.im • ${w}×${h}`,
      featuredRank: idx * 5 + 4,
    };
  });
}

/**
 * 4B & 5B. Safebooru -> PNG Renders (solo+highres) AND Manga Panels (manga+monochrome)
 */
async function fetchSafebooru(query, page) {
  const tagPart = normalizeBooruTag(query);
  const renderTags = tagPart || 'solo highres';
  const mangaTags = tagPart ? `${tagPart} monochrome` : 'manga monochrome';

  const fetchBooru = async (tagsStr) => {
    const qs = `page=dapi&s=post&q=index&json=1&limit=20&pid=${Math.max(
      0,
      page - 1
    )}&tags=${encodeURIComponent(tagsStr)}`;
    const rows = await fetchProxiedJson(
      `/proxy/safebooru/index.php?${qs}`,
      `https://safebooru.org/index.php?${qs}`,
      5500
    );
    return Array.isArray(rows) ? rows : [];
  };

  const [renderRes, mangaRes] = await Promise.allSettled([
    fetchBooru(renderTags),
    fetchBooru(mangaTags),
  ]);

  const mapRows = (rows, forcedCategory) =>
    rows
      .filter((post) => post?.image && post?.directory)
      .map((post, idx) => {
        const fullUrl =
          post.file_url ||
          `https://safebooru.org/images/${post.directory}/${post.image}`;
        const thumbUrl = post.sample_url || post.preview_url || fullUrl;
        const ext = (post.image.split('.').pop() || 'jpg').toLowerCase();
        const w = Number(post.width) || 1600;
        const h = Number(post.height) || 1200;
        const tagList = (post.tags || '').split(/\s+/).filter(Boolean);
        const isTransparent = tagList.includes('transparent_background');

        return {
          id: `sfb-${forcedCategory === 'Manga Panels' ? 'mg-' : ''}${post.id}`,
          sourceApi: 'Safebooru',
          title: titleCase(
            tagList.slice(0, 3).join(' ') || `Illustration #${post.id}`
          ),
          series: titleCase(query || 'Safebooru Archive'),
          character: '',
          studio: 'Safebooru',
          category: forcedCategory,
          aspectRatio: inferAspectRatio(w, h),
          width: w,
          height: h,
          fileSize: 'Original File',
          colorSpace: isTransparent ? 'sRGB Alpha' : 'sRGB',
          format:
            forcedCategory === 'Manga Panels'
              ? 'MANGA INK'
              : isTransparent
              ? 'PNG Alpha'
              : ext.toUpperCase(),
          ext,
          isVideo: false,
          thumbUrl,
          fullUrl,
          sourceUrl:
            post.source && /^https?:\/\//.test(post.source)
              ? post.source
              : `https://safebooru.org/index.php?page=post&s=view&id=${post.id}`,
          palette: [],
          tags: [...tagList.slice(0, 10), 'safebooru'],
          downloads: Math.max(85, Number(post.score || 5) * 28),
          createdAt: post.change
            ? new Date(Number(post.change) * 1000).toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10),
          timestamp: `Safebooru • #${post.id}`,
          featuredRank: idx * 5 + 5,
        };
      });

  const combined = [];
  if (renderRes.status === 'fulfilled') {
    combined.push(...mapRows(renderRes.value, 'PNG Renders'));
  }
  if (mangaRes.status === 'fulfilled') {
    combined.push(...mapRows(mangaRes.value, 'Manga Panels'));
  }
  if (renderRes.status === 'rejected' && mangaRes.status === 'rejected') {
    throw new Error('Safebooru unavailable');
  }
  return combined;
}

/**
 * 5A. Jikan v4 API (CORS-Native) -> Manga Panels
 */
async function fetchJikanManga(query, page) {
  const q = query?.trim() || '';
  const url = q
    ? `https://api.jikan.moe/v4/manga?q=${encodeURIComponent(
        q
      )}&page=${page}&limit=16&sfw=true`
    : `https://api.jikan.moe/v4/top/manga?page=${page}&limit=16`;

  const json = await fetchJsonFast(url, {}, 5500);
  const rows = Array.isArray(json?.data) ? json.data : [];

  return rows
    .filter(
      (m) =>
        m.images?.jpg?.large_image_url ||
        m.images?.webp?.large_image_url ||
        m.images?.jpg?.image_url
    )
    .map((manga, idx) => {
      const imgUrl =
        manga.images?.jpg?.large_image_url ||
        manga.images?.webp?.large_image_url ||
        manga.images?.jpg?.image_url;
      const authorName = manga.authors?.[0]?.name || 'Manga Cover';
      const genres = (manga.genres || []).map((g) => g.name.toLowerCase());

      return {
        id: `jk-m-${manga.mal_id}`,
        sourceApi: 'Jikan Manga',
        title: `${manga.title_english || manga.title} — Cover`,
        series: manga.title,
        character: '',
        studio: authorName,
        category: 'Manga Panels',
        aspectRatio: '4:5',
        width: 1100,
        height: 1600,
        fileSize: 'Cover JPG',
        colorSpace: 'sRGB',
        format: 'MANGA JPG',
        ext: 'jpg',
        isVideo: false,
        thumbUrl: manga.images?.jpg?.image_url || imgUrl,
        fullUrl: imgUrl,
        sourceUrl: manga.url,
        palette: [],
        tags: [...genres, 'manga', 'cover', 'jikan'],
        downloads: Number(manga.members ? Math.round(manga.members / 300) : 320),
        createdAt: (manga.published?.from || new Date().toISOString()).slice(
          0,
          10
        ),
        timestamp: manga.chapters ? `${manga.chapters} Chapters` : 'Manga Volume',
        featuredRank: idx * 5 + 4,
      };
    });
}

/**
 * 6. Wallhaven Key-Frame / Action Still Supplement for Sakuga & Clips when Sakugabooru
 *    is blocked on strict networks, ensuring Sakuga & Clips always has content.
 */
async function fetchWallhavenSakugaKeyFrames(query, page) {
  const q = query?.trim() ? `${query.trim()} action` : 'sakuga anime';
  const qs = `categories=010&purity=100&sorting=favorites&q=${encodeURIComponent(
    q
  )}&page=${page}`;
  const json = await fetchProxiedJson(
    `/proxy/wallhaven/search?${qs}`,
    `https://wallhaven.cc/api/v1/search?${qs}`,
    5500
  );
  const rows = Array.isArray(json?.data) ? json.data.slice(0, 12) : [];
  return rows.map((item, idx) =>
    normalizeWallhavenItem(item, query || 'Sakuga Key Frames', idx, 'Sakuga & Clips')
  );
}

export function getFallbackAssets(query = '') {
  const q = query.trim().toLowerCase();
  if (!q) return CURATED_HERO_PINS;

  const matched = CURATED_HERO_PINS.filter(
    (item) =>
      item.series.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.studio.toLowerCase().includes(q) ||
      item.tags.some((t) => t.includes(q))
  );
  return matched;
}

function interleaveAndDedupe(sourceArrays) {
  const seenUrls = new Set();
  const seenIds = new Set();
  const merged = [];
  const maxLen = Math.max(0, ...sourceArrays.map((arr) => arr.length));

  for (let i = 0; i < maxLen; i++) {
    for (const arr of sourceArrays) {
      const item = arr[i];
      if (!item || !item.fullUrl) continue;
      if (seenUrls.has(item.fullUrl) || seenIds.has(item.id)) continue;
      seenUrls.add(item.fullUrl);
      seenIds.add(item.id);
      merged.push(item);
    }
  }

  return merged;
}

/**
 * Queries all anime media sources in parallel across all 5 categories,
 * normalizes and deduplicates results, and logs failed sources cleanly.
 */
export async function searchAllSources(query = '', page = 1) {
  const effectiveQuery = query?.trim() || 'anime';

  const fetchers = [
    { name: 'Pinterest RSS', fn: () => fetchPinterestFeed(query, page) },
    { name: 'Pinterest Search', fn: () => searchPinterestPins(query, page) },
    { name: 'Wallhaven', fn: () => fetchWallhaven(query, page) },
    { name: 'AniList', fn: () => fetchAniListAll(query, page) },
    { name: 'Sakugabooru', fn: () => fetchSakugabooru(query, page) },
    { name: 'Nekos.best', fn: () => fetchNekosBest(query, page) },
    { name: 'Waifu.im', fn: () => fetchWaifuIm(query) },
    { name: 'Safebooru', fn: () => fetchSafebooru(query, page) },
    { name: 'Jikan Manga', fn: () => fetchJikanManga(query, page) },
  ];

  const settled = await Promise.allSettled(fetchers.map((f) => f.fn()));

  const successfulArrays = [];
  const sourcesStatus = [];

  settled.forEach((result, i) => {
    const name = fetchers[i].name;
    if (result.status === 'fulfilled' && Array.isArray(result.value)) {
      const filteredList = query?.trim()
        ? result.value.filter((it) => matchesSearchRelevance(it, query))
        : result.value;
      successfulArrays.push(filteredList);
      sourcesStatus.push({ name, ok: true, count: filteredList.length });
    } else {
      const msg = result.reason?.message || 'Request failed';
      console.warn(`[OtakuVault] ${name} source failed:`, msg);
      sourcesStatus.push({ name, ok: false, count: 0, error: msg });
    }
  });

  let items = deduplicateAssets(interleaveAndDedupe(successfulArrays));

  // If Sakugabooru failed or returned 0 clips, supplement Sakuga & Clips with real Wallhaven key frames
  const sakugaCount = items.filter((it) => it.category === 'Sakuga & Clips').length;
  if (sakugaCount === 0) {
    try {
      const keyFrames = await fetchWallhavenSakugaKeyFrames(query, page);
      const relevantFrames = query?.trim()
        ? keyFrames.filter((it) => matchesSearchRelevance(it, query))
        : keyFrames;
      if (relevantFrames.length > 0) {
        items = deduplicateAssets([...items, ...relevantFrames]);
      }
    } catch {
      // Ignore if offline
    }
  }

  items = interleaveDiverseFeed(items);

  if (items.length === 0 && page === 1) {
    console.warn(
      '[OtakuVault] All external sources returned 0 results; loading matching fallback visuals.'
    );
    items = getFallbackAssets(query);
  }

  return { items, sourcesStatus };
}
