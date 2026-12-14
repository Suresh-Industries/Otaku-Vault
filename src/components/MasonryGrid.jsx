import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import AssetCard from './AssetCard';
import SkeletonCard from './SkeletonCard';

function getColumnCount(width) {
  if (width >= 1536) return 5;
  if (width >= 1180) return 4;
  if (width >= 860) return 3;
  if (width >= 560) return 2;
  return 1;
}

function getAspectHeightRatio(asset) {
  if (asset.width && asset.height) {
    return asset.height / asset.width;
  }
  const [w, h] = (asset.aspectRatio || '16:9').split(':').map(Number);
  if (!w || !h) return 9 / 16;
  return h / w;
}

const SKELETON_RATIOS = [
  '16:9',
  '4:5',
  '9:16',
  '1:1',
  '16:9',
  '4:5',
  '9:16',
  '4:5',
  '16:9',
  '9:16',
];

export default function MasonryGrid({
  assets,
  isLoading,
  isLoadingMore,
  hasMore,
  onLoadMore,
  savedAssetIds,
  batchQueueIds,
  onToggleSave,
  onToggleBatch,
  onQuickDownload,
  onSelectAsset,
  onColorSelect,
  onMediaError,
}) {
  const [columnCount, setColumnCount] = useState(() =>
    typeof window !== 'undefined' ? getColumnCount(window.innerWidth) : 4
  );
  const sentinelRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      setColumnCount(getColumnCount(window.innerWidth));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Optional IntersectionObserver infinite scroll trigger when reaching bottom
  useEffect(() => {
    if (!hasMore || isLoading || isLoadingMore || !onLoadMore) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '360px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isLoading, isLoadingMore, onLoadMore]);

  // Shortest-column-first distribution
  const columns = useMemo(() => {
    const cols = Array.from({ length: columnCount }, () => []);
    const heights = new Array(columnCount).fill(0);

    assets.forEach((asset, index) => {
      let shortestIdx = 0;
      for (let c = 1; c < columnCount; c++) {
        if (heights[c] < heights[shortestIdx]) {
          shortestIdx = c;
        }
      }
      cols[shortestIdx].push({ asset, index });
      heights[shortestIdx] += getAspectHeightRatio(asset) + 0.08;
    });

    return cols;
  }, [assets, columnCount]);

  if (isLoading && assets.length === 0) {
    const skelCols = Array.from({ length: columnCount }, (_, c) =>
      Array.from({ length: 3 }, (__, r) => ({
        ratio: SKELETON_RATIOS[(c * 3 + r) % SKELETON_RATIOS.length],
        idx: c * 3 + r,
      }))
    );
    return (
      <div
        className="grid gap-5 items-start"
        style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
      >
        {skelCols.map((col, cIdx) => (
          <div key={`skel-col-${cIdx}`} className="flex flex-col gap-5">
            {col.map((item) => (
              <SkeletonCard
                key={`skel-${item.idx}`}
                ratio={item.ratio}
                index={item.idx}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (!isLoading && assets.length === 0) {
    return (
      <div
        className="my-16 mx-auto max-w-md rounded-2xl border p-10 text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <p
          className="font-mono text-xs uppercase tracking-[0.22em] mb-2"
          style={{ color: 'var(--accent-primary)' }}
        >
          空蔵 • Vault Empty
        </p>
        <h3 className="font-serif text-2xl font-semibold mb-2">
          No matching media found
        </h3>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Try searching another anime title (e.g., Frieren, Demon Slayer,
          Cyberpunk), clearing your color-vibe swatch, or resetting filters.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <div
        className="grid gap-5 items-start"
        style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
      >
        {columns.map((colItems, colIdx) => (
          <div key={`col-${colIdx}`} className="flex flex-col gap-5">
            {colItems.map(({ asset, index }) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                index={index}
                isSaved={savedAssetIds.has(asset.id)}
                isInBatch={batchQueueIds.has(asset.id)}
                onToggleSave={onToggleSave}
                onToggleBatch={onToggleBatch}
                onQuickDownload={onQuickDownload}
                onSelectAsset={onSelectAsset}
                onColorSelect={onColorSelect}
                onMediaError={onMediaError}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Pagination / Infinite Scroll Load More Footer */}
      {hasMore && (
        <div
          ref={sentinelRef}
          className="flex flex-col items-center justify-center pt-4 pb-6 gap-3"
        >
          <button
            type="button"
            disabled={isLoadingMore}
            onClick={onLoadMore}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-xs font-mono uppercase tracking-widest border transition-all duration-200 hover:border-[#D4AF37] disabled:opacity-60"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {isLoadingMore ? (
              <>
                <Loader2
                  size={15}
                  className="animate-spin"
                  style={{ color: 'var(--accent-primary)' }}
                />
                <span>Fetching Next Page From Anime Sources...</span>
              </>
            ) : (
              <>
                <Sparkles
                  size={14}
                  style={{ color: 'var(--accent-primary)' }}
                />
                <span>Load More From Archive</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
