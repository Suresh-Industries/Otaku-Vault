import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Check,
  Download,
  Film,
  Layers,
  Play,
  Sparkles,
  FileCode2,
} from 'lucide-react';

function getCategoryIcon(category) {
  switch (category) {
    case 'Sakuga & Clips':
      return Play;
    case 'Live Loops':
      return Film;
    case 'PNG Renders':
      return Layers;
    case 'Manga Panels':
      return FileCode2;
    default:
      return Sparkles;
  }
}

function getAspectDimensions(aspectRatio = '16:9', width, height) {
  if (width && height) return { w: width, h: height };
  const [rw, rh] = (aspectRatio || '16:9').split(':').map(Number);
  return { w: rw || 16, h: rh || 9 };
}

export default function AssetCard({
  asset,
  index,
  isSaved,
  isInBatch,
  onToggleSave,
  onToggleBatch,
  onQuickDownload,
  onSelectAsset,
  onColorSelect,
  onMediaError,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [triedProxy, setTriedProxy] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const imgRef = useRef(null);

  const isMotionCard =
    asset.category === 'Sakuga & Clips' || asset.category === 'Live Loops';
  const isTransparentRender = asset.category === 'PNG Renders';

  const { w: aspectW, h: aspectH } = useMemo(
    () => getAspectDimensions(asset.aspectRatio, asset.width, asset.height),
    [asset.aspectRatio, asset.width, asset.height]
  );

  const CategoryIcon = getCategoryIcon(asset.category);

  const baseThumb = asset.thumbUrl || asset.fullUrl;
  const imgSrc = useMemo(() => {
    if (!baseThumb) return '';
    if (
      triedProxy &&
      import.meta.env.DEV &&
      /^https?:\/\//i.test(baseThumb)
    ) {
      return `/__otaku_proxy?url=${encodeURIComponent(baseThumb)}`;
    }
    return baseThumb;
  }, [baseThumb, triedProxy]);

  useEffect(() => {
    setIsImageLoaded(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsImageLoaded(true);
    }
  }, [imgSrc]);

  const videoSrc = useMemo(() => {
    if (!asset.isVideo || !asset.fullUrl) return '';
    if (
      import.meta.env.DEV &&
      /^https?:\/\//i.test(asset.fullUrl) &&
      asset.sourceApi === 'Sakugabooru'
    ) {
      return `/__otaku_proxy?url=${encodeURIComponent(asset.fullUrl)}`;
    }
    return asset.fullUrl;
  }, [asset.isVideo, asset.fullUrl, asset.sourceApi]);

  const handleImageError = () => {
    if (!triedProxy && import.meta.env.DEV && /^https?:\/\//i.test(baseThumb)) {
      setTriedProxy(true);
      return;
    }
    if (onMediaError) {
      onMediaError(asset.id);
    }
  };

  const handleDownloadClick = async (e) => {
    e.stopPropagation();
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await onQuickDownload(asset);
    } finally {
      setTimeout(() => setIsDownloading(false), 350);
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.42,
        delay: Math.min((index % 12) * 0.03, 0.28),
        ease: [0.22, 1, 0.36, 1],
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelectAsset(asset)}
      className="group relative overflow-hidden rounded-[12px] cursor-pointer border transition-all duration-300 editorial-transition select-none"
      style={{
        borderColor: isInBatch
          ? 'var(--accent-primary)'
          : 'var(--border-hairline)',
        backgroundColor: isTransparentRender
          ? 'var(--bg-elevated)'
          : 'var(--bg-surface)',
      }}
    >
      {/* Artwork / Media Stage */}
      <div
        className={`relative w-full overflow-hidden ${
          isTransparentRender ? 'alpha-checkerboard' : ''
        }`}
        style={{
          aspectRatio: `${aspectW} / ${aspectH}`,
          backgroundColor: isTransparentRender
            ? undefined
            : asset.palette?.[0] || '#16181D',
        }}
      >
        {/* At Rest: Lightweight Thumbnail with Dominant-Color Blur-Up Reveal */}
        {asset.isVideoUpload && asset.uploadedUrl ? (
          <video
            src={asset.uploadedUrl}
            muted
            loop
            playsInline
            autoPlay={isHovered}
            className="w-full h-full object-cover transition-transform duration-500 editorial-transition group-hover:scale-[1.03]"
          />
        ) : (
          <img
            ref={imgRef}
            src={imgSrc}
            alt={`${asset.title} — ${asset.series}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onLoad={() => setIsImageLoaded(true)}
            onError={handleImageError}
            className={`w-full h-full object-cover transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] ${
              isImageLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03]'
            }`}
          />
        )}

        {/* On Hover: Real MP4 / WebM Autoplay Video Overlay for Sakuga Cards */}
        {asset.isVideo && isHovered && !videoFailed && videoSrc && (
          <video
            src={videoSrc}
            muted
            loop
            playsInline
            autoPlay
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        )}

        {/* Top-Left Subtle Category & Source Badge */}
        <div
          className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono tracking-tight backdrop-blur-md transition-opacity duration-200"
          style={{
            backgroundColor: 'rgba(14, 15, 18, 0.74)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            color: '#F4F1EA',
          }}
        >
          <CategoryIcon
            size={11}
            strokeWidth={1.75}
            className={isMotionCard ? 'text-[#D4AF37]' : 'text-[#F4F1EA]/80'}
          />
          <span>
            {asset.duration
              ? asset.duration
              : isTransparentRender
              ? 'PNG α'
              : asset.sourceApi || asset.aspectRatio}
          </span>
        </div>

        {/* Always-Visible Subtle Saved Indicator if Saved (when not hovered) */}
        {isSaved && !isHovered && (
          <div
            className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full flex items-center justify-center shadow-md"
            style={{
              backgroundColor: 'rgba(14, 15, 18, 0.78)',
              border: '1px solid rgba(212, 175, 55, 0.55)',
            }}
          >
            <Bookmark
              size={13}
              fill="#D4AF37"
              color="#D4AF37"
              strokeWidth={1.5}
            />
          </div>
        )}

        {/* Hover Scrim & Editorial Controls */}
        <div
          className={`absolute inset-0 z-20 flex flex-col justify-between p-3 transition-opacity duration-300 editorial-transition ${
            isHovered || isInBatch
              ? 'opacity-100'
              : 'opacity-0 pointer-events-none'
          }`}
          style={{
            background: 'var(--scrim-card)',
          }}
        >
          {/* Top-Right: Save to Board + Add to Batch Queue */}
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBatch(asset.id);
              }}
              title={
                isInBatch ? 'Remove from Batch Queue' : 'Add to Batch Queue'
              }
              aria-label="Toggle batch queue"
              className="h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[11px] font-mono backdrop-blur-md transition-all duration-200 border"
              style={
                isInBatch
                  ? {
                      backgroundColor: '#D4AF37',
                      borderColor: '#D4AF37',
                      color: '#0E0F12',
                    }
                  : {
                      backgroundColor: 'rgba(14, 15, 18, 0.68)',
                      borderColor: 'rgba(255, 255, 255, 0.16)',
                      color: '#F4F1EA',
                    }
              }
            >
              <span
                className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ${
                  isInBatch
                    ? 'border-[#0E0F12] bg-[#0E0F12]/15'
                    : 'border-white/40'
                }`}
              >
                {isInBatch && <Check size={10} strokeWidth={2.5} />}
              </span>
              <span className="hidden sm:inline">Queue</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(asset.id);
              }}
              title={isSaved ? 'Saved in Vault' : 'Save to Board'}
              aria-label="Save to Vault Board"
              className="w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all duration-200 border hover:scale-105"
              style={
                isSaved
                  ? {
                      backgroundColor: 'rgba(212, 175, 55, 0.22)',
                      borderColor: '#D4AF37',
                      color: '#D4AF37',
                    }
                  : {
                      backgroundColor: 'rgba(14, 15, 18, 0.68)',
                      borderColor: 'rgba(255, 255, 255, 0.16)',
                      color: '#F4F1EA',
                    }
              }
            >
              <Bookmark
                size={15}
                strokeWidth={1.6}
                fill={isSaved ? '#D4AF37' : 'none'}
              />
            </button>
          </div>

          {/* Bottom Row: Title/Series/Palette Dots (Left) + Quick Download Pill (Right) */}
          <div className="flex items-end justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-[#D4AF37] truncate tracking-wide">
                {asset.series} {asset.studio ? `• ${asset.studio}` : ''}
              </p>
              <h3 className="font-serif text-base sm:text-lg font-semibold leading-tight text-[#F4F1EA] truncate">
                {asset.title}
              </h3>

              {/* Palette Dots (when provided by API or extracted) */}
              <div className="flex items-center gap-1.5 mt-2">
                {(asset.palette || []).slice(0, 4).map((hex, i) => (
                  <button
                    key={`${asset.id}-dot-${i}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onColorSelect(hex, hex);
                    }}
                    title={`Filter vault by tone ${hex}`}
                    aria-label={`Filter by color ${hex}`}
                    className="w-3.5 h-3.5 rounded-full border border-white/35 transition-transform hover:scale-125"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="text-[10px] font-mono text-[#F4F1EA]/75">
                  {asset.width}×{asset.height}
                </span>
              </div>
            </div>

            {/* Glassmorphic Quick Download Pill */}
            <button
              type="button"
              onClick={handleDownloadClick}
              title={`Download original (${asset.width}x${asset.height})`}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono font-medium backdrop-blur-md transition-all duration-200 border hover:bg-[#D4AF37] hover:text-[#0E0F12] hover:border-[#D4AF37]"
              style={{
                backgroundColor: 'rgba(22, 24, 29, 0.82)',
                borderColor: 'rgba(255, 255, 255, 0.2)',
                color: '#F4F1EA',
              }}
            >
              <Download
                size={12}
                strokeWidth={1.75}
                className={isDownloading ? 'animate-bounce' : ''}
              />
              <span>{asset.format}</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
