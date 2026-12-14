This file is a merged representation of the entire codebase, combined into a single document by Repomix.

# File Summary

## Purpose
This file contains a packed representation of the entire repository's contents.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  components/
    AssetCard.jsx
    AssetModal.jsx
    FilterRibbon.jsx
    MasonryGrid.jsx
    Navbar.jsx
    UploadModal.jsx
    VaultDrawer.jsx
  data/
    vaultAssets.js
  utils/
    artworkGenerator.js
    colorMatcher.js
    downloadHelper.js
  App.jsx
  index.css
  main.jsx
index.html
package.json
postcss.config.js
tailwind.config.js
vite.config.js
```

# Files

## File: src/components/AssetCard.jsx
```javascript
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
import {
  getAssetPreviewUrl,
  getPreviewDimensions,
  renderAssetToCanvas,
} from '../utils/artworkGenerator';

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
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const motionCanvasRef = useRef(null);

  const isMotionCard =
    asset.category === 'Sakuga & Clips' || asset.category === 'Live Loops';
  const isTransparentRender = asset.category === 'PNG Renders';

  const previewUrl = useMemo(() => getAssetPreviewUrl(asset, 560), [asset]);
  const { width: aspectW, height: aspectH } = useMemo(
    () => getPreviewDimensions(asset, 560),
    [asset]
  );

  const CategoryIcon = getCategoryIcon(asset.category);

  // Smooth 60fps canvas animation preview ONLY on hover for motion/loop cards
  useEffect(() => {
    if (!isHovered || !isMotionCard || asset.uploadedUrl) return;
    const canvas = motionCanvasRef.current;
    if (!canvas) return;

    let rafId;
    const start = performance.now();

    const loop = (now) => {
      const elapsedSec = (now - start) / 1000;
      renderAssetToCanvas(asset, canvas, {
        width: 560,
        height: Math.round((560 * aspectH) / aspectW),
        time: 0.4 + elapsedSec * 0.65,
      });
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isHovered, isMotionCard, asset, aspectW, aspectH]);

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
        duration: 0.45,
        delay: Math.min((index % 10) * 0.035, 0.3),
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
      {/* Artwork Stage */}
      <div
        className={`relative w-full overflow-hidden ${
          isTransparentRender ? 'alpha-checkerboard' : ''
        }`}
        style={{ aspectRatio: `${aspectW} / ${aspectH}` }}
      >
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
            src={previewUrl}
            alt={`${asset.title} — ${asset.series}`}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 editorial-transition group-hover:scale-[1.03]"
          />
        )}

        {/* Live 60fps Canvas Motion Preview Overlay on Hover */}
        {isMotionCard && isHovered && !asset.uploadedUrl && (
          <canvas
            ref={motionCanvasRef}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        )}

        {/* At-Rest Top-Left Subtle Category Indicator */}
        <div
          className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono tracking-tight backdrop-blur-md transition-opacity duration-200"
          style={{
            backgroundColor: 'rgba(14, 15, 18, 0.72)',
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
              : asset.aspectRatio}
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
            <Bookmark size={13} fill="#D4AF37" color="#D4AF37" strokeWidth={1.5} />
          </div>
        )}

        {/* Hover Scrim & Rich Editorial Controls */}
        <div
          className={`absolute inset-0 z-20 flex flex-col justify-between p-3 transition-opacity duration-300 editorial-transition ${
            isHovered || isInBatch ? 'opacity-100' : 'opacity-0 pointer-events-none'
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
                {asset.series}
              </p>
              <h3 className="font-serif text-base sm:text-lg font-semibold leading-tight text-[#F4F1EA] truncate">
                {asset.title}
              </h3>

              {/* Clickable 4-Dot Color Palette Swatches */}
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
                <span className="ml-1 text-[10px] font-mono text-[#F4F1EA]/70">
                  {asset.downloads.toLocaleString()} dl
                </span>
              </div>
            </div>

            {/* Glassmorphic Quick Download Pill */}
            <button
              type="button"
              onClick={handleDownloadClick}
              title={`Instant download (${asset.width}x${asset.height})`}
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
```

## File: src/components/AssetModal.jsx
```javascript
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ZoomIn,
  Grid,
  Maximize2,
  Minimize2,
  Download,
  ChevronDown,
  Bookmark,
  Check,
  Copy,
  Sparkles,
  Play,
  Pause,
} from 'lucide-react';
import {
  getAssetPreviewUrl,
  getPreviewDimensions,
  renderAssetToCanvas,
} from '../utils/artworkGenerator';
import { paletteSimilarityScore } from '../utils/colorMatcher';

const DOWNLOAD_VARIANTS = [
  { id: 'original', label: 'Original Master', sub: 'Full lossless resolution' },
  { id: 'webp', label: 'Compressed WebP', sub: 'Web-optimized ~86% quality' },
  { id: 'mobile', label: 'Mobile Crop 9:16', sub: '1440 × 2560 vertical crop' },
];

export default function AssetModal({
  asset,
  allAssets,
  boards,
  onClose,
  onDownload,
  onToggleAssetInBoard,
  onSelectAsset,
}) {
  const [zoomLevel, setZoomLevel] = useState(1); // 1, 1.5, 2
  const [panOrigin, setPanOrigin] = useState({ x: 50, y: 50 });
  const [showCheckerboard, setShowCheckerboard] = useState(
    asset?.category === 'PNG Renders'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState('original');
  const [showVariantMenu, setShowVariantMenu] = useState(false);
  const [showBoardPicker, setShowBoardPicker] = useState(false);
  const [copiedHex, setCopiedHex] = useState(null);
  const [isPlayingMotion, setIsPlayingMotion] = useState(true);

  const stageRef = useRef(null);
  const liveCanvasRef = useRef(null);

  const isMotion =
    asset?.category === 'Sakuga & Clips' || asset?.category === 'Live Loops';

  useEffect(() => {
    setShowCheckerboard(asset?.category === 'PNG Renders');
    setZoomLevel(1);
    setShowBoardPicker(false);
    setShowVariantMenu(false);
    setIsPlayingMotion(true);
  }, [asset?.id, asset?.category]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isFullscreen]);

  // Animate canvas smoothly when inspecting motion/loop assets
  useEffect(() => {
    if (!asset || !isMotion || !isPlayingMotion || asset.uploadedUrl) return;
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const { width, height } = getPreviewDimensions(asset, 960);
    let rafId;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = (now - start) / 1000;
      renderAssetToCanvas(asset, canvas, {
        width,
        height,
        time: 0.4 + elapsed * 0.65,
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [asset, isMotion, isPlayingMotion]);

  const previewUrl = useMemo(
    () => (asset ? getAssetPreviewUrl(asset, 1080) : ''),
    [asset]
  );

  // Compute 4 visually similar items (matching series or closest palette)
  const similarAssets = useMemo(() => {
    if (!asset || !allAssets) return [];
    return allAssets
      .filter((item) => item.id !== asset.id)
      .map((item) => {
        const sameSeriesBonus = item.series === asset.series ? -60 : 0;
        const dist = paletteSimilarityScore(asset.palette, item.palette);
        return { item, score: dist + sameSeriesBonus };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, 4)
      .map((entry) => entry.item);
  }, [asset, allAssets]);

  const savedBoardIds = useMemo(() => {
    if (!asset || !boards) return new Set();
    return new Set(
      boards.filter((b) => b.assetIds.includes(asset.id)).map((b) => b.id)
    );
  }, [asset, boards]);

  if (!asset) return null;

  const cycleZoom = () => {
    setZoomLevel((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  };

  const handleStageMouseMove = (e) => {
    if (zoomLevel === 1 || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setPanOrigin({ x, y });
  };

  const handleCopyHex = async (hex) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // Fallback for restricted clipboard environments
      const input = document.createElement('input');
      input.value = hex;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1600);
  };

  const activeVariantObj =
    DOWNLOAD_VARIANTS.find((v) => v.id === selectedVariant) || DOWNLOAD_VARIANTS[0];

  return (
    <AnimatePresence>
      <motion.div
        key="light-table-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md"
      >
        <motion.div
          key={`modal-${asset.id}`}
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full overflow-hidden rounded-2xl border shadow-glass flex flex-col lg:flex-row ${
            isFullscreen
              ? 'max-w-[98vw] h-[94vh]'
              : 'max-w-6xl max-h-[92vh]'
          }`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
          {/* Close Modal Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close light-table inspector"
            className="absolute top-3.5 right-3.5 z-30 w-9 h-9 rounded-full border flex items-center justify-center transition-colors hover:border-[#D4AF37]"
            style={{
              backgroundColor: 'var(--bg-glass)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <X size={17} strokeWidth={1.5} />
          </button>

          {/* LEFT STAGE: High-Res Interactive Light-Table Canvas */}
          <div
            className={`relative flex-1 flex flex-col justify-between min-h-[320px] sm:min-h-[420px] lg:min-h-[600px] overflow-hidden border-b lg:border-b-0 lg:border-r ${
              showCheckerboard ? 'alpha-checkerboard' : 'bg-[#090A0D]'
            }`}
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            {/* Stage Toolbar */}
            <div className="relative z-20 flex items-center justify-between px-4 py-3 pointer-events-none">
              <div className="flex items-center gap-2 pointer-events-auto">
                <button
                  type="button"
                  onClick={cycleZoom}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono border backdrop-blur-md transition-colors"
                  style={
                    zoomLevel > 1
                      ? {
                          backgroundColor: '#D4AF37',
                          borderColor: '#D4AF37',
                          color: '#0E0F12',
                        }
                      : {
                          backgroundColor: 'rgba(14, 15, 18, 0.78)',
                          borderColor: 'rgba(255, 255, 255, 0.16)',
                          color: '#F4F1EA',
                        }
                  }
                >
                  <ZoomIn size={13} strokeWidth={1.6} />
                  <span>{Math.round(zoomLevel * 100)}% Loupe</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCheckerboard((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono border backdrop-blur-md transition-colors"
                  style={
                    showCheckerboard
                      ? {
                          backgroundColor: 'rgba(212, 175, 55, 0.2)',
                          borderColor: '#D4AF37',
                          color: '#D4AF37',
                        }
                      : {
                          backgroundColor: 'rgba(14, 15, 18, 0.78)',
                          borderColor: 'rgba(255, 255, 255, 0.16)',
                          color: '#F4F1EA',
                        }
                  }
                >
                  <Grid size={13} strokeWidth={1.6} />
                  <span>Alpha Grid</span>
                </button>

                {isMotion && !asset.uploadedUrl && (
                  <button
                    type="button"
                    onClick={() => setIsPlayingMotion((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono border backdrop-blur-md"
                    style={{
                      backgroundColor: 'rgba(14, 15, 18, 0.78)',
                      borderColor: 'rgba(255, 255, 255, 0.16)',
                      color: '#F4F1EA',
                    }}
                  >
                    {isPlayingMotion ? (
                      <Pause size={12} strokeWidth={1.6} />
                    ) : (
                      <Play size={12} strokeWidth={1.6} />
                    )}
                    <span>{isPlayingMotion ? 'Live' : 'Paused'}</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsFullscreen((f) => !f)}
                title={isFullscreen ? 'Exit expanded stage' : 'Full-screen preview'}
                className="pointer-events-auto w-8 h-8 rounded-full border flex items-center justify-center backdrop-blur-md mr-10 lg:mr-0"
                style={{
                  backgroundColor: 'rgba(14, 15, 18, 0.78)',
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                  color: '#F4F1EA',
                }}
              >
                {isFullscreen ? (
                  <Minimize2 size={14} strokeWidth={1.5} />
                ) : (
                  <Maximize2 size={14} strokeWidth={1.5} />
                )}
              </button>
            </div>

            {/* Interactive Artwork Viewport */}
            <div
              ref={stageRef}
              onMouseMove={handleStageMouseMove}
              onClick={cycleZoom}
              className={`relative flex-1 flex items-center justify-center p-4 sm:p-6 overflow-hidden ${
                zoomLevel > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            >
              <div
                className="relative max-w-full max-h-full flex items-center justify-center transition-transform duration-300 editorial-transition"
                style={{
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                }}
              >
                {asset.isVideoUpload && asset.uploadedUrl ? (
                  <video
                    src={asset.uploadedUrl}
                    controls
                    autoPlay
                    loop
                    className="max-h-[62vh] max-w-full rounded-lg shadow-2xl object-contain"
                  />
                ) : isMotion && isPlayingMotion && !asset.uploadedUrl ? (
                  <canvas
                    ref={liveCanvasRef}
                    className="max-h-[62vh] max-w-full rounded-lg shadow-2xl object-contain"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt={asset.title}
                    className="max-h-[62vh] max-w-full rounded-lg shadow-2xl object-contain"
                  />
                )}
              </div>
            </div>

            {/* Stage Footer Hint */}
            <div className="px-4 py-2.5 flex items-center justify-between text-[11px] font-mono text-white/60 bg-black/35">
              <span>
                {zoomLevel > 1
                  ? 'Move cursor to pan loupe • Click to cycle zoom'
                  : 'Click canvas to inspect at 150%–200% zoom'}
              </span>
              <span>
                {asset.width} × {asset.height}px
              </span>
            </div>
          </div>

          {/* RIGHT DOSSIER PANEL */}
          <aside
            className={`w-full ${
              isFullscreen ? 'lg:w-[390px]' : 'lg:w-[430px]'
            } shrink-0 overflow-y-auto p-5 sm:p-7 flex flex-col gap-6`}
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            {/* Header Metadata */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5 pr-8">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-mono border"
                  style={{
                    backgroundColor: 'var(--accent-glow)',
                    borderColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  {asset.studio}
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-mono border"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {asset.timestamp}
                </span>
              </div>

              <p
                className="text-xs font-medium uppercase tracking-[0.16em]"
                style={{ color: 'var(--text-muted)' }}
              >
                {asset.series} {asset.character ? `• ${asset.character}` : ''}
              </p>

              <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight mt-1">
                {asset.title}
              </h2>
            </div>

            {/* Technical Spec Grid */}
            <div
              className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {[
                { label: 'Resolution', value: `${asset.width} × ${asset.height}` },
                { label: 'File Size', value: asset.fileSize },
                { label: 'Aspect Ratio', value: asset.aspectRatio },
                { label: 'Color Space', value: asset.colorSpace },
                { label: 'Format', value: asset.format },
                { label: 'Downloads', value: asset.downloads.toLocaleString() },
              ].map((spec) => (
                <div key={spec.label} className="flex flex-col">
                  <span
                    className="text-[10px] uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {spec.label}
                  </span>
                  <span className="font-mono text-xs font-medium mt-0.5">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Interactive Color Palette Bar */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Extracted Palette
                </span>
                {copiedHex ? (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono"
                    style={{
                      backgroundColor: 'var(--accent-glow)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <Check size={11} strokeWidth={2} />
                    Copied {copiedHex}
                  </span>
                ) : (
                  <span
                    className="text-[11px] font-mono"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Click hex to copy
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {(asset.palette || []).slice(0, 4).map((hex, i) => (
                  <button
                    key={`palette-${i}`}
                    type="button"
                    onClick={() => handleCopyHex(hex)}
                    className="group flex flex-col overflow-hidden rounded-lg border transition-transform hover:-translate-y-0.5"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div
                      className="h-9 w-full"
                      style={{ backgroundColor: hex }}
                    />
                    <div
                      className="w-full py-1.5 px-1 flex items-center justify-center gap-1 font-mono text-[10px]"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>{hex}</span>
                      <Copy
                        size={9}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-col gap-2.5">
              {/* Gold Primary CTA with Format/Resolution Dropdown */}
              <div className="relative flex">
                <button
                  type="button"
                  onClick={() => onDownload(asset, selectedVariant)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-l-xl font-semibold text-sm transition-all hover:brightness-110"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <Download size={16} strokeWidth={1.75} />
                  <span>Download {activeVariantObj.label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowVariantMenu((m) => !m)}
                  aria-label="Choose download format"
                  className="px-3 rounded-r-xl border-l border-black/20 flex items-center justify-center hover:brightness-110"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <ChevronDown size={16} strokeWidth={1.75} />
                </button>

                {showVariantMenu && (
                  <div
                    className="absolute left-0 right-0 top-full mt-2 z-30 rounded-xl border p-1.5 shadow-glass"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    {DOWNLOAD_VARIANTS.map((variant) => (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariant(variant.id);
                          setShowVariantMenu(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors hover:bg-white/5"
                      >
                        <div>
                          <div className="font-medium">{variant.label}</div>
                          <div
                            className="text-[11px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {variant.sub}
                          </div>
                        </div>
                        {selectedVariant === variant.id && (
                          <Check
                            size={14}
                            style={{ color: 'var(--accent-primary)' }}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Secondary CTA: Save to Vault Board */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowBoardPicker((p) => !p)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium border transition-colors hover:border-[#D4AF37]/60"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Bookmark
                    size={15}
                    strokeWidth={1.6}
                    fill={savedBoardIds.size > 0 ? 'currentColor' : 'none'}
                    style={{
                      color:
                        savedBoardIds.size > 0
                          ? 'var(--accent-primary)'
                          : 'currentColor',
                    }}
                  />
                  <span>
                    {savedBoardIds.size > 0
                      ? `Saved in ${savedBoardIds.size} Vault Board${
                          savedBoardIds.size > 1 ? 's' : ''
                        }`
                      : 'Save to Vault Board'}
                  </span>
                </button>

                {showBoardPicker && (
                  <div
                    className="mt-2 rounded-xl border p-2 flex flex-col gap-1"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    {boards.map((board) => {
                      const active = savedBoardIds.has(board.id);
                      return (
                        <button
                          key={board.id}
                          type="button"
                          onClick={() => onToggleAssetInBoard(board.id, asset.id)}
                          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors hover:bg-white/5"
                        >
                          <span className="font-medium">{board.name}</span>
                          <span
                            className="inline-flex items-center gap-1 font-mono text-[11px]"
                            style={{
                              color: active
                                ? 'var(--accent-primary)'
                                : 'var(--text-muted)',
                            }}
                          >
                            {active ? (
                              <>
                                <Check size={13} /> Saved
                              </>
                            ) : (
                              '+ Add'
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Visually Similar in Vault Strip */}
            <div className="pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center gap-1.5 mb-3">
                <Sparkles
                  size={13}
                  strokeWidth={1.6}
                  style={{ color: 'var(--accent-primary)' }}
                />
                <span
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Visually Similar in Vault
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {similarAssets.map((sim) => (
                  <button
                    key={sim.id}
                    type="button"
                    onClick={() => onSelectAsset(sim)}
                    title={`${sim.title} (${sim.series})`}
                    className="group relative aspect-square rounded-lg overflow-hidden border transition-all hover:border-[#D4AF37]"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <img
                      src={getAssetPreviewUrl(sim, 220)}
                      alt={sim.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
```

## File: src/components/FilterRibbon.jsx
```javascript
import React from 'react';
import { ArrowUpDown, SlidersHorizontal } from 'lucide-react';
import { CATEGORIES, ASPECT_RATIOS, SORT_OPTIONS } from '../data/vaultAssets';
import { COLOR_VIBE_SWATCHES } from '../utils/colorMatcher';

export default function FilterRibbon({
  activeCategory,
  onCategoryChange,
  categoryCounts,
  activeAspectRatio,
  onAspectRatioChange,
  sortBy,
  onSortChange,
  activeColorHex,
  onColorSelect,
  filteredCount,
}) {
  return (
    <section
      className="sticky top-[72px] z-30 border-b transition-colors duration-300"
      style={{
        backgroundColor: 'var(--bg-glass)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col gap-2.5">
        {/* Top Row: Category Pills + Sort Dropdown */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              const count = categoryCounts[cat.id] ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onCategoryChange(cat.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-200 border ${
                    isActive
                      ? 'shadow-sm'
                      : 'hover:border-[#D4AF37]/40'
                  }`}
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <span className="opacity-65 text-[10px]">{cat.jp}</span>
                  <span>{cat.label}</span>
                  <span
                    className="font-mono text-[10px] px-1.5 py-0.2 rounded-full"
                    style={{
                      backgroundColor: isActive
                        ? 'rgba(0,0,0,0.18)'
                        : 'var(--bg-elevated)',
                      color: isActive ? 'inherit' : 'var(--text-muted)',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-mono"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>{filteredCount}</span>
              <span>curated</span>
            </span>

            <div
              className="relative inline-flex items-center rounded-full border px-3 py-1.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <ArrowUpDown
                size={13}
                strokeWidth={1.5}
                className="mr-1.5 shrink-0"
                style={{ color: 'var(--accent-primary)' }}
              />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                aria-label="Sort vault assets"
                className="bg-transparent text-xs font-medium pr-2 focus:outline-none cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Bottom Row: Aspect Ratio Pills + Mobile Color-Vibe Swatches */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span
              className="inline-flex items-center gap-1 text-[11px] font-mono mr-1 shrink-0"
              style={{ color: 'var(--text-muted)' }}
            >
              <SlidersHorizontal size={12} strokeWidth={1.5} />
              <span>Ratio:</span>
            </span>
            {ASPECT_RATIOS.map((ratio) => {
              const isActive = activeAspectRatio === ratio.id;
              return (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => onAspectRatioChange(ratio.id)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-mono whitespace-nowrap transition-all duration-200 border"
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--accent-glow)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-primary)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  {ratio.label}
                </button>
              );
            })}
          </div>

          {/* Mobile / Tablet Color-Vibe strip (hidden on xl since Navbar displays it) */}
          <div className="flex xl:hidden items-center gap-1.5">
            {COLOR_VIBE_SWATCHES.map((swatch) => {
              const isActive =
                activeColorHex &&
                activeColorHex.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() =>
                    onColorSelect(isActive ? null : swatch.hex, swatch.name)
                  }
                  title={`${swatch.name} ${swatch.hex}`}
                  className={`w-4 h-4 rounded-full transition-transform ${
                    isActive
                      ? 'scale-125 ring-2 ring-[#D4AF37]'
                      : 'border border-white/25'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
```

## File: src/components/MasonryGrid.jsx
```javascript
import React, { useEffect, useMemo, useState } from 'react';
import AssetCard from './AssetCard';

function getColumnCount(width) {
  if (width >= 1536) return 5; // 5 col ultrawide
  if (width >= 1180) return 4; // 4 col desktop
  if (width >= 860) return 3;  // 3 col desktop/laptop
  if (width >= 560) return 2;  // 2 col tablet
  return 1;                    // 1 col mobile
}

function getAspectHeightRatio(aspectRatio = '16:9') {
  const [w, h] = aspectRatio.split(':').map(Number);
  if (!w || !h) return 9 / 16;
  return h / w;
}

export default function MasonryGrid({
  assets,
  savedAssetIds,
  batchQueueIds,
  onToggleSave,
  onToggleBatch,
  onQuickDownload,
  onSelectAsset,
  onColorSelect,
}) {
  const [columnCount, setColumnCount] = useState(() =>
    typeof window !== 'undefined' ? getColumnCount(window.innerWidth) : 4
  );

  useEffect(() => {
    const handleResize = () => {
      setColumnCount(getColumnCount(window.innerWidth));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Shortest-column-first distribution guarantees balanced masonry with zero vertical gaps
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
      heights[shortestIdx] += getAspectHeightRatio(asset.aspectRatio) + 0.08;
    });

    return cols;
  }, [assets, columnCount]);

  if (assets.length === 0) {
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
          No matching frames found
        </h3>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Try clearing your color-vibe swatch, switching aspect ratios, or
          broadening your search query.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 items-start" style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}>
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
            />
          ))}
        </div>
      ))}
    </div>
  );
}
```

## File: src/components/Navbar.jsx
```javascript
import React from 'react';
import {
  Search,
  X,
  Upload,
  Bookmark,
  Sun,
  Moon,
  PackageCheck,
} from 'lucide-react';
import { COLOR_VIBE_SWATCHES } from '../utils/colorMatcher';

export default function Navbar({
  searchQuery,
  onSearchChange,
  activeColorHex,
  onColorSelect,
  theme,
  onToggleTheme,
  onOpenUpload,
  onOpenVault,
  totalSavedCount,
  batchQueueCount,
  onExportBatchQueue,
  searchInputRef,
}) {
  return (
    <header
      className="sticky top-0 z-40 border-b transition-colors duration-300 editorial-transition"
      style={{
        backgroundColor: 'var(--bg-glass)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-3 sm:gap-5">
        {/* Brand Emblem + Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-3 shrink-0 group focus:outline-none"
        >
          {/* Minimal geometric Japanese Kura Vault Seal + Gold Dot */}
          <div className="relative w-10 h-10 flex items-center justify-center rounded-xl border transition-all duration-300 group-hover:border-[#D4AF37]/60"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Kura gable & vault frame */}
              <path
                d="M4 9.5L12 4L20 9.5V19.5C20 20.0523 19.5523 20.5 19 20.5H5C4.44772 20.5 4 20.0523 4 19.5V9.5Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M8.5 20.5V12.5H15.5V20.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Champagne Gold Seal Dot */}
              <circle cx="12" cy="8.5" r="1.8" fill="#D4AF37" />
            </svg>
          </div>

          <div className="flex flex-col leading-none">
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight">
                OtakuVault
              </span>
              <span
                className="hidden md:inline-block text-[11px] font-mono tracking-widest uppercase"
                style={{ color: 'var(--accent-primary)' }}
              >
                オタク蔵
              </span>
            </div>
            <span
              className="hidden sm:block text-[10px] tracking-[0.18em] uppercase mt-0.5"
              style={{ color: 'var(--text-muted)' }}
            >
              4K Anime &amp; Sakuga Archive
            </span>
          </div>
        </a>

        {/* Smart Search + Color-Vibe Swatch Strip */}
        <div className="flex-1 max-w-2xl flex items-center gap-2.5">
          <div
            className="relative flex-1 flex items-center rounded-full border transition-all duration-200 focus-within:border-[#D4AF37]/70"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <Search
              size={16}
              strokeWidth={1.5}
              className="ml-3.5 shrink-0"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search series, studio (Ufotable, KyoAni), character, 4K..."
              aria-label="Search OtakuVault assets"
              className="w-full bg-transparent px-3 py-2 text-sm focus:outline-none placeholder:text-[#8E939E]"
              style={{ color: 'var(--text-primary)' }}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="mr-2.5 p-1 rounded-full hover:bg-white/10 transition-colors"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            ) : (
              <kbd
                className="hidden lg:inline-flex items-center mr-3 px-1.5 py-0.5 text-[10px] font-mono rounded border"
                style={{
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-muted)',
                }}
              >
                /
              </kbd>
            )}
          </div>

          {/* Color-Vibe Filter Strip */}
          <div
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
            title="Filter by Color Vibe"
          >
            <span
              className="text-[10px] font-mono uppercase tracking-wider mr-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Tone
            </span>
            {COLOR_VIBE_SWATCHES.map((swatch) => {
              const isActive =
                activeColorHex &&
                activeColorHex.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() =>
                    onColorSelect(isActive ? null : swatch.hex, swatch.name)
                  }
                  title={`${swatch.name} (${swatch.jp}) ${swatch.hex}`}
                  aria-label={`Filter by ${swatch.name}`}
                  className={`w-5 h-5 rounded-full transition-transform duration-200 relative flex items-center justify-center ${
                    isActive
                      ? 'scale-110 ring-2 ring-[#D4AF37] ring-offset-2 ring-offset-[#16181D]'
                      : 'hover:scale-110 border border-white/20'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
            {activeColorHex && (
              <button
                type="button"
                onClick={() => onColorSelect(null)}
                title="Clear color filter"
                className="ml-1 text-[10px] font-mono px-1.5 py-0.5 rounded-full hover:bg-white/10"
                style={{ color: 'var(--accent-primary)' }}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Batch Queue Export Pill (appears when items queued) */}
          {batchQueueCount > 0 && (
            <button
              type="button"
              onClick={onExportBatchQueue}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium transition-all duration-200 border"
              style={{
                backgroundColor: 'var(--accent-glow)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--accent-primary)',
              }}
              title="Download queued assets as ZIP"
            >
              <PackageCheck size={15} strokeWidth={1.5} />
              <span>Export ({batchQueueCount})</span>
            </button>
          )}

          {/* Submit to Vault */}
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full text-xs font-medium border transition-all duration-200 hover:border-[#D4AF37]/60"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Upload size={14} strokeWidth={1.5} />
            <span className="hidden md:inline">Submit to Vault</span>
          </button>

          {/* My Vault Drawer Trigger */}
          <button
            type="button"
            onClick={onOpenVault}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-200 shadow-sm hover:brightness-110"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
            }}
          >
            <Bookmark size={14} strokeWidth={1.75} />
            <span className="hidden sm:inline">My Vault</span>
            <span className="font-mono text-[11px] px-1.5 py-0.2 rounded-full bg-black/20">
              {totalSavedCount}
            </span>
          </button>

          {/* Sumi-Ink / Washi Paper Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            title={
              theme === 'dark'
                ? 'Switch to Washi Paper Light Mode'
                : 'Switch to Sumi-Ink Dark Mode'
            }
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-full border flex items-center justify-center transition-colors duration-200 hover:border-[#D4AF37]/60"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {theme === 'dark' ? (
              <Sun size={16} strokeWidth={1.5} />
            ) : (
              <Moon size={16} strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
```

## File: src/components/UploadModal.jsx
```javascript
import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UploadCloud, Sparkles, Image as ImageIcon } from 'lucide-react';
import { CATEGORIES, ASPECT_RATIOS } from '../data/vaultAssets';
import { extractDominantColors } from '../utils/colorMatcher';

const UPLOAD_CATEGORIES = CATEGORIES.filter((c) => c.id !== 'All Vault');
const UPLOAD_RATIOS = ASPECT_RATIOS.filter((r) => r.id !== 'All Ratios');

function inferAspectRatio(w, h) {
  if (!w || !h) return '16:9';
  const r = w / h;
  if (r > 2.0) return '21:9';
  if (r >= 1.45) return '16:9';
  if (r >= 0.92 && r <= 1.12) return '1:1';
  if (r <= 0.72) return '9:16';
  return '4:5';
}

export default function UploadModal({ isOpen, onClose, onAddAsset }) {
  const [title, setTitle] = useState('');
  const [series, setSeries] = useState('');
  const [character, setCharacter] = useState('');
  const [studio, setStudio] = useState('CoMix Wave');
  const [category, setCategory] = useState('4K Wallpapers');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [palette, setPalette] = useState([
    '#1E3A5F',
    '#D4AF37',
    '#E899A8',
    '#16181D',
  ]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadedBlob, setUploadedBlob] = useState(null);
  const [isVideo, setIsVideo] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 3840, height: 2160 });
  const [fileSizeLabel, setFileSizeLabel] = useState('4.2 MB');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

  const processFile = (file) => {
    if (!file) return;
    const isVid = file.type.startsWith('video/');
    const isImg = file.type.startsWith('image/');
    if (!isVid && !isImg) return;

    setIsVideo(isVid);
    setUploadedBlob(file);
    setFileSizeLabel(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);

    if (!title) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      setTitle(cleanName);
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setPreviewUrl(dataUrl);

      if (isImg) {
        const img = new Image();
        img.onload = () => {
          setDimensions({ width: img.width, height: img.height });
          setAspectRatio(inferAspectRatio(img.width, img.height));
          const extracted = extractDominantColors(img);
          setPalette(extracted);
        };
        img.src = dataUrl;
      } else {
        setCategory('Sakuga & Clips');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newAsset = {
      id: `ov-user-${Date.now()}`,
      title: title.trim() || 'Untitled Vault Submission',
      series: series.trim() || 'Original Archive',
      character: character.trim() || 'Curator Drop',
      studio: studio.trim() || 'Independent',
      category,
      aspectRatio,
      width: dimensions.width,
      height: dimensions.height,
      fileSize: fileSizeLabel,
      colorSpace: 'sRGB',
      format: isVideo ? '1080p MP4' : '4K PNG',
      duration: isVideo ? '0:08 • Loop' : undefined,
      downloads: 1,
      createdAt: new Date().toISOString().slice(0, 10),
      timestamp: 'Community Vault • New',
      palette,
      tags: [
        series.toLowerCase(),
        studio.toLowerCase(),
        category.toLowerCase(),
        'upload',
      ],
      artStyle: 'skyscape',
      uploadedUrl: previewUrl || undefined,
      uploadedBlob: uploadedBlob || undefined,
      isVideoUpload: isVideo,
      featuredRank: 0,
    };

    onAddAsset(newAsset);
    // Reset form
    setTitle('');
    setSeries('');
    setCharacter('');
    setPreviewUrl('');
    setUploadedBlob(null);
    setIsVideo(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="upload-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="upload-modal"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border shadow-glass overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {/* Header */}
            <div
              className="px-6 py-4 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div>
                <p
                  className="font-mono text-[10px] uppercase tracking-[0.22em]"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  投稿 • Contribute Asset
                </p>
                <h2 className="font-serif text-2xl font-semibold">
                  Submit to OtakuVault
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full border flex items-center justify-center hover:border-[#D4AF37]"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5 max-h-[82vh] overflow-y-auto">
              {/* Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="relative rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-all"
                style={{
                  borderColor: isDragging
                    ? 'var(--accent-primary)'
                    : 'var(--border-strong)',
                  backgroundColor: isDragging
                    ? 'var(--accent-glow)'
                    : 'var(--bg-elevated)',
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => processFile(e.target.files?.[0])}
                />

                {previewUrl ? (
                  <div className="flex flex-col sm:flex-row items-center gap-4 text-left">
                    {isVideo ? (
                      <video
                        src={previewUrl}
                        muted
                        loop
                        autoPlay
                        className="w-36 h-24 rounded-lg object-cover border border-white/10"
                      />
                    ) : (
                      <img
                        src={previewUrl}
                        alt="Upload preview"
                        className="w-36 h-24 rounded-lg object-cover border border-white/10"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-mono text-[#D4AF37]">
                        {dimensions.width} × {dimensions.height} • {fileSizeLabel}
                      </p>
                      <p className="text-sm font-medium mt-0.5 truncate">
                        Ready to archive into gallery
                      </p>
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                        Click or drop another file to replace
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-4 flex flex-col items-center">
                    <UploadCloud
                      size={28}
                      strokeWidth={1.4}
                      className="mb-2"
                      style={{ color: 'var(--accent-primary)' }}
                    />
                    <p className="text-sm font-medium">
                      Drop a 4K image, transparent PNG, or MP4 sakuga clip
                    </p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      Dominant hex colors &amp; aspect ratio are extracted automatically
                    </p>
                  </div>
                )}
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    Asset Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Dusk Over Kamakura Station"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent focus:outline-none focus:border-[#D4AF37]"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    Anime Series *
                  </label>
                  <input
                    type="text"
                    required
                    value={series}
                    onChange={(e) => setSeries(e.target.value)}
                    placeholder="e.g. Frieren, Jujutsu Kaisen"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent focus:outline-none focus:border-[#D4AF37]"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    Animation Studio
                  </label>
                  <input
                    type="text"
                    value={studio}
                    onChange={(e) => setStudio(e.target.value)}
                    placeholder="e.g. Kyoto Animation, Ufotable"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent focus:outline-none focus:border-[#D4AF37]"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    Character / Subject
                  </label>
                  <input
                    type="text"
                    value={character}
                    onChange={(e) => setCharacter(e.target.value)}
                    placeholder="Optional character name"
                    className="w-full px-3 py-2 rounded-lg border text-sm bg-transparent focus:outline-none focus:border-[#D4AF37]"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:border-[#D4AF37]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    {UPLOAD_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    Aspect Ratio
                  </label>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:border-[#D4AF37]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    {UPLOAD_RATIOS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Auto-Extracted Dominant Hex Palette */}
              <div
                className="p-3.5 rounded-xl border flex items-center justify-between gap-4"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Sparkles
                    size={15}
                    style={{ color: 'var(--accent-primary)' }}
                  />
                  <span className="text-xs font-medium">
                    Auto-Extracted Color Tone
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {palette.map((hex, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <span
                        className="w-5 h-5 rounded-full border border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="hidden sm:inline font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {hex}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium border"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold hover:brightness-110 transition-all"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <ImageIcon size={15} strokeWidth={1.75} />
                  <span>Publish to Vault</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

## File: src/components/VaultDrawer.jsx
```javascript
import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Plus,
  FolderArchive,
  Trash2,
  ArrowRightLeft,
  PackageCheck,
  Bookmark,
  Loader2,
} from 'lucide-react';
import { getAssetPreviewUrl } from '../utils/artworkGenerator';

export default function VaultDrawer({
  isOpen,
  onClose,
  boards,
  allAssets,
  batchQueueIds,
  onCreateBoard,
  onDeleteBoard,
  onRemoveFromBoard,
  onMoveAssetToBoard,
  onExportBoardZip,
  onExportBatchZip,
  onClearBatchQueue,
  onSelectAsset,
}) {
  const [activeBoardId, setActiveBoardId] = useState(boards[0]?.id || 'batch');
  const [newBoardName, setNewBoardName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [exportProgress, setExportProgress] = useState(null);
  const [movingAssetId, setMovingAssetId] = useState(null);

  const assetMap = useMemo(() => {
    const map = new Map();
    allAssets.forEach((a) => map.set(a.id, a));
    return map;
  }, [allAssets]);

  const activeBoard =
    boards.find((b) => b.id === activeBoardId) || boards[0] || null;

  const isBatchTab = activeBoardId === 'batch-queue';

  const displayedAssets = useMemo(() => {
    if (isBatchTab) {
      return Array.from(batchQueueIds)
        .map((id) => assetMap.get(id))
        .filter(Boolean);
    }
    if (!activeBoard) return [];
    return activeBoard.assetIds
      .map((id) => assetMap.get(id))
      .filter(Boolean);
  }, [isBatchTab, batchQueueIds, activeBoard, assetMap]);

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    const trimmed = newBoardName.trim();
    if (!trimmed) return;
    const createdId = onCreateBoard(trimmed);
    setNewBoardName('');
    setIsCreating(false);
    if (createdId) setActiveBoardId(createdId);
  };

  const handleZipExport = async () => {
    if (displayedAssets.length === 0 || exportProgress !== null) return;
    setExportProgress(5);
    try {
      if (isBatchTab) {
        await onExportBatchZip(setExportProgress);
      } else if (activeBoard) {
        await onExportBoardZip(activeBoard, setExportProgress);
      }
    } finally {
      setTimeout(() => setExportProgress(null), 600);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="vault-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            key="vault-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-lg border-l shadow-glass flex flex-col"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {/* Header */}
            <div
              className="px-6 py-5 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div>
                <p
                  className="font-mono text-[10px] uppercase tracking-[0.24em]"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  蔵書庫 • Personal Collections
                </p>
                <h2 className="font-serif text-2xl font-semibold mt-0.5">
                  My Vault Boards
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close My Vault drawer"
                className="w-9 h-9 rounded-full border flex items-center justify-center hover:border-[#D4AF37]"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <X size={17} strokeWidth={1.5} />
              </button>
            </div>

            {/* Board Tabs + New Board */}
            <div
              className="px-6 py-3.5 border-b flex flex-col gap-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {boards.map((board) => {
                  const isActive = !isBatchTab && activeBoard?.id === board.id;
                  return (
                    <button
                      key={board.id}
                      type="button"
                      onClick={() => setActiveBoardId(board.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all"
                      style={
                        isActive
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              borderColor: 'var(--accent-primary)',
                              color: 'var(--accent-contrast)',
                            }
                          : {
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-hairline)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      <Bookmark size={12} strokeWidth={1.6} />
                      <span>{board.name}</span>
                      <span className="font-mono text-[10px] opacity-75">
                        ({board.assetIds.length})
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setActiveBoardId('batch-queue')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all"
                  style={
                    isBatchTab
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : {
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <PackageCheck size={12} strokeWidth={1.6} />
                  <span>Batch Queue ({batchQueueIds.size})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCreating((c) => !c)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-mono border border-dashed transition-colors hover:border-[#D4AF37]"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Plus size={13} />
                  <span>New Board</span>
                </button>
              </div>

              {isCreating && (
                <form onSubmit={handleCreateSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                    placeholder="Board title (e.g., Evangelion Frames)..."
                    autoFocus
                    className="flex-1 px-3 py-1.5 rounded-lg border text-xs bg-transparent focus:outline-none focus:border-[#D4AF37]"
                    style={{ borderColor: 'var(--border-strong)' }}
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    Create
                  </button>
                </form>
              )}
            </div>

            {/* Active Board Info Bar */}
            <div
              className="px-6 py-3 flex items-center justify-between gap-3 border-b"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-semibold truncate">
                  {isBatchTab ? 'Batch Download Queue' : activeBoard?.name}
                </h3>
                <p
                  className="text-xs truncate"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {isBatchTab
                    ? `${displayedAssets.length} queued assets ready for ZIP archive`
                    : activeBoard?.description ||
                      `${displayedAssets.length} curated assets`}
                </p>
              </div>

              {isBatchTab && displayedAssets.length > 0 && (
                <button
                  type="button"
                  onClick={onClearBatchQueue}
                  className="text-xs font-mono hover:underline shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Clear Queue
                </button>
              )}

              {!isBatchTab && boards.length > 1 && activeBoard && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteBoard(activeBoard.id);
                    const next = boards.find((b) => b.id !== activeBoard.id);
                    if (next) setActiveBoardId(next.id);
                  }}
                  title="Delete board"
                  className="p-1.5 rounded-lg hover:bg-red-500/15 text-red-400 transition-colors"
                >
                  <Trash2 size={14} strokeWidth={1.5} />
                </button>
              )}
            </div>

            {/* Board Assets List */}
            <div className="flex-1 overflow-y-auto p-6">
              {displayedAssets.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <Bookmark
                    size={28}
                    strokeWidth={1.25}
                    className="mb-3 opacity-40"
                  />
                  <p className="font-serif text-xl font-medium mb-1">
                    {isBatchTab ? 'Batch queue is empty' : 'This board has no pins yet'}
                  </p>
                  <p
                    className="text-xs max-w-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Hover any card in the gallery and click the bookmark or queue
                    icon to curate assets here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {displayedAssets.map((asset) => (
                    <div
                      key={`${activeBoardId}-${asset.id}`}
                      className="group relative rounded-xl border overflow-hidden flex flex-col"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAsset(asset);
                          onClose();
                        }}
                        className="relative aspect-video w-full overflow-hidden text-left"
                      >
                        <img
                          src={getAssetPreviewUrl(asset, 360)}
                          alt={asset.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono text-[#F4F1EA]">
                          {asset.format}
                        </span>
                      </button>

                      <div className="p-2.5 flex flex-col gap-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-medium text-[#D4AF37] truncate">
                              {asset.series}
                            </p>
                            <h4 className="font-serif text-sm font-semibold truncate">
                              {asset.title}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {!isBatchTab && boards.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setMovingAssetId((prev) =>
                                    prev === asset.id ? null : asset.id
                                  )
                                }
                                title="Move to another board"
                                className="p-1 rounded hover:bg-white/10"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                <ArrowRightLeft size={13} strokeWidth={1.5} />
                              </button>
                            )}
                            {!isBatchTab && activeBoard && (
                              <button
                                type="button"
                                onClick={() =>
                                  onRemoveFromBoard(activeBoard.id, asset.id)
                                }
                                title="Remove from board"
                                className="p-1 rounded hover:bg-red-500/15 text-red-400"
                              >
                                <Trash2 size={13} strokeWidth={1.5} />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Quick Move Picker */}
                        {movingAssetId === asset.id && !isBatchTab && activeBoard && (
                          <div className="pt-1.5 border-t flex flex-wrap gap-1" style={{ borderColor: 'var(--border-hairline)' }}>
                            {boards
                              .filter((b) => b.id !== activeBoard.id)
                              .map((target) => (
                                <button
                                  key={target.id}
                                  type="button"
                                  onClick={() => {
                                    onMoveAssetToBoard(
                                      activeBoard.id,
                                      target.id,
                                      asset.id
                                    );
                                    setMovingAssetId(null);
                                  }}
                                  className="px-2 py-0.5 rounded text-[10px] font-mono border hover:border-[#D4AF37]"
                                  style={{ borderColor: 'var(--border-strong)' }}
                                >
                                  → {target.name}
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Batch ZIP Exporter */}
            <div
              className="p-5 border-t"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <button
                type="button"
                disabled={displayedAssets.length === 0 || exportProgress !== null}
                onClick={handleZipExport}
                className="w-full py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-45 disabled:cursor-not-allowed hover:brightness-110"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast)',
                }}
              >
                {exportProgress !== null ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Bundling Archive + credits.txt ({exportProgress}%)</span>
                  </>
                ) : (
                  <>
                    <FolderArchive size={16} strokeWidth={1.75} />
                    <span>
                      Export {isBatchTab ? 'Queue' : 'Board'} as .ZIP (
                      {displayedAssets.length})
                    </span>
                  </>
                )}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
```

## File: src/data/vaultAssets.js
```javascript
/**
 * Curated Seed Dataset: 26 diverse anime stills, sakuga cuts,
 * transparent PNG renders, manga ink panels, and live motion loops.
 */

export const CATEGORIES = [
  { id: 'All Vault', label: 'All Vault', jp: '全蔵' },
  { id: '4K Wallpapers', label: '4K Wallpapers', jp: '壁紙' },
  { id: 'Sakuga & Clips', label: 'Sakuga & Clips', jp: '原画' },
  { id: 'PNG Renders', label: 'PNG Renders', jp: '素材' },
  { id: 'Manga Panels', label: 'Manga Panels', jp: '漫画' },
  { id: 'Live Loops', label: 'Live Loops', jp: '動画' },
];

export const ASPECT_RATIOS = [
  { id: 'All Ratios', label: 'All Ratios' },
  { id: '16:9', label: '16:9 Desktop' },
  { id: '9:16', label: '9:16 Mobile' },
  { id: '1:1', label: '1:1 Avatar' },
  { id: '21:9', label: '21:9 Ultrawide' },
];

export const SORT_OPTIONS = [
  { id: 'featured', label: 'Curated Featured' },
  { id: 'downloads', label: 'Most Downloaded' },
  { id: 'resolution', label: 'Highest Resolution' },
  { id: 'newest', label: 'Newest Drops' },
];

export const INITIAL_VAULT_ASSETS = [
  {
    id: 'ov-001',
    title: 'Twilight Comet Over Itomori',
    series: 'Kimi no Na wa',
    character: 'Mitsuha Miyamizu',
    studio: 'CoMix Wave',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
    width: 3840,
    height: 2160,
    fileSize: '14.8 MB',
    colorSpace: 'sRGB',
    format: '4K PNG',
    downloads: 4820,
    createdAt: '2026-12-12',
    timestamp: 'Film • 01:14:22',
    palette: ['#1E3A5F', '#4A6FA5', '#E899A8', '#F4D1AE'],
    tags: ['shinkai', 'comet', 'twilight', 'skyscape', '4k', 'stars'],
    artStyle: 'comet',
    featuredRank: 1,
  },
  {
    id: 'ov-002',
    title: 'Hinokami Kagura Crimson Arc',
    series: 'Demon Slayer',
    character: 'Tanjiro Kamado',
    studio: 'Ufotable',
    category: 'Sakuga & Clips',
    aspectRatio: '16:9',
    width: 3840,
    height: 2160,
    fileSize: '28.4 MB',
    colorSpace: 'Rec.709',
    format: '4K MP4',
    duration: '0:08 • 60fps',
    downloads: 6140,
    createdAt: '2026-12-13',
    timestamp: 'Ep. 19 • 18:42',
    palette: ['#1C1417', '#6E1E22', '#C83E3B', '#F4A261'],
    tags: ['sakuga', 'fire', 'katana', 'impact', 'ufotable', 'crimson'],
    artStyle: 'sakuga',
    featuredRank: 2,
  },
  {
    id: 'ov-003',
    title: 'Shinjuku Rain & Torii Reflection',
    series: 'Weathering With You',
    character: 'Hodaka Morishima',
    studio: 'CoMix Wave',
    category: '4K Wallpapers',
    aspectRatio: '9:16',
    width: 2160,
    height: 3840,
    fileSize: '11.2 MB',
    colorSpace: 'Display P3',
    format: '4K PNG',
    downloads: 3490,
    createdAt: '2026-12-11',
    timestamp: 'Film • 00:52:09',
    palette: ['#14213D', '#2D4A78', '#8EB8E5', '#E2E8F0'],
    tags: ['rain', 'shrine', 'torii', 'tokyo', 'mobile', 'indigo'],
    artStyle: 'torii',
    featuredRank: 3,
  },
  {
    id: 'ov-004',
    title: 'Cyberpunk Sandevistan Sprint',
    series: 'Cyberpunk Edgerunners',
    character: 'David Martinez',
    studio: 'Studio Trigger',
    category: 'Sakuga & Clips',
    aspectRatio: '21:9',
    width: 5120,
    height: 2160,
    fileSize: '42.0 MB',
    colorSpace: 'Rec.709',
    format: '5K MP4',
    duration: '0:06 • 60fps',
    downloads: 5210,
    createdAt: '2026-12-14',
    timestamp: 'Ep. 06 • 14:15',
    palette: ['#0F172A', '#1E3A5F', '#D98A3C', '#2CEAA3'],
    tags: ['cyberpunk', 'neon', 'ultrawide', 'trigger', 'rain', 'sprint'],
    artStyle: 'cyber',
    featuredRank: 4,
  },
  {
    id: 'ov-005',
    title: 'Scarlet Kitsune Mask Crest',
    series: 'Natsume Yuujinchou',
    character: 'Kitsune Spirit',
    studio: 'Brains Base',
    category: 'PNG Renders',
    aspectRatio: '1:1',
    width: 2400,
    height: 2400,
    fileSize: '6.4 MB',
    colorSpace: 'sRGB Alpha',
    format: 'PNG Alpha',
    downloads: 2890,
    createdAt: '2026-12-10',
    timestamp: 'Key Art • Render',
    palette: ['#1C1C1E', '#3D2B2F', '#C83E3B', '#F4F1EA'],
    tags: ['transparent', 'render', 'mask', 'kitsune', 'avatar', 'alpha'],
    artStyle: 'mask',
    featuredRank: 5,
  },
  {
    id: 'ov-006',
    title: 'Golden Hour Railroad Crossing',
    series: 'Violet Evergarden',
    character: 'Violet Evergarden',
    studio: 'Kyoto Animation',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
    width: 3840,
    height: 2160,
    fileSize: '15.6 MB',
    colorSpace: 'sRGB',
    format: '4K PNG',
    downloads: 4390,
    createdAt: '2026-12-09',
    timestamp: 'Ep. 07 • 11:04',
    palette: ['#5C3D2E', '#B86B35', '#D98A3C', '#F7D08A'],
    tags: ['kyoani', 'golden hour', 'sunset', 'bokeh', 'train', 'amber'],
    artStyle: 'pastoral',
    featuredRank: 6,
  },
  {
    id: 'ov-007',
    title: 'Void Slash — Shibuya Silence',
    series: 'Jujutsu Kaisen',
    character: 'Satoru Gojo',
    studio: 'MAPPA',
    category: 'Manga Panels',
    aspectRatio: '4:5',
    width: 2400,
    height: 3000,
    fileSize: '8.9 MB',
    colorSpace: 'Grayscale 16-bit',
    format: 'RAW PNG',
    downloads: 5720,
    createdAt: '2026-12-13',
    timestamp: 'Ch. 221 • Page 14',
    palette: ['#1C1C1E', '#48484D', '#B6B4AE', '#F3EFE6'],
    tags: ['manga', 'ink', 'monochrome', 'screentone', 'mappa', 'shibuya'],
    artStyle: 'manga',
    jpSfx: '領域',
    featuredRank: 7,
  },
  {
    id: 'ov-008',
    title: 'Neon Ramen Alley Midnight Loop',
    series: 'Akira Neo-Tokyo',
    character: 'Kaneda Shotaro',
    studio: 'TMS Entertainment',
    category: 'Live Loops',
    aspectRatio: '9:16',
    width: 1440,
    height: 2560,
    fileSize: '18.2 MB',
    colorSpace: 'sRGB',
    format: '1440p MP4',
    duration: '0:12 • Loop',
    downloads: 3910,
    createdAt: '2026-12-08',
    timestamp: 'Film • 00:24:11',
    palette: ['#111524', '#1E3A5F', '#C83E3B', '#E899A8'],
    tags: ['loop', 'cyberpunk', 'rain', 'neon', 'vending', 'mobile'],
    artStyle: 'nocturne',
    featuredRank: 8,
  },
  {
    id: 'ov-009',
    title: 'Emerald Bamboo Courtyard Rays',
    series: 'Mushishi',
    character: 'Ginko',
    studio: 'Artland',
    category: '4K Wallpapers',
    aspectRatio: '21:9',
    width: 5120,
    height: 2160,
    fileSize: '19.4 MB',
    colorSpace: 'sRGB',
    format: '5K PNG',
    downloads: 2450,
    createdAt: '2026-12-07',
    timestamp: 'Ep. 03 • 09:38',
    palette: ['#162C25', '#2D5A4C', '#6BA38D', '#DCE8D5'],
    tags: ['emerald', 'forest', 'bamboo', 'ultrawide', 'serene', 'green'],
    artStyle: 'pastoral',
    featuredRank: 9,
  },
  {
    id: 'ov-010',
    title: 'Sakura Petals Over Kamakura Rail',
    series: '5 Centimeters per Second',
    character: 'Takaki Tono',
    studio: 'CoMix Wave',
    category: 'Live Loops',
    aspectRatio: '16:9',
    width: 3840,
    height: 2160,
    fileSize: '22.1 MB',
    colorSpace: 'sRGB',
    format: '4K MP4',
    duration: '0:10 • 60fps',
    downloads: 4610,
    createdAt: '2026-12-12',
    timestamp: 'Act I • 00:08:50',
    palette: ['#4D384B', '#9D627E', '#E899A8', '#F9DCE2'],
    tags: ['sakura', 'cherry blossom', 'dusk', 'pink', 'loop', 'shinkai'],
    artStyle: 'sakura',
    featuredRank: 10,
  },
  {
    id: 'ov-011',
    title: 'Aegis Seraphim Wing Unit',
    series: 'Neon Genesis Evangelion',
    character: 'Unit-01 Halo',
    studio: 'Studio Khara',
    category: 'PNG Renders',
    aspectRatio: '1:1',
    width: 3000,
    height: 3000,
    fileSize: '9.8 MB',
    colorSpace: 'sRGB Alpha',
    format: 'PNG Alpha',
    downloads: 3320,
    createdAt: '2026-12-11',
    timestamp: 'Rebuild 3.0 • Asset',
    palette: ['#1B172B', '#3E5673', '#D4AF37', '#F4F1EA'],
    tags: ['mecha', 'wings', 'transparent', 'render', 'eva', 'gold'],
    artStyle: 'wings',
    featuredRank: 11,
  },
  {
    id: 'ov-012',
    title: 'Thunderclap & Flash Sixfold',
    series: 'Attack on Titan',
    character: 'Levi Ackerman',
    studio: 'Wit Studio',
    category: 'Sakuga & Clips',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    fileSize: '16.5 MB',
    colorSpace: 'Rec.709',
    format: '1080p MP4',
    duration: '0:05 • 60fps',
    downloads: 5890,
    createdAt: '2026-12-14',
    timestamp: 'S3 Ep. 02 • 15:20',
    palette: ['#181B24', '#2D5A4C', '#D98A3C', '#FFF4D2'],
    tags: ['wit studio', 'sakuga', 'odm', 'action', 'levi', 'amber'],
    artStyle: 'action',
    featuredRank: 12,
  },
  {
    id: 'ov-013',
    title: 'Eclipse Katana Brushstroke',
    series: 'Vagabond',
    character: 'Miyamoto Musashi',
    studio: 'Sumi Archive',
    category: 'Manga Panels',
    aspectRatio: '9:16',
    width: 1800,
    height: 3200,
    fileSize: '7.4 MB',
    colorSpace: 'Grayscale',
    format: 'RAW PNG',
    downloads: 4120,
    createdAt: '2026-12-06',
    timestamp: 'Vol. 28 • Ch. 247',
    palette: ['#1C1C1E', '#3A3A3E', '#9E9C96', '#F3EFE6'],
    tags: ['vagabond', 'samurai', 'ink', 'manga', 'monochrome', 'mobile'],
    artStyle: 'manga',
    jpSfx: '斬',
    featuredRank: 13,
  },
  {
    id: 'ov-014',
    title: 'Astral Sea Above Tokyo Tower',
    series: 'Suzume',
    character: 'Suzume Iwato',
    studio: 'CoMix Wave',
    category: '4K Wallpapers',
    aspectRatio: '9:16',
    width: 2160,
    height: 3840,
    fileSize: '12.9 MB',
    colorSpace: 'Display P3',
    format: '4K PNG',
    downloads: 3740,
    createdAt: '2026-12-10',
    timestamp: 'Film • 01:41:08',
    palette: ['#101C36', '#1E3A5F', '#D98A3C', '#E899A8'],
    tags: ['suzume', 'sky', 'clouds', 'shinkai', 'mobile', 'indigo'],
    artStyle: 'skyscape',
    featuredRank: 14,
  },
  {
    id: 'ov-015',
    title: 'Crimson Domain Moonrise',
    series: 'Chainsaw Man',
    character: 'Makima',
    studio: 'MAPPA',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
    width: 3840,
    height: 2160,
    fileSize: '13.7 MB',
    colorSpace: 'sRGB',
    format: '4K PNG',
    downloads: 4950,
    createdAt: '2026-12-13',
    timestamp: 'Ep. 08 • 20:11',
    palette: ['#1A0E12', '#5E1B24', '#C83E3B', '#E5B299'],
    tags: ['mappa', 'crimson', 'blood moon', 'cinematic', '4k'],
    artStyle: 'action',
    featuredRank: 15,
  },
  {
    id: 'ov-016',
    title: 'Oni Cyber Visor Emblem',
    series: 'Ghost in the Shell',
    character: 'Section 9 Seal',
    studio: 'Production I.G',
    category: 'PNG Renders',
    aspectRatio: '1:1',
    width: 2048,
    height: 2048,
    fileSize: '5.1 MB',
    colorSpace: 'sRGB Alpha',
    format: 'PNG Alpha',
    downloads: 2180,
    createdAt: '2026-12-05',
    timestamp: '1995 • Key Crest',
    palette: ['#13232C', '#2D5A4C', '#D4AF37', '#E6F4F1'],
    tags: ['cyber', 'mask', 'transparent', 'render', 'avatar', 'emerald'],
    artStyle: 'mask',
    featuredRank: 16,
  },
  {
    id: 'ov-017',
    title: 'Firefly Shrine Path at Dusk',
    series: 'Spirited Away',
    character: 'Chihiro Ogino',
    studio: 'Studio Ghibli',
    category: 'Live Loops',
    aspectRatio: '4:5',
    width: 2400,
    height: 3000,
    fileSize: '19.8 MB',
    colorSpace: 'sRGB',
    format: '3K MP4',
    duration: '0:14 • Loop',
    downloads: 4410,
    createdAt: '2026-12-11',
    timestamp: 'Film • 00:18:35',
    palette: ['#172E28', '#2D5A4C', '#D98A3C', '#F2E8CF'],
    tags: ['ghibli', 'torii', 'fireflies', 'emerald', 'loop', 'shrine'],
    artStyle: 'shrine',
    featuredRank: 17,
  },
  {
    id: 'ov-018',
    title: 'Orbital Mecha Re-Entry Beam',
    series: 'Gundam Hathaway',
    character: 'Xi Gundam',
    studio: 'Sunrise',
    category: 'Sakuga & Clips',
    aspectRatio: '21:9',
    width: 5120,
    height: 2160,
    fileSize: '36.2 MB',
    colorSpace: 'Rec.709',
    format: '5K MP4',
    duration: '0:07 • 60fps',
    downloads: 3090,
    createdAt: '2026-12-09',
    timestamp: 'Film • 01:05:44',
    palette: ['#101828', '#1E3A5F', '#D98A3C', '#F8FAFC'],
    tags: ['mecha', 'gundam', 'sakuga', 'ultrawide', 'beam', 'sunrise'],
    artStyle: 'sakuga',
    featuredRank: 18,
  },
  {
    id: 'ov-019',
    title: 'Rain-Slicked Kabukicho Alley',
    series: 'Psycho-Pass',
    character: 'Shinya Kogami',
    studio: 'Production I.G',
    category: 'Manga Panels',
    aspectRatio: '16:9',
    width: 3200,
    height: 1800,
    fileSize: '9.2 MB',
    colorSpace: 'Grayscale',
    format: 'RAW PNG',
    downloads: 1980,
    createdAt: '2026-12-04',
    timestamp: 'Inspect • Ink Cut',
    palette: ['#1C1C1E', '#36383E', '#8E939E', '#F3EFE6'],
    tags: ['manga', 'noir', 'rain', 'ink', 'monochrome', 'alley'],
    artStyle: 'manga',
    jpSfx: 'ザザァ',
    featuredRank: 19,
  },
  {
    id: 'ov-020',
    title: 'Sakura Dusk Over Kyoto Canal',
    series: 'Hyouka',
    character: 'Eru Chitanda',
    studio: 'Kyoto Animation',
    category: '4K Wallpapers',
    aspectRatio: '16:9',
    width: 3840,
    height: 2160,
    fileSize: '14.1 MB',
    colorSpace: 'sRGB',
    format: '4K PNG',
    downloads: 3650,
    createdAt: '2026-12-10',
    timestamp: 'Ep. 22 • 21:05',
    palette: ['#3A2838', '#8F5871', '#E899A8', '#FCE7EC'],
    tags: ['kyoani', 'sakura', 'pink', 'kyoto', '4k', 'dusk'],
    artStyle: 'sakura',
    featuredRank: 20,
  },
  {
    id: 'ov-021',
    title: 'Celestial Astrolabe Sigil',
    series: 'Frieren: Beyond Journey’s End',
    character: 'Frieren',
    studio: 'Madhouse',
    category: 'PNG Renders',
    aspectRatio: '1:1',
    width: 2400,
    height: 2400,
    fileSize: '7.1 MB',
    colorSpace: 'sRGB Alpha',
    format: 'PNG Alpha',
    downloads: 4230,
    createdAt: '2026-12-13',
    timestamp: 'Ep. 09 • Magic Crest',
    palette: ['#1C2B42', '#3E5673', '#D4AF37', '#F4F1EA'],
    tags: ['frieren', 'madhouse', 'magic', 'gold', 'transparent', 'render'],
    artStyle: 'wings',
    featuredRank: 21,
  },
  {
    id: 'ov-022',
    title: 'Midnight Express Over Indigo Bay',
    series: 'Your Name / Garden',
    character: 'Shinkai Horizon',
    studio: 'CoMix Wave',
    category: 'Live Loops',
    aspectRatio: '21:9',
    width: 3840,
    height: 1645,
    fileSize: '21.5 MB',
    colorSpace: 'sRGB',
    format: '4K MP4',
    duration: '0:15 • Loop',
    downloads: 2940,
    createdAt: '2026-12-08',
    timestamp: 'Scene • 00:34:12',
    palette: ['#0F1E33', '#1E3A5F', '#4E79A7', '#F4D1AE'],
    tags: ['train', 'indigo', 'ultrawide', 'loop', 'night', 'ocean'],
    artStyle: 'skyscape',
    featuredRank: 22,
  },
  {
    id: 'ov-023',
    title: 'Crimson Lotus Impact Frame',
    series: 'Fate/stay night HF',
    character: 'Saber Alter',
    studio: 'Ufotable',
    category: 'Sakuga & Clips',
    aspectRatio: '9:16',
    width: 1440,
    height: 2560,
    fileSize: '24.6 MB',
    colorSpace: 'Rec.709',
    format: '1440p MP4',
    duration: '0:04 • 60fps',
    downloads: 4780,
    createdAt: '2026-12-12',
    timestamp: 'Movie III • 01:28:19',
    palette: ['#120D14', '#4B1626', '#C83E3B', '#E899A8'],
    tags: ['ufotable', 'fate', 'sakuga', 'crimson', 'mobile', 'impact'],
    artStyle: 'sakuga',
    featuredRank: 23,
  },
  {
    id: 'ov-024',
    title: 'Shibuya Tower Rain Reflections',
    series: 'Cyberpunk Edgerunners',
    character: 'Lucy Kushinada',
    studio: 'Studio Trigger',
    category: '4K Wallpapers',
    aspectRatio: '4:5',
    width: 2400,
    height: 3000,
    fileSize: '12.4 MB',
    colorSpace: 'Display P3',
    format: '3K PNG',
    downloads: 3820,
    createdAt: '2026-12-11',
    timestamp: 'Ep. 10 • 19:50',
    palette: ['#131829', '#1E3A5F', '#E899A8', '#38BDF8'],
    tags: ['cyberpunk', 'rain', 'neon', 'trigger', 'indigo', 'dusk'],
    artStyle: 'cyber',
    featuredRank: 24,
  },
  {
    id: 'ov-025',
    title: 'Hollow Summon — Ink Grimoire',
    series: 'Berserk',
    character: 'Guts',
    studio: 'Sumi Archive',
    category: 'Manga Panels',
    aspectRatio: '1:1',
    width: 2400,
    height: 2400,
    fileSize: '6.8 MB',
    colorSpace: 'Grayscale',
    format: 'RAW PNG',
    downloads: 5110,
    createdAt: '2026-12-07',
    timestamp: 'Vol. 13 • Eclipse',
    palette: ['#1C1C1E', '#2E2E32', '#7E7E84', '#F3EFE6'],
    tags: ['berserk', 'manga', 'ink', 'monochrome', 'eclipse', 'avatar'],
    artStyle: 'manga',
    jpSfx: 'ゴゴゴ',
    featuredRank: 25,
  },
  {
    id: 'ov-026',
    title: 'Amber Lanterns Over Canal Mist',
    series: 'Demon Slayer',
    character: 'Entertainment District',
    studio: 'Ufotable',
    category: 'Live Loops',
    aspectRatio: '16:9',
    width: 3840,
    height: 2160,
    fileSize: '25.0 MB',
    colorSpace: 'sRGB',
    format: '4K MP4',
    duration: '0:11 • 60fps',
    downloads: 3560,
    createdAt: '2026-12-14',
    timestamp: 'S2 Ep. 04 • 06:12',
    palette: ['#1E1418', '#5E2D24', '#D98A3C', '#F7D08A'],
    tags: ['amber', 'lantern', 'golden hour', 'ufotable', 'loop', '4k'],
    artStyle: 'nocturne',
    featuredRank: 26,
  },
];

export const INITIAL_BOARDS = [
  {
    id: 'board-shinkai',
    name: 'Shinkai Skyscapes',
    description: 'Luminous twilight horizons, comet trails, and atmospheric rain reflections.',
    assetIds: ['ov-001', 'ov-003', 'ov-010', 'ov-014'],
  },
  {
    id: 'board-sakuga',
    name: 'AMV Sakuga Cuts',
    description: 'High-impact 60fps sword arcs, kinetic smears, and fluid combat sequences.',
    assetIds: ['ov-002', 'ov-004', 'ov-012', 'ov-023'],
  },
  {
    id: 'board-minimal-dark',
    name: 'Minimalist Dark Wallpapers',
    description: 'Deep Sumi-ink nocturnal stills, manga screentones, and crisp alpha crests.',
    assetIds: ['ov-007', 'ov-013', 'ov-015', 'ov-025'],
  },
];
```

## File: src/utils/artworkGenerator.js
```javascript
/**
 * OtakuVault Procedural Anime Art & Sakuga Canvas Engine
 * Renders crisp, layered anime-editorial stills, transparent PNG renders,
 * manga ink screentones, and 60fps animated motion frames on demand.
 * Ensures zero broken images and real full-resolution file exports.
 */

const previewCache = new Map();

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(str = 'otaku') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function drawStarfield(ctx, w, h, rand, count, time, color = '#FFF8E7') {
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.68;
    const r = (0.5 + rand() * 1.8) * (w / 900);
    const phase = rand() * Math.PI * 2;
    const twinkle = 0.45 + 0.55 * Math.sin(time * 3.5 + phase);
    ctx.save();
    ctx.globalAlpha = twinkle * (0.4 + rand() * 0.6);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.6, r), 0, Math.PI * 2);
    ctx.fill();
    if (r > 1.7) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.5, r * 0.35);
      ctx.beginPath();
      ctx.moveTo(x - r * 3, y);
      ctx.lineTo(x + r * 3, y);
      ctx.moveTo(x, y - r * 3);
      ctx.lineTo(x, y + r * 3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawAnimeClouds(ctx, w, h, rand, palette, time, yBase = 0.52) {
  const cloudCount = 7;
  for (let i = 0; i < cloudCount; i++) {
    const drift = ((time * 0.03 * (i % 3 + 1)) % 0.2) - 0.1;
    const cx = (rand() * 0.9 + 0.05 + drift) * w;
    const cy = (yBase + (rand() - 0.5) * 0.18) * h;
    const scale = (0.14 + rand() * 0.16) * Math.min(w, h);

    ctx.save();
    // Sunlit rim glow
    const grad = ctx.createRadialGradient(
      cx - scale * 0.25,
      cy - scale * 0.3,
      scale * 0.1,
      cx,
      cy,
      scale * 1.5
    );
    grad.addColorStop(0, palette[2] || '#F7B2BD');
    grad.addColorStop(0.55, palette[1] || '#4A5D8A');
    grad.addColorStop(1, 'rgba(18, 22, 38, 0)');
    ctx.fillStyle = grad;

    for (let b = 0; b < 5; b++) {
      const bx = cx + (b - 2) * scale * 0.52;
      const by = cy + Math.sin(b * 1.4) * scale * 0.18;
      const br = scale * (0.62 - Math.abs(b - 2) * 0.1);
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawTorii(ctx, cx, baseY, height, color = '#0B0C10', glow = null) {
  const w = height * 0.85;
  ctx.save();
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = height * 0.12;
  }
  ctx.fillStyle = color;
  // Two pillars
  const pillarW = w * 0.11;
  ctx.fillRect(cx - w * 0.34, baseY - height * 0.82, pillarW, height * 0.82);
  ctx.fillRect(cx + w * 0.23, baseY - height * 0.82, pillarW, height * 0.82);

  // Lower crossbeam (Nuki)
  ctx.fillRect(cx - w * 0.48, baseY - height * 0.64, w * 0.96, height * 0.065);

  // Curved top beam (Kasagi)
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.58, baseY - height * 0.86);
  ctx.quadraticCurveTo(cx, baseY - height * 0.77, cx + w * 0.58, baseY - height * 0.86);
  ctx.lineTo(cx + w * 0.53, baseY - height * 0.94);
  ctx.quadraticCurveTo(cx, baseY - height * 0.85, cx - w * 0.53, baseY - height * 0.94);
  ctx.closePath();
  ctx.fill();

  // Center tablet (Gakuzuka)
  ctx.fillRect(cx - w * 0.05, baseY - height * 0.82, w * 0.1, height * 0.18);
  ctx.restore();
}

function drawPowerlines(ctx, w, h, color = '#0D0E12') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  const poleX = w * 0.13;
  const poleTop = h * 0.22;
  ctx.lineWidth = Math.max(2, w * 0.005);
  ctx.beginPath();
  ctx.moveTo(poleX, h);
  ctx.lineTo(poleX, poleTop);
  ctx.stroke();

  // Crossarms
  ctx.lineWidth = Math.max(1.5, w * 0.003);
  ctx.beginPath();
  ctx.moveTo(poleX - w * 0.035, poleTop + h * 0.04);
  ctx.lineTo(poleX + w * 0.035, poleTop + h * 0.04);
  ctx.moveTo(poleX - w * 0.025, poleTop + h * 0.1);
  ctx.lineTo(poleX + w * 0.025, poleTop + h * 0.1);
  ctx.stroke();

  // Catenary wires
  ctx.lineWidth = Math.max(0.8, w * 0.0014);
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < 3; i++) {
    const startY = poleTop + h * (0.04 + i * 0.03);
    const endY = poleTop + h * (0.09 + i * 0.035);
    ctx.beginPath();
    ctx.moveTo(0, startY - h * 0.02);
    ctx.quadraticCurveTo(poleX * 0.5, startY + h * 0.025, poleX, startY);
    ctx.quadraticCurveTo(w * 0.55, endY + h * 0.06, w, endY - h * 0.04);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSkyscapeScene(ctx, w, h, asset, time) {
  const [c0, c1, c2, c3] = asset.palette;
  const rand = seededRandom(hashString(asset.id));

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, c0);
  sky.addColorStop(0.42, c1);
  sky.addColorStop(0.76, c2);
  sky.addColorStop(1, c3);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  drawStarfield(ctx, w, h, rand, 65, time, '#FFF5E1');
  drawAnimeClouds(ctx, w, h, rand, asset.palette, time, 0.56);

  // Comet / Celestial beam for Shinkai / Astral themes
  if (asset.artStyle === 'comet' || asset.artStyle === 'skyscape') {
    ctx.save();
    const cx = w * (0.72 - (time * 0.04) % 0.15);
    const cy = h * (0.24 + (time * 0.02) % 0.08);
    const tailLen = w * 0.45;
    const cometGrad = ctx.createLinearGradient(cx, cy, cx - tailLen, cy - tailLen * 0.35);
    cometGrad.addColorStop(0, 'rgba(255, 250, 240, 0.96)');
    cometGrad.addColorStop(0.25, c2);
    cometGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.strokeStyle = cometGrad;
    ctx.lineWidth = Math.max(3, w * 0.012);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - tailLen, cy - tailLen * 0.34);
    ctx.stroke();

    // Split secondary tail
    ctx.lineWidth = Math.max(1.5, w * 0.005);
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - tailLen * 0.75, cy - tailLen * 0.18);
    ctx.stroke();

    // Glowing core
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.045);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.35, c2);
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Horizon hills / city silhouette
  ctx.save();
  ctx.fillStyle = '#0B0D14';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.24, h * 0.69, w * 0.48, h * 0.79);
  ctx.quadraticCurveTo(w * 0.75, h * 0.85, w, h * 0.73);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Water reflection strip
  const waterY = h * 0.82;
  const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
  waterGrad.addColorStop(0, c1);
  waterGrad.addColorStop(1, '#080A0F');
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Shimmering water lines
  ctx.strokeStyle = c2;
  ctx.lineWidth = Math.max(1, h * 0.002);
  for (let i = 0; i < 18; i++) {
    const ry = waterY + rand() * (h - waterY);
    const rx = w * (0.2 + rand() * 0.6) + Math.sin(time * 2 + i) * w * 0.015;
    const rw = w * (0.04 + rand() * 0.14);
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.stroke();
  }
  ctx.restore();

  drawPowerlines(ctx, w, h, '#0B0C10');
  if (asset.artStyle === 'shrine' || asset.artStyle === 'torii') {
    drawTorii(ctx, w * 0.68, h * 0.83, h * 0.28, '#090A0F', c2);
  }
}

function drawSakugaActionScene(ctx, w, h, asset, time) {
  const [c0, c1, c2, c3] = asset.palette;
  const rand = seededRandom(hashString(asset.id));

  const bg = ctx.createRadialGradient(w * 0.55, h * 0.45, w * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
  bg.addColorStop(0, c1);
  bg.addColorStop(0.55, c0);
  bg.addColorStop(1, '#08090C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Kinetic speed lines radiating from focal point
  const fx = w * 0.54;
  const fy = h * 0.46;
  ctx.save();
  for (let i = 0; i < 55; i++) {
    const angle = rand() * Math.PI * 2 + time * 0.12;
    const inner = Math.min(w, h) * (0.14 + rand() * 0.22);
    const outer = Math.max(w, h) * 0.9;
    ctx.strokeStyle = i % 3 === 0 ? c2 : c3;
    ctx.globalAlpha = 0.08 + rand() * 0.22;
    ctx.lineWidth = Math.max(0.8, (1 + rand() * 2.5) * (w / 1000));
    ctx.beginPath();
    ctx.moveTo(fx + Math.cos(angle) * inner, fy + Math.sin(angle) * inner);
    ctx.lineTo(fx + Math.cos(angle) * outer, fy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();

  // Sweeping katana / energy slash arc
  ctx.save();
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.shadowColor = c2;
  ctx.shadowBlur = w * 0.045;
  ctx.strokeStyle = c2;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(4, w * 0.018) * pulse;
  ctx.beginPath();
  ctx.arc(w * 0.42, h * 0.62, Math.min(w, h) * 0.48, -Math.PI * 0.72, -Math.PI * 0.06);
  ctx.stroke();

  ctx.strokeStyle = '#FFFDF8';
  ctx.lineWidth = Math.max(1.5, w * 0.006);
  ctx.beginPath();
  ctx.arc(w * 0.42, h * 0.62, Math.min(w, h) * 0.48, -Math.PI * 0.66, -Math.PI * 0.12);
  ctx.stroke();

  // Secondary counter-slash
  ctx.strokeStyle = c3;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = Math.max(2, w * 0.008);
  ctx.beginPath();
  ctx.arc(w * 0.65, h * 0.34, Math.min(w, h) * 0.36, Math.PI * 0.2, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();

  // Floating embers / impact sparks
  for (let i = 0; i < 42; i++) {
    const bx = rand() * w;
    const by = ((rand() * h - time * h * 0.18 * (0.4 + rand())) % h + h) % h;
    const size = (1.5 + rand() * 4.5) * (w / 1000);
    ctx.save();
    ctx.fillStyle = i % 2 === 0 ? c2 : '#FFE9C4';
    ctx.shadowColor = c2;
    ctx.shadowBlur = size * 3;
    ctx.globalAlpha = 0.45 + rand() * 0.55;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(1, size), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Stylized warrior / mecha silhouette in foreground
  ctx.save();
  ctx.fillStyle = '#07080B';
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h);
  ctx.lineTo(w * 0.44, h * 0.55);
  ctx.lineTo(w * 0.49, h * 0.43);
  ctx.lineTo(w * 0.54, h * 0.46);
  ctx.lineTo(w * 0.61, h * 0.62);
  ctx.lineTo(w * 0.68, h);
  ctx.closePath();
  ctx.fill();

  // Rim-lit scarf / cape flutter
  ctx.strokeStyle = c2;
  ctx.lineWidth = Math.max(1.5, w * 0.003);
  ctx.beginPath();
  ctx.moveTo(w * 0.48, h * 0.46);
  ctx.quadraticCurveTo(w * 0.32, h * (0.44 + Math.sin(time * 5) * 0.03), w * 0.16, h * 0.53);
  ctx.stroke();
  ctx.restore();
}

function drawCyberNocturneScene(ctx, w, h, asset, time) {
  const [c0, c1, c2, c3] = asset.palette;
  const rand = seededRandom(hashString(asset.id));

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, c0);
  bg.addColorStop(0.65, c1);
  bg.addColorStop(1, '#090A0E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Dystopian megastructure silhouettes & lit windows
  const buildings = 14;
  for (let i = 0; i < buildings; i++) {
    const bw = w * (0.06 + rand() * 0.09);
    const bh = h * (0.3 + rand() * 0.52);
    const bx = (i / buildings) * w - bw * 0.2;
    const by = h * 0.84 - bh;
    ctx.fillStyle = i % 2 === 0 ? '#0B0D14' : '#111420';
    ctx.fillRect(bx, by, bw, bh);

    // Neon sign accent
    if (i % 3 === 0) {
      ctx.save();
      ctx.fillStyle = i % 2 === 0 ? c2 : c3;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = w * 0.02;
      const flicker = 0.7 + 0.3 * Math.sin(time * 6 + i * 2);
      ctx.globalAlpha = flicker;
      ctx.fillRect(bx + bw * 0.15, by + bh * 0.18, bw * 0.24, bh * 0.38);
      ctx.restore();
    }

    // Tiny window grid
    ctx.fillStyle = c3;
    for (let wy = by + bh * 0.1; wy < by + bh * 0.9; wy += h * 0.035) {
      for (let wx = bx + bw * 0.18; wx < bx + bw * 0.85; wx += w * 0.015) {
        if (rand() > 0.58) {
          ctx.globalAlpha = 0.18 + rand() * 0.45;
          ctx.fillRect(wx, wy, w * 0.007, h * 0.012);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Wet street reflection
  const streetY = h * 0.82;
  const streetGrad = ctx.createLinearGradient(0, streetY, 0, h);
  streetGrad.addColorStop(0, '#0C0E16');
  streetGrad.addColorStop(1, '#050609');
  ctx.fillStyle = streetGrad;
  ctx.fillRect(0, streetY, w, h - streetY);

  for (let i = 0; i < 24; i++) {
    ctx.save();
    ctx.fillStyle = i % 2 === 0 ? c2 : c3;
    ctx.globalAlpha = 0.18 + rand() * 0.22;
    const rx = rand() * w;
    const ry = streetY + rand() * (h - streetY);
    ctx.fillRect(rx, ry, w * (0.01 + rand() * 0.03), h * 0.05);
    ctx.restore();
  }

  // Slanted cyber rain streaks
  ctx.save();
  ctx.strokeStyle = c3;
  ctx.lineWidth = Math.max(0.8, w * 0.0012);
  for (let i = 0; i < 65; i++) {
    const rx = rand() * w;
    const ry = ((rand() * h + time * h * 0.75) % h);
    ctx.globalAlpha = 0.15 + rand() * 0.3;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - w * 0.012, ry + h * 0.06);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPastoralSakuraScene(ctx, w, h, asset, time) {
  const [c0, c1, c2, c3] = asset.palette;
  const rand = seededRandom(hashString(asset.id));

  const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
  bg.addColorStop(0, c0);
  bg.addColorStop(0.5, c1);
  bg.addColorStop(1, c2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Crepuscular sunbeams
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const beam = ctx.createLinearGradient(w * 0.15, 0, w * (0.4 + i * 0.14), h);
    beam.addColorStop(0, 'rgba(255, 245, 224, 0.22)');
    beam.addColorStop(1, 'rgba(255, 245, 224, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(w * (0.1 + i * 0.06), 0);
    ctx.lineTo(w * (0.2 + i * 0.06), 0);
    ctx.lineTo(w * (0.55 + i * 0.12), h);
    ctx.lineTo(w * (0.35 + i * 0.12), h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Bokeh orbs
  for (let i = 0; i < 28; i++) {
    const bx = rand() * w;
    const by = rand() * h;
    const br = (0.015 + rand() * 0.045) * Math.min(w, h);
    ctx.save();
    ctx.globalAlpha = 0.12 + rand() * 0.2;
    ctx.fillStyle = i % 2 === 0 ? c3 : '#FFF5EB';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Drifting sakura petals
  for (let i = 0; i < 36; i++) {
    const px = ((rand() * w + time * w * 0.12 * (0.5 + rand())) % w);
    const py = ((rand() * h + time * h * 0.16 * (0.5 + rand())) % h);
    const pw = Math.max(4, w * (0.008 + rand() * 0.008));
    const angle = rand() * Math.PI + time * 2;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = i % 3 === 0 ? '#FFD6E0' : c3;
    ctx.globalAlpha = 0.72 + rand() * 0.28;
    ctx.beginPath();
    ctx.ellipse(0, 0, pw, pw * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Railroad crossing / lakeside silhouette
  ctx.save();
  ctx.fillStyle = '#14131A';
  ctx.fillRect(0, h * 0.85, w, h * 0.15);
  // Train crossing pole
  ctx.fillRect(w * 0.76, h * 0.42, w * 0.012, h * 0.45);
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = Math.max(2, h * 0.008);
  ctx.beginPath();
  ctx.moveTo(w * 0.76, h * 0.68);
  ctx.lineTo(w * 0.48, h * 0.64);
  ctx.stroke();
  ctx.restore();
}

function drawMangaInkPanel(ctx, w, h, asset, time) {
  const rand = seededRandom(hashString(asset.id));

  // Crisp off-white manga paper stock
  ctx.fillStyle = '#F3EFE6';
  ctx.fillRect(0, 0, w, h);

  // Screentone dot matrix overlay in upper/shadow half
  ctx.save();
  ctx.fillStyle = '#16161A';
  const step = Math.max(6, Math.round(w / 95));
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const gradFactor = 1 - y / h;
      if (gradFactor > 0.25 && (x + y) % (step * 2) === 0) {
        const radius = step * 0.24 * gradFactor;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // Concentric manga focus / beta-flash speedlines
  const fx = w * 0.5;
  const fy = h * 0.45;
  ctx.save();
  ctx.strokeStyle = '#111114';
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2 + time * 0.05;
    const r0 = Math.min(w, h) * (0.22 + rand() * 0.16);
    const r1 = Math.max(w, h) * 0.85;
    ctx.lineWidth = Math.max(1, (0.6 + rand() * 2.4) * (w / 800));
    ctx.beginPath();
    ctx.moveTo(fx + Math.cos(a) * r0, fy + Math.sin(a) * r0);
    ctx.lineTo(fx + Math.cos(a) * r1, fy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();

  // Stark Sumi-e ink silhouette & white slash highlight
  ctx.save();
  ctx.fillStyle = '#0E0E11';
  ctx.beginPath();
  ctx.moveTo(w * 0.18, h * 0.94);
  ctx.lineTo(w * 0.36, h * 0.38);
  ctx.lineTo(w * 0.52, h * 0.28);
  ctx.lineTo(w * 0.64, h * 0.45);
  ctx.lineTo(w * 0.82, h * 0.94);
  ctx.closePath();
  ctx.fill();

  // Crisp negative-space slash across panel
  ctx.strokeStyle = '#F3EFE6';
  ctx.lineWidth = Math.max(4, w * 0.022);
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.72);
  ctx.lineTo(w * 0.9, h * 0.26);
  ctx.stroke();

  // Panel inner gutter frame
  ctx.strokeStyle = '#111114';
  ctx.lineWidth = Math.max(6, w * 0.022);
  ctx.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92);

  // Hand-lettered style Katakana SFX stamp
  ctx.fillStyle = '#111114';
  ctx.font = `900 ${Math.round(w * 0.11)}px "Cormorant Garamond", serif`;
  ctx.fillText(asset.jpSfx || '斬', w * 0.72, h * 0.22);
  ctx.restore();
}

function drawTransparentRender(ctx, w, h, asset, time) {
  const [c0, c1, c2, c3] = asset.palette;
  // IMPORTANT: Clear canvas cleanly so alpha channel stays 0 around the render!
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.34;

  ctx.save();
  // Outer arcane / mecha halo ring (transparent exterior)
  ctx.strokeStyle = c2;
  ctx.lineWidth = Math.max(2, w * 0.008);
  ctx.shadowColor = c2;
  ctx.shadowBlur = w * 0.03;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.05, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating geometric sigil diamonds
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.4 + Math.PI / 4);
  ctx.strokeStyle = c3;
  ctx.lineWidth = Math.max(1.5, w * 0.004);
  ctx.strokeRect(-r * 0.74, -r * 0.74, r * 1.48, r * 1.48);
  ctx.restore();

  // Cel-shaded central anime emblem / spirit blade / wing silhouette
  const bodyGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  bodyGrad.addColorStop(0, c1);
  bodyGrad.addColorStop(0.55, c0);
  bodyGrad.addColorStop(1, c2);
  ctx.fillStyle = bodyGrad;

  if (asset.artStyle === 'mask') {
    // Stylized Oni / Kitsune Mask render
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.9);
    ctx.bezierCurveTo(cx + r * 0.85, cy - r * 0.6, cx + r * 0.78, cy + r * 0.45, cx, cy + r * 0.95);
    ctx.bezierCurveTo(cx - r * 0.78, cy + r * 0.45, cx - r * 0.85, cy - r * 0.6, cx, cy - r * 0.9);
    ctx.closePath();
    ctx.fill();

    // Horns
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy - r * 0.55);
    ctx.lineTo(cx - r * 0.75, cy - r * 1.15);
    ctx.lineTo(cx - r * 0.2, cy - r * 0.72);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + r * 0.42, cy - r * 0.55);
    ctx.lineTo(cx + r * 0.75, cy - r * 1.15);
    ctx.lineTo(cx + r * 0.2, cy - r * 0.72);
    ctx.fill();

    // Glowing eye slits
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.28, cy - r * 0.08, r * 0.16, r * 0.055, -0.22, 0, Math.PI * 2);
    ctx.ellipse(cx + r * 0.28, cy - r * 0.08, r * 0.16, r * 0.055, 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stylized Mecha Wing / Spirit Katana Crest render
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 1.05);
    ctx.lineTo(cx + r * 0.24, cy - r * 0.18);
    ctx.lineTo(cx + r * 1.02, cy - r * 0.48);
    ctx.lineTo(cx + r * 0.42, cy + r * 0.18);
    ctx.lineTo(cx + r * 0.78, cy + r * 0.72);
    ctx.lineTo(cx, cy + r * 0.44);
    ctx.lineTo(cx - r * 0.78, cy + r * 0.72);
    ctx.lineTo(cx - r * 0.42, cy + r * 0.18);
    ctx.lineTo(cx - r * 1.02, cy - r * 0.48);
    ctx.lineTo(cx - r * 0.24, cy - r * 0.18);
    ctx.closePath();
    ctx.fill();

    // Sharp cel-shaded rim highlight
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, w * 0.004);
    ctx.stroke();
  }

  // Core jewel
  ctx.fillStyle = c2;
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.05, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderAssetToCanvas(asset, canvas, options = {}) {
  if (!asset || !canvas) return;
  const { width = 720, height = 540, time = 0 } = options;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (asset.category === 'PNG Renders') {
    drawTransparentRender(ctx, width, height, asset, time);
    return;
  }
  if (asset.category === 'Manga Panels') {
    drawMangaInkPanel(ctx, width, height, asset, time);
    return;
  }
  if (asset.artStyle === 'action' || asset.artStyle === 'sakuga') {
    drawSakugaActionScene(ctx, width, height, asset, time);
    return;
  }
  if (asset.artStyle === 'cyber' || asset.artStyle === 'nocturne') {
    drawCyberNocturneScene(ctx, width, height, asset, time);
    return;
  }
  if (asset.artStyle === 'pastoral' || asset.artStyle === 'sakura') {
    drawPastoralSakuraScene(ctx, width, height, asset, time);
    return;
  }
  drawSkyscapeScene(ctx, width, height, asset, time);
}

/**
 * Computes preview dimensions matching the asset's exact aspect ratio.
 */
export function getPreviewDimensions(asset, baseWidth = 640) {
  const [rw, rh] = (asset.aspectRatio || '16:9').split(':').map(Number);
  const ratio = rw && rh ? rw / rh : 16 / 9;
  const w = baseWidth;
  const h = Math.round(baseWidth / ratio);
  return { width: w, height: h };
}

/**
 * Returns a memoized Data URL for crisp, instant gallery display with zero broken images.
 * User-uploaded assets return their own uploadedUrl directly.
 */
export function getAssetPreviewUrl(asset, baseWidth = 640) {
  if (!asset) return '';
  if (asset.uploadedUrl) return asset.uploadedUrl;

  const key = `${asset.id}_${baseWidth}`;
  if (previewCache.has(key)) return previewCache.get(key);

  const canvas = document.createElement('canvas');
  const { width, height } = getPreviewDimensions(asset, baseWidth);
  renderAssetToCanvas(asset, canvas, { width, height, time: 0.4 });
  const dataUrl = canvas.toDataURL('image/png');
  previewCache.set(key, dataUrl);
  return dataUrl;
}

/**
 * Generates a real downloadable Blob at full resolution (or requested export variant).
 */
export async function generateExportBlob(asset, variant = 'original') {
  // If user uploaded a custom file and requested original, export their actual file Blob
  if (asset.uploadedBlob && variant === 'original') {
    return {
      blob: asset.uploadedBlob,
      extension: asset.format.toLowerCase().includes('mp4')
        ? 'mp4'
        : asset.format.toLowerCase().includes('webp')
        ? 'webp'
        : 'png',
    };
  }

  let targetW = asset.width || 3840;
  let targetH = asset.height || 2160;
  let mimeType = 'image/png';
  let extension = 'png';

  if (variant === 'webp') {
    // High-efficiency compressed WebP at 50% linear scale (max 1920)
    const scale = Math.min(1, 1920 / targetW);
    targetW = Math.round(targetW * scale);
    targetH = Math.round(targetH * scale);
    mimeType = 'image/webp';
    extension = 'webp';
  } else if (variant === 'mobile') {
    // True 9:16 vertical mobile crop (1440 x 2560)
    targetW = 1440;
    targetH = 2560;
    mimeType = 'image/png';
    extension = 'png';
  } else {
    // Cap giant 4K canvas export to 2560px max side in-browser if needed for instant snappy export,
    // or full exact dimensions up to 3840px
    const maxDim = 3840;
    if (targetW > maxDim || targetH > maxDim) {
      const s = maxDim / Math.max(targetW, targetH);
      targetW = Math.round(targetW * s);
      targetH = Math.round(targetH * s);
    }
  }

  const canvas = document.createElement('canvas');

  if (asset.uploadedUrl && !asset.uploadedUrl.startsWith('data:video')) {
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        // Cover crop for mobile 9:16 or draw full
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
        resolve();
      };
      img.onerror = resolve;
      img.src = asset.uploadedUrl;
    });
  } else {
    renderAssetToCanvas(asset, canvas, {
      width: targetW,
      height: targetH,
      time: 0.4,
    });
  }

  const blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), mimeType, variant === 'webp' ? 0.86 : 0.95)
  );

  return { blob, extension, width: targetW, height: targetH };
}
```

## File: src/utils/colorMatcher.js
```javascript
/**
 * Color-Vibe presets shown in the editorial top search bar.
 */
export const COLOR_VIBE_SWATCHES = [
  { id: 'twilight-indigo', name: 'Twilight Indigo', jp: '藍昏', hex: '#1E3A5F' },
  { id: 'sakura-dusk', name: 'Sakura Dusk', jp: '桜暮', hex: '#E899A8' },
  { id: 'cyber-crimson', name: 'Cyber Crimson', jp: '紅電', hex: '#C83E3B' },
  { id: 'emerald-forest', name: 'Emerald Forest', jp: '翠森', hex: '#2D5A4C' },
  { id: 'golden-hour', name: 'Golden Hour', jp: '琥珀', hex: '#D98A3C' },
  { id: 'monochrome-ink', name: 'Monochrome Ink', jp: '墨黒', hex: '#1C1C1E' },
];

export function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 0, g: 0, b: 0 };
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 0, b: 0 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Perceptually weighted RGB distance ("redmean" metric).
 * Lower values mean closer visual match.
 */
export function colorDistance(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db
  );
}

/**
 * Returns true if any color in an asset's palette is within perceptual threshold
 * of the target hex color. For near-achromatic targets (e.g. Monochrome Ink),
 * also checks that the asset's palette itself is predominantly low-chroma or
 * closely matches the neutral tone.
 */
export function matchesColorVibe(asset, targetHex, threshold = 78) {
  if (!targetHex) return true;
  if (!asset) return false;
  const palette = asset.palette || [];
  const tRgb = hexToRgb(targetHex);
  const targetChroma =
    Math.max(tRgb.r, tRgb.g, tRgb.b) - Math.min(tRgb.r, tRgb.g, tRgb.b);

  if (targetChroma < 14) {
    // Achromatic / Monochrome Ink: require at least 2 neutral/low-chroma swatches
    const neutralCount = palette.filter((hex) => {
      const c = hexToRgb(hex);
      return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 22;
    }).length;
    return neutralCount >= 2;
  }

  const minDist = palette.reduce((best, swatch) => {
    const d = colorDistance(swatch, targetHex);
    return d < best ? d : best;
  }, Infinity);
  return minDist <= threshold;
}

/**
 * Returns the closest color distance between an asset's palette and a target hex,
 * useful for sorting visually similar items.
 */
export function paletteSimilarityScore(paletteA = [], paletteB = []) {
  if (!paletteA.length || !paletteB.length) return Infinity;
  let total = 0;
  for (const hexA of paletteA) {
    let best = Infinity;
    for (const hexB of paletteB) {
      const d = colorDistance(hexA, hexB);
      if (d < best) best = d;
    }
    total += best;
  }
  return total / paletteA.length;
}

/**
 * Extracts 4 distinct dominant hex colors from an HTMLImageElement or HTMLCanvasElement
 * using quantized histogram bucketing on an offscreen 64x64 sample.
 */
export function extractDominantColors(source) {
  try {
    const canvas = document.createElement('canvas');
    const size = 48;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const buckets = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      // Quantize to 24-step buckets so visually similar shades group together
      const qr = Math.round(data[i] / 28) * 28;
      const qg = Math.round(data[i + 1] / 28) * 28;
      const qb = Math.round(data[i + 2] / 28) * 28;
      const key = `${qr},${qg},${qb}`;
      const existing = buckets.get(key) || { r: 0, g: 0, b: 0, count: 0 };
      existing.r += data[i];
      existing.g += data[i + 1];
      existing.b += data[i + 2];
      existing.count += 1;
      buckets.set(key, existing);
    }

    const sorted = Array.from(buckets.values())
      .map((b) => ({
        hex: rgbToHex(b.r / b.count, b.g / b.count, b.b / b.count),
        count: b.count,
      }))
      .sort((a, b) => b.count - a.count);

    const chosen = [];
    for (const item of sorted) {
      if (chosen.every((c) => colorDistance(c, item.hex) > 68)) {
        chosen.push(item.hex);
      }
      if (chosen.length === 4) break;
    }

    const fallback = ['#1E3A5F', '#D4AF37', '#F4F1EA', '#16181D'];
    while (chosen.length < 4) {
      chosen.push(fallback[chosen.length]);
    }
    return chosen;
  } catch {
    return ['#1E3A5F', '#D4AF37', '#F4F1EA', '#16181D'];
  }
}
```

## File: src/utils/downloadHelper.js
```javascript
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { generateExportBlob } from './artworkGenerator';

function sanitizeSegment(str = '') {
  return str
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

export function buildAssetFilename(asset, variant = 'original', ext = 'png') {
  const series = sanitizeSegment(asset.series || 'Anime');
  const title = sanitizeSegment(asset.title || 'Artwork');
  let resLabel = `${asset.width || 3840}x${asset.height || 2160}`;
  if (variant === 'mobile') resLabel = '1440x2560_Mobile';
  if (variant === 'webp') resLabel = `${resLabel}_WebP`;
  return `OtakuVault_${series}_${title}_${resLabel}.${ext}`;
}

/**
 * Generates and triggers a real browser download for a single asset.
 */
export async function downloadSingleAsset(asset, variant = 'original') {
  const { blob, extension } = await generateExportBlob(asset, variant);
  if (!blob) {
    throw new Error('Failed to generate downloadable media asset.');
  }
  const filename = buildAssetFilename(asset, variant, extension);
  saveAs(blob, filename);
  return filename;
}

/**
 * Bundles multiple Vault assets into a real downloadable .zip archive
 * accompanied by a structured credits.txt manifest.
 */
export async function exportAssetsAsZip(archiveName, assets, onProgress) {
  if (!assets || assets.length === 0) {
    throw new Error('No assets selected for ZIP export.');
  }

  const zip = new JSZip();
  const folder = zip.folder('assets');

  const manifestLines = [
    '====================================================================',
    '  OTAKUVAULT (オタク蔵) — ARCHIVE EXPORT MANIFEST',
    `  Collection: ${archiveName}`,
    `  Exported:   ${new Date().toISOString()}`,
    `  Item Count: ${assets.length}`,
    '====================================================================',
    '',
  ];

  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    if (onProgress) onProgress(Math.round(((i + 0.3) / assets.length) * 100));

    const { blob, extension } = await generateExportBlob(asset, 'original');
    const filename = buildAssetFilename(asset, 'original', extension);
    folder.file(filename, blob);

    manifestLines.push(
      `[${String(i + 1).padStart(2, '0')}] ${asset.title}`,
      `     Series:     ${asset.series} (${asset.studio})`,
      `     Category:   ${asset.category} • ${asset.aspectRatio}`,
      `     Resolution: ${asset.width} x ${asset.height} (${asset.format})`,
      `     Timestamp:  ${asset.timestamp}`,
      `     Palette:    ${(asset.palette || []).join(', ')}`,
      `     File:       assets/${filename}`,
      ''
    );
  }

  zip.file('credits.txt', manifestLines.join('\n'));
  if (onProgress) onProgress(95);

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const safeArchive = sanitizeSegment(archiveName) || 'Vault_Board';
  const zipFilename = `OtakuVault_${safeArchive}_Archive.zip`;
  saveAs(zipBlob, zipFilename);

  if (onProgress) onProgress(100);
  return zipFilename;
}
```

## File: src/App.jsx
```javascript
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import {
  CATEGORIES,
  INITIAL_BOARDS,
  INITIAL_VAULT_ASSETS,
} from './data/vaultAssets';
import { matchesColorVibe } from './utils/colorMatcher';
import { downloadSingleAsset, exportAssetsAsZip } from './utils/downloadHelper';
import Navbar from './components/Navbar';
import FilterRibbon from './components/FilterRibbon';
import MasonryGrid from './components/MasonryGrid';
import AssetModal from './components/AssetModal';
import VaultDrawer from './components/VaultDrawer';
import UploadModal from './components/UploadModal';

const STORAGE_BOARDS_KEY = 'otakuvault_boards_v1';
const STORAGE_THEME_KEY = 'otakuvault_theme_v1';

const JP_RAIL_LABELS = [
  { jp: '壁紙', label: 'Wallpapers' },
  { jp: '動画', label: 'Clips' },
  { jp: '原画', label: 'Sakuga' },
  { jp: '素材', label: 'Renders' },
  { jp: '漫画', label: 'Manga Ink' },
];

export default function App() {
  const [assets, setAssets] = useState(INITIAL_VAULT_ASSETS);
  const [boards, setBoards] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BOARDS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return INITIAL_BOARDS;
  });

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All Vault');
  const [activeAspectRatio, setActiveAspectRatio] = useState('All Ratios');
  const [sortBy, setSortBy] = useState('featured');
  const [activeColorFilter, setActiveColorFilter] = useState(null); // { hex, name }

  const [batchQueueIds, setBatchQueueIds] = useState(() => new Set());
  const [selectedAssetId, setSelectedAssetId] = useState(null);
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const searchInputRef = useRef(null);

  // Sync theme attribute on documentElement
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  // Persist boards in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BOARDS_KEY, JSON.stringify(boards));
    } catch {
      // Ignore
    }
  }, [boards]);

  // Global keyboard shortcuts ('/' focuses search)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pushToast = (message, subtext = '') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, subtext }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  // All saved asset IDs across all boards
  const savedAssetIds = useMemo(() => {
    const set = new Set();
    boards.forEach((b) => b.assetIds.forEach((id) => set.add(id)));
    return set;
  }, [boards]);

  // Category counts (computed against search + color + ratio, or total across vault)
  const categoryCounts = useMemo(() => {
    const counts = {};
    CATEGORIES.forEach((c) => {
      counts[c.id] = 0;
    });
    assets.forEach((asset) => {
      counts['All Vault'] = (counts['All Vault'] || 0) + 1;
      counts[asset.category] = (counts[asset.category] || 0) + 1;
    });
    return counts;
  }, [assets]);

  // Filtered & sorted gallery items
  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = assets.filter((asset) => {
      if (activeCategory !== 'All Vault' && asset.category !== activeCategory) {
        return false;
      }
      if (
        activeAspectRatio !== 'All Ratios' &&
        asset.aspectRatio !== activeAspectRatio
      ) {
        return false;
      }
      if (
        activeColorFilter &&
        !matchesColorVibe(asset, activeColorFilter.hex)
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          asset.title,
          asset.series,
          asset.character,
          asset.studio,
          asset.category,
          asset.format,
          `${asset.width}x${asset.height}`,
          ...(asset.tags || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'downloads') return b.downloads - a.downloads;
      if (sortBy === 'resolution') {
        return b.width * b.height - a.width * a.height;
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      return (a.featuredRank ?? 999) - (b.featuredRank ?? 999);
    });
  }, [
    assets,
    activeCategory,
    activeAspectRatio,
    activeColorFilter,
    searchQuery,
    sortBy,
  ]);

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) || null,
    [assets, selectedAssetId]
  );

  // Handlers
  const handleColorSelect = (hex, name) => {
    if (!hex) {
      setActiveColorFilter(null);
      return;
    }
    setActiveColorFilter({ hex, name: name || hex });
  };

  const handleToggleSave = (assetId) => {
    const isAlreadySaved = savedAssetIds.has(assetId);
    if (isAlreadySaved) {
      setBoards((prev) =>
        prev.map((b) => ({
          ...b,
          assetIds: b.assetIds.filter((id) => id !== assetId),
        }))
      );
      pushToast('Removed from Vault Boards');
    } else {
      const defaultBoard = boards[0];
      if (!defaultBoard) return;
      setBoards((prev) =>
        prev.map((b, idx) =>
          idx === 0 && !b.assetIds.includes(assetId)
            ? { ...b, assetIds: [assetId, ...b.assetIds] }
            : b
        )
      );
      pushToast(`Saved to "${defaultBoard.name}"`, 'Manage collections in My Vault');
    }
  };

  const handleToggleAssetInBoard = (boardId, assetId) => {
    setBoards((prev) =>
      prev.map((b) => {
        if (b.id !== boardId) return b;
        const exists = b.assetIds.includes(assetId);
        return {
          ...b,
          assetIds: exists
            ? b.assetIds.filter((id) => id !== assetId)
            : [assetId, ...b.assetIds],
        };
      })
    );
  };

  const handleToggleBatch = (assetId) => {
    setBatchQueueIds((prev) => {
      const next = new Set(prev);
      if (next.has(assetId)) {
        next.delete(assetId);
      } else {
        next.add(assetId);
      }
      return next;
    });
  };

  const handleDownloadAsset = async (asset, variant = 'original') => {
    try {
      const filename = await downloadSingleAsset(asset, variant);
      setAssets((prev) =>
        prev.map((item) =>
          item.id === asset.id
            ? { ...item, downloads: item.downloads + 1 }
            : item
        )
      );
      pushToast('Download started', filename);
    } catch (err) {
      pushToast('Export failed', err?.message || 'Unable to generate file');
    }
  };

  const handleExportBoardZip = async (board, onProgress) => {
    const boardAssets = board.assetIds
      .map((id) => assets.find((a) => a.id === id))
      .filter(Boolean);
    if (boardAssets.length === 0) return;

    const zipName = await exportAssetsAsZip(board.name, boardAssets, onProgress);
    pushToast(`Exported ${boardAssets.length} assets`, zipName);
  };

  const handleExportBatchZip = async (onProgress) => {
    const queueAssets = Array.from(batchQueueIds)
      .map((id) => assets.find((a) => a.id === id))
      .filter(Boolean);
    if (queueAssets.length === 0) return;

    const zipName = await exportAssetsAsZip(
      'Batch_Selection',
      queueAssets,
      onProgress
    );
    pushToast(`Exported Batch ZIP (${queueAssets.length} files)`, zipName);
  };

  const handleCreateBoard = (name) => {
    const newBoard = {
      id: `board-${Date.now()}`,
      name,
      description: 'Custom curated Vault collection.',
      assetIds: [],
    };
    setBoards((prev) => [...prev, newBoard]);
    pushToast(`Created board "${name}"`);
    return newBoard.id;
  };

  const handleDeleteBoard = (boardId) => {
    setBoards((prev) => prev.filter((b) => b.id !== boardId));
    pushToast('Board removed');
  };

  const handleRemoveFromBoard = (boardId, assetId) => {
    setBoards((prev) =>
      prev.map((b) =>
        b.id === boardId
          ? { ...b, assetIds: b.assetIds.filter((id) => id !== assetId) }
          : b
      )
    );
  };

  const handleMoveAssetToBoard = (fromBoardId, toBoardId, assetId) => {
    setBoards((prev) =>
      prev.map((b) => {
        if (b.id === fromBoardId) {
          return { ...b, assetIds: b.assetIds.filter((id) => id !== assetId) };
        }
        if (b.id === toBoardId && !b.assetIds.includes(assetId)) {
          return { ...b, assetIds: [assetId, ...b.assetIds] };
        }
        return b;
      })
    );
    pushToast('Moved asset to board');
  };

  const handleAddUploadedAsset = (newAsset) => {
    setAssets((prev) => [newAsset, ...prev]);
    setActiveCategory('All Vault');
    pushToast('Published to OtakuVault', newAsset.title);
  };

  return (
    <div id="top" className="min-h-screen relative flex flex-col">
      {/* Subtle fixed paper-grain overlay */}
      <div className="paper-grain-overlay" aria-hidden="true" />

      {/* Top Editorial Navigation */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeColorHex={activeColorFilter?.hex || null}
        onColorSelect={handleColorSelect}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenUpload={() => setIsUploadOpen(true)}
        onOpenVault={() => setIsVaultOpen(true)}
        totalSavedCount={savedAssetIds.size}
        batchQueueCount={batchQueueIds.size}
        onExportBatchQueue={() => handleExportBatchZip()}
        searchInputRef={searchInputRef}
      />

      {/* Sticky Category, Aspect Ratio & Sort Ribbon */}
      <FilterRibbon
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        categoryCounts={categoryCounts}
        activeAspectRatio={activeAspectRatio}
        onAspectRatioChange={setActiveAspectRatio}
        sortBy={sortBy}
        onSortChange={setSortBy}
        activeColorHex={activeColorFilter?.hex || null}
        onColorSelect={handleColorSelect}
        filteredCount={filteredAssets.length}
      />

      {/* Editorial Hero Header + Vertical Japanese Rail Accents */}
      <div className="relative flex-1 max-w-[1760px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-16">
        {/* Left Vertical Japanese Rail Accent (Desktop XL+) */}
        <aside
          aria-hidden="true"
          className="hidden 2xl:flex fixed left-3.5 top-1/2 -translate-y-1/2 z-20 flex-col items-center gap-6 pointer-events-none opacity-45"
        >
          {JP_RAIL_LABELS.map((item) => (
            <div key={item.jp} className="flex flex-col items-center gap-1">
              <span
                className="vertical-jp-rail text-[11px] font-medium"
                style={{ color: 'var(--accent-primary)' }}
              >
                {item.jp}
              </span>
            </div>
          ))}
        </aside>

        {/* Museum Editorial Masthead Strip */}
        <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.22em]"
                style={{ color: 'var(--accent-primary)' }}
              >
                <Sparkles size={12} strokeWidth={1.6} />
                Sumi-Gallery Archive
              </span>
              <span className="text-[11px] font-mono opacity-40">•</span>
              <span
                className="text-[11px] font-mono"
                style={{ color: 'var(--text-muted)' }}
              >
                オタク蔵コレクション
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-none">
              Curated 4K Stills, Sakuga &amp; Ink
            </h1>
            <p
              className="text-sm mt-2 max-w-2xl"
              style={{ color: 'var(--text-muted)' }}
            >
              Museum-grade anime frames, 60fps motion loops, transparent alpha
              renders, and monochrome manga panels—archived for collectors and
              editors.
            </p>
          </div>

          {/* Active Filter Status Badges */}
          <div className="flex flex-wrap items-center gap-2">
            {activeColorFilter && (
              <button
                type="button"
                onClick={() => setActiveColorFilter(null)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono border transition-colors hover:border-[#D4AF37]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <span
                  className="w-3 h-3 rounded-full border border-white/30"
                  style={{ backgroundColor: activeColorFilter.hex }}
                />
                <span>Tone: {activeColorFilter.name}</span>
                <X size={12} />
              </button>
            )}
            {(searchQuery || activeCategory !== 'All Vault' || activeAspectRatio !== 'All Ratios') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('All Vault');
                  setActiveAspectRatio('All Ratios');
                  setActiveColorFilter(null);
                }}
                className="px-3 py-1.5 rounded-full text-xs font-mono border hover:border-[#D4AF37]"
                style={{
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--accent-primary)',
                }}
              >
                Reset All Filters
              </button>
            )}
          </div>
        </div>

        {/* Responsive Variable-Aspect Masonry Gallery */}
        <MasonryGrid
          assets={filteredAssets}
          savedAssetIds={savedAssetIds}
          batchQueueIds={batchQueueIds}
          onToggleSave={handleToggleSave}
          onToggleBatch={handleToggleBatch}
          onQuickDownload={(asset) => handleDownloadAsset(asset, 'original')}
          onSelectAsset={(asset) => setSelectedAssetId(asset.id)}
          onColorSelect={handleColorSelect}
        />
      </div>

      {/* Light-Table Asset Inspector Modal */}
      {selectedAsset && (
        <AssetModal
          asset={selectedAsset}
          allAssets={assets}
          boards={boards}
          onClose={() => setSelectedAssetId(null)}
          onDownload={handleDownloadAsset}
          onToggleAssetInBoard={handleToggleAssetInBoard}
          onSelectAsset={(asset) => setSelectedAssetId(asset.id)}
        />
      )}

      {/* Personal Vault Boards & Batch ZIP Drawer */}
      <VaultDrawer
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        boards={boards}
        allAssets={assets}
        batchQueueIds={batchQueueIds}
        onCreateBoard={handleCreateBoard}
        onDeleteBoard={handleDeleteBoard}
        onRemoveFromBoard={handleRemoveFromBoard}
        onMoveAssetToBoard={handleMoveAssetToBoard}
        onExportBoardZip={handleExportBoardZip}
        onExportBatchZip={handleExportBatchZip}
        onClearBatchQueue={() => setBatchQueueIds(new Set())}
        onSelectAsset={(asset) => setSelectedAssetId(asset.id)}
      />

      {/* Quick Upload / Contribute Modal */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onAddAsset={handleAddUploadedAsset}
      />

      {/* Editorial Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-glass max-w-sm"
              style={{
                backgroundColor: 'var(--bg-glass)',
                backdropFilter: 'blur(14px)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--text-primary)',
              }}
            >
              <CheckCircle2
                size={17}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0"
                style={{ color: 'var(--accent-primary)' }}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold">{toast.message}</p>
                {toast.subtext && (
                  <p
                    className="text-[11px] font-mono truncate mt-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {toast.subtext}
                  </p>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
```

## File: src/index.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --bg-canvas: #0E0F12;
  --bg-surface: #16181D;
  --bg-elevated: #1D2028;
  --bg-glass: rgba(22, 24, 29, 0.78);
  --border-hairline: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.16);
  --text-primary: #F4F1EA;
  --text-secondary: #C8C4BC;
  --text-muted: #8E939E;
  --accent-primary: #D4AF37;
  --accent-hover: #E5C158;
  --accent-contrast: #0E0F12;
  --accent-glow: rgba(212, 175, 55, 0.16);
  --scrim-card: linear-gradient(180deg, rgba(14, 15, 18, 0.55) 0%, rgba(14, 15, 18, 0.12) 45%, rgba(14, 15, 18, 0.88) 100%);
  --checker-a: #1a1c22;
  --checker-b: #242730;
}

[data-theme="light"] {
  --bg-canvas: #F6F4EF;
  --bg-surface: #FFFFFF;
  --bg-elevated: #ECE8DF;
  --bg-glass: rgba(255, 255, 255, 0.84);
  --border-hairline: rgba(20, 21, 24, 0.1);
  --border-strong: rgba(20, 21, 24, 0.2);
  --text-primary: #141518;
  --text-secondary: #3A3D45;
  --text-muted: #676C77;
  --accent-primary: #3E5673;
  --accent-hover: #2E425B;
  --accent-contrast: #F6F4EF;
  --accent-glow: rgba(62, 86, 115, 0.14);
  --scrim-card: linear-gradient(180deg, rgba(14, 15, 18, 0.52) 0%, rgba(14, 15, 18, 0.1) 45%, rgba(14, 15, 18, 0.85) 100%);
  --checker-a: #e8e5dd;
  --checker-b: #d6d2c8;
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
  background-color: var(--bg-canvas);
  color: var(--text-primary);
  font-family: 'Plus Jakarta Sans', Inter, system-ui, sans-serif;
}

body {
  margin: 0;
  min-height: 100vh;
  background-color: var(--bg-canvas);
  color: var(--text-primary);
  transition: background-color 0.4s cubic-bezier(0.22, 1, 0.36, 1), color 0.4s cubic-bezier(0.22, 1, 0.36, 1);
  overflow-x: hidden;
}

/* Subtle fixed CSS noise / washi paper-grain overlay */
.paper-grain-overlay {
  position: fixed;
  inset: 0;
  z-index: 90;
  pointer-events: none;
  opacity: 0.025;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-repeat: repeat;
}

/* Vertical Japanese Editorial Rail Typography */
.vertical-jp-rail {
  writing-mode: vertical-rl;
  text-orientation: upright;
  letter-spacing: 0.22em;
}

/* Glass Surface */
.sumi-glass {
  background-color: var(--bg-glass);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--border-hairline);
}

/* Transparency Checkerboard for PNG Render Inspection */
.alpha-checkerboard {
  background-color: var(--checker-a);
  background-image:
    linear-gradient(45deg, var(--checker-b) 25%, transparent 25%),
    linear-gradient(-45deg, var(--checker-b) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, var(--checker-b) 75%),
    linear-gradient(-45deg, transparent 75%, var(--checker-b) 75%);
  background-size: 24px 24px;
  background-position: 0 0, 0 12px, 12px -12px, -12px 0;
}

/* Custom Editorial Scrollbar */
::-webkit-scrollbar {
  width: 7px;
  height: 7px;
}

::-webkit-scrollbar-track {
  background: var(--bg-canvas);
}

::-webkit-scrollbar-thumb {
  background: rgba(142, 147, 158, 0.28);
  border-radius: 9999px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--accent-primary);
}

/* Hide scrollbars inside horizontal pill strips while keeping scrollability */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.editorial-transition {
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
```

## File: src/main.jsx
```javascript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

## File: index.html
```html
<!doctype html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>OtakuVault (オタク蔵) — Curated 4K Anime Archive &amp; Sakuga Gallery</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body class="antialiased selection:bg-[#D4AF37]/30 selection:text-[#F4F1EA]">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

## File: package.json
```json
{
  "name": "otaku-vault",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "file-saver": "^2.0.5",
    "framer-motion": "^11.15.0",
    "jszip": "^3.10.1",
    "lucide-react": "^0.469.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17"
  }
}
```

## File: postcss.config.js
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

## File: tailwind.config.js
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sumi: {
          canvas: '#0E0F12',
          surface: '#16181D',
          elevated: '#1D2028',
          border: 'rgba(255, 255, 255, 0.08)',
        },
        gold: {
          DEFAULT: '#D4AF37',
          hover: '#E5C158',
          muted: 'rgba(212, 175, 55, 0.14)',
        },
        washi: {
          off: '#F4F1EA',
          canvas: '#F6F4EF',
          surface: '#FFFFFF',
          ink: '#141518',
          indigo: '#3E5673',
        },
        muted: {
          meta: '#8E939E',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      boxShadow: {
        glass: '0 16px 48px -12px rgba(0, 0, 0, 0.55)',
        gold: '0 0 24px -4px rgba(212, 175, 55, 0.3)',
      },
    },
  },
  plugins: [],
};
```

## File: vite.config.js
```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
```
