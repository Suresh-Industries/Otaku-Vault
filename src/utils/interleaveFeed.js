/**
 * OtakuVault Round-Robin Visual Interleaving Engine
 * Groups assets by visual theme/category/hue and interleaves them round-robin
 * while preventing identical dominant colors or series from sitting adjacent.
 */

function classifyVisualBucket(asset) {
  if (asset.themeBucket) return asset.themeBucket;

  if (asset.category === 'Manga Panels') return 'Manga Ink';
  if (asset.category === 'Sakuga & Clips') return 'Sakuga Clips';
  if (asset.category === 'Live Loops') return 'Live Loops';
  if (asset.category === 'PNG Renders') return 'Character Art';

  const haystack = `${asset.title || ''} ${asset.series || ''} ${(asset.tags || []).join(' ')}`.toLowerCase();
  if (/cyber|neon|night|city|edgerunner|akira/.test(haystack)) return 'Neon/Cyber';
  if (/ghibli|nature|forest|meadow|pastoral|garden|violet/.test(haystack)) return 'Nature/Pastoral';
  if (/sword|fight|demon|titan|dark|berserk|jujutsu|crimson/.test(haystack)) return 'Action/Dark';
  if (/shinkai|twilight|train|your name|kimi no na wa|sky/.test(haystack)) return 'Twilight/Shinkai';

  // Fall back to dominant hex hue family if available
  const hex = asset.palette?.[0];
  if (hex) return `Hue:${hex.slice(0, 4).toUpperCase()}`;

  return asset.sourceApi || 'Editorial Stills';
}

/**
 * Interleaves assets round-robin across visual buckets and avoids adjacent
 * cards sharing the exact same primary palette hex or series.
 */
export function interleaveDiverseFeed(assets = []) {
  if (!Array.isArray(assets) || assets.length <= 2) return assets;

  const bucketsMap = new Map();
  for (const asset of assets) {
    const bucket = classifyVisualBucket(asset);
    if (!bucketsMap.has(bucket)) {
      bucketsMap.set(bucket, []);
    }
    bucketsMap.get(bucket).push(asset);
  }

  const bucketKeys = Array.from(bucketsMap.keys());
  const roundRobinPool = [];

  let remaining = true;
  let round = 0;
  while (remaining) {
    remaining = false;
    for (const key of bucketKeys) {
      const list = bucketsMap.get(key);
      if (round < list.length) {
        roundRobinPool.push(list[round]);
        remaining = true;
      }
    }
    round += 1;
  }

  // Second pass: local anti-clumping swap to avoid identical adjacent hex or series
  const ordered = [];
  const pool = [...roundRobinPool];

  while (pool.length > 0) {
    const prev = ordered[ordered.length - 1];
    if (!prev) {
      ordered.push(pool.shift());
      continue;
    }

    const prevHex = (prev.palette?.[0] || '').toLowerCase();
    const prevSeries = (prev.series || '').toLowerCase();

    let pickIdx = pool.findIndex((cand) => {
      const candHex = (cand.palette?.[0] || '').toLowerCase();
      const candSeries = (cand.series || '').toLowerCase();
      const hexClash = prevHex && candHex && prevHex === candHex;
      const seriesClash = prevSeries && candSeries && prevSeries === candSeries;
      return !hexClash && !seriesClash;
    });

    if (pickIdx === -1) {
      pickIdx = pool.findIndex((cand) => {
        const candHex = (cand.palette?.[0] || '').toLowerCase();
        return !(prevHex && candHex && prevHex === candHex);
      });
    }

    if (pickIdx === -1) pickIdx = 0;
    ordered.push(pool.splice(pickIdx, 1)[0]);
  }

  return ordered;
}
