/**
 * OtakuVault Canonical Media Hash & Repost Deduplication
 * Ensures zero duplicate pins/wallpapers across sizes, CDNs, and infinite scroll pages.
 */

export function getCanonicalMediaKey(asset) {
  if (!asset) return '';
  const rawUrl = (asset.fullUrl || asset.thumbUrl || '').trim();
  if (!rawUrl) return asset.id || '';

  // Handle data:/blob: uploads safely
  if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
    return asset.id || rawUrl.slice(0, 64);
  }

  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname;

    // 1. Pinterest CDN: strip domain & size folder (/236x/, /474x/, /564x/, /736x/, /originals/)
    if (host.includes('pinimg.com')) {
      const filename = pathname.split('/').filter(Boolean).pop() || pathname;
      return `pinimg:${filename.toLowerCase()}`;
    }

    // 2. Wallhaven CDN: normalize full & thumb URLs by wallhaven image ID
    if (host.includes('wallhaven.cc')) {
      const match = pathname.match(/wallhaven-([a-z0-9]+)\./i) || pathname.match(/\/([a-z0-9]{6})\.(?:jpg|png|webp)$/i);
      if (match?.[1]) {
        return `wh:${match[1].toLowerCase()}`;
      }
    }

    // 3. AniList CDN: normalize by path filename
    if (host.includes('anilist.co')) {
      const filename = pathname.split('/').filter(Boolean).pop() || pathname;
      return `al:${filename.toLowerCase()}`;
    }

    // 4. All other URLs: strip protocol and query parameters (?width=...)
    return `${host}${pathname}`.toLowerCase();
  } catch {
    return rawUrl.split('?')[0].replace(/^https?:\/\//i, '').toLowerCase();
  }
}

export function getRepostSignature(asset) {
  if (!asset) return '';
  const normTitle = (asset.title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const normSeries = (asset.series || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  if (!normTitle || normTitle.length < 6) return '';
  return `${normTitle}|${normSeries}|${asset.width || 0}x${asset.height || 0}`;
}

/**
 * Deduplicates an array of assets against an optional persistent seenKeys Set
 * (mutating/updating seenKeys if provided so pagination never repeats images).
 */
export function deduplicateAssets(assets = [], persistentSeenKeys = null) {
  const seenKeys = persistentSeenKeys || new Set();
  const unique = [];

  for (const asset of assets) {
    if (!asset) continue;
    const mediaKey = getCanonicalMediaKey(asset);
    const repostSig = getRepostSignature(asset);
    const idKey = asset.id ? `id:${asset.id}` : '';

    if (mediaKey && seenKeys.has(mediaKey)) continue;
    if (repostSig && seenKeys.has(repostSig)) continue;
    if (idKey && seenKeys.has(idKey)) continue;

    if (mediaKey) seenKeys.add(mediaKey);
    if (repostSig) seenKeys.add(repostSig);
    if (idKey) seenKeys.add(idKey);

    unique.push(asset);
  }

  return unique;
}
