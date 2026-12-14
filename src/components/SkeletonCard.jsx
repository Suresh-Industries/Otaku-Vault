import React from 'react';

export default function SkeletonCard({ ratio = '4:5', index = 0 }) {
  const [rw, rh] = ratio.split(':').map(Number);
  const aspectRatio = rw && rh ? `${rw} / ${rh}` : '4 / 5';

  return (
    <div
      className="relative w-full overflow-hidden rounded-[12px] border sumi-shimmer select-none"
      style={{
        aspectRatio,
        borderColor: 'var(--border-hairline)',
        animationDelay: `${(index % 6) * 0.14}s`,
      }}
      aria-hidden="true"
    >
      {/* Top-Left Pulsing Resolution Sync Badge */}
      <div
        className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-mono tracking-wider uppercase animate-pulse border"
        style={{
          backgroundColor: 'rgba(14, 15, 18, 0.55)',
          borderColor: 'rgba(212, 175, 55, 0.25)',
          color: '#D4AF37',
        }}
      >
        4K • SYNCING
      </div>

      {/* Centered Japanese Seal Watermark */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 pointer-events-none">
        <span
          className="font-serif text-lg sm:text-xl font-semibold tracking-[0.25em] opacity-30"
          style={{ color: 'var(--accent-primary)' }}
        >
          オタク蔵
        </span>
        <span
          className="font-mono text-[10px] tracking-[0.22em] opacity-25"
          style={{ color: 'var(--text-muted)' }}
        >
          読み込み中
        </span>
      </div>
    </div>
  );
}
