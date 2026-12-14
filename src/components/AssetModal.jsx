import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ZoomIn,
  Grid,
  Maximize2,
  Minimize2,
  Download,
  Bookmark,
  Check,
  Copy,
  Sparkles,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import {
  extractColorsFromImageUrl,
  paletteSimilarityScore,
} from '../utils/colorMatcher';

export default function AssetModal({
  asset,
  allAssets,
  boards,
  onClose,
  onDownload,
  onToggleAssetInBoard,
  onSelectAsset,
  onUpdatePalette,
}) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOrigin, setPanOrigin] = useState({ x: 50, y: 50 });
  const [showCheckerboard, setShowCheckerboard] = useState(
    asset?.category === 'PNG Renders'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showBoardPicker, setShowBoardPicker] = useState(false);
  const [copiedHex, setCopiedHex] = useState(null);
  const [triedFullProxy, setTriedFullProxy] = useState(false);
  const [fallbackToThumb, setFallbackToThumb] = useState(false);
  const [isExtractingColors, setIsExtractingColors] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const stageRef = useRef(null);

  useEffect(() => {
    setShowCheckerboard(asset?.category === 'PNG Renders');
    setZoomLevel(1);
    setShowBoardPicker(false);
    setTriedFullProxy(false);
    setFallbackToThumb(false);
  }, [asset?.id, asset?.category]);

  // Extract dominant palette colors on demand if API didn't supply them
  useEffect(() => {
    if (!asset || (asset.palette && asset.palette.length > 0)) return;
    let cancelled = false;
    setIsExtractingColors(true);
    const target = asset.thumbUrl || asset.fullUrl;
    extractColorsFromImageUrl(target)
      .then((colors) => {
        if (!cancelled && colors.length > 0 && onUpdatePalette) {
          onUpdatePalette(asset.id, colors);
        }
      })
      .finally(() => {
        if (!cancelled) setIsExtractingColors(false);
      });
    return () => {
      cancelled = true;
    };
  }, [asset?.id, asset?.palette?.length, asset?.thumbUrl, asset?.fullUrl, onUpdatePalette]);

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

  const mediaSrc = useMemo(() => {
    if (!asset) return '';
    if (asset.uploadedUrl) return asset.uploadedUrl;
    const raw = fallbackToThumb ? asset.thumbUrl : asset.fullUrl || asset.thumbUrl;
    if (!raw) return '';
    if (
      (triedFullProxy || (asset.isVideo && asset.sourceApi === 'Sakugabooru')) &&
      import.meta.env.DEV &&
      /^https?:\/\//i.test(raw)
    ) {
      return `/__otaku_proxy?url=${encodeURIComponent(raw)}`;
    }
    return raw;
  }, [asset, triedFullProxy, fallbackToThumb]);

  const similarAssets = useMemo(() => {
    if (!asset || !allAssets) return [];
    return allAssets
      .filter((item) => item.id !== asset.id && (item.thumbUrl || item.fullUrl))
      .map((item) => {
        const sameSeriesBonus =
          item.series && asset.series && item.series === asset.series ? -55 : 0;
        const sameSourceBonus = item.sourceApi === asset.sourceApi ? -15 : 0;
        const dist =
          asset.palette?.length && item.palette?.length
            ? paletteSimilarityScore(asset.palette, item.palette)
            : 120;
        return { item, score: dist + sameSeriesBonus + sameSourceBonus };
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
    if (asset.isVideo || asset.isVideoUpload) return;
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

  const handleMediaError = () => {
    if (!triedFullProxy && import.meta.env.DEV) {
      setTriedFullProxy(true);
      return;
    }
    if (!fallbackToThumb && asset.thumbUrl && asset.thumbUrl !== asset.fullUrl) {
      setFallbackToThumb(true);
    }
  };

  const handleDownloadClick = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await onDownload(asset);
    } finally {
      setTimeout(() => setIsDownloading(false), 400);
    }
  };

  const isVideoAsset = asset.isVideo || asset.isVideoUpload;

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
            isFullscreen ? 'max-w-[98vw] h-[94vh]' : 'max-w-6xl max-h-[92vh]'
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

          {/* LEFT STAGE: High-Res Light-Table Media Viewer */}
          <div
            className={`relative flex-1 flex flex-col justify-between min-h-[320px] sm:min-h-[420px] lg:min-h-[600px] overflow-hidden border-b lg:border-b-0 lg:border-r ${
              showCheckerboard ? 'alpha-checkerboard' : 'bg-[#090A0D]'
            }`}
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            {/* Stage Toolbar */}
            <div className="relative z-20 flex items-center justify-between px-4 py-3 pointer-events-none">
              <div className="flex items-center gap-2 pointer-events-auto">
                {!isVideoAsset && (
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
                )}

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

            {/* Interactive Media Viewport */}
            <div
              ref={stageRef}
              onMouseMove={handleStageMouseMove}
              onClick={cycleZoom}
              className={`relative flex-1 flex items-center justify-center p-4 sm:p-6 overflow-hidden ${
                isVideoAsset
                  ? 'cursor-default'
                  : zoomLevel > 1
                  ? 'cursor-zoom-out'
                  : 'cursor-zoom-in'
              }`}
            >
              <div
                className="relative max-w-full max-h-full flex items-center justify-center transition-transform duration-300 editorial-transition"
                style={{
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                }}
              >
                {isVideoAsset ? (
                  <video
                    src={mediaSrc}
                    controls
                    autoPlay
                    loop
                    playsInline
                    onError={handleMediaError}
                    className="max-h-[64vh] max-w-full rounded-lg shadow-2xl object-contain"
                  />
                ) : (
                  <img
                    src={mediaSrc}
                    alt={asset.title}
                    referrerPolicy="no-referrer"
                    onError={handleMediaError}
                    className="max-h-[64vh] max-w-full rounded-lg shadow-2xl object-contain"
                  />
                )}
              </div>
            </div>

            {/* Stage Footer */}
            <div className="px-4 py-2.5 flex items-center justify-between text-[11px] font-mono text-white/60 bg-black/35">
              <span>
                {isVideoAsset
                  ? 'Original MP4/WebM sakuga playback'
                  : zoomLevel > 1
                  ? 'Move cursor to pan loupe • Click to cycle zoom'
                  : 'Click image to inspect at 150%–200% zoom'}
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
            {/* Header Metadata + Original Source Link */}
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
                  {asset.sourceApi || asset.studio}
                </span>

                {asset.sourceUrl && (
                  <a
                    href={asset.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono border transition-colors hover:border-[#D4AF37]"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span>Original Source</span>
                    <ExternalLink size={11} strokeWidth={1.6} />
                  </a>
                )}
              </div>

              <p
                className="text-xs font-medium uppercase tracking-[0.16em]"
                style={{ color: 'var(--text-muted)' }}
              >
                {asset.series} {asset.studio ? `• ${asset.studio}` : ''}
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
                { label: 'Source', value: asset.sourceApi || 'Upload' },
              ].map((spec) => (
                <div key={spec.label} className="flex flex-col">
                  <span
                    className="text-[10px] uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {spec.label}
                  </span>
                  <span className="font-mono text-xs font-medium mt-0.5 truncate">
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
                ) : isExtractingColors ? (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-mono"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Loader2 size={11} className="animate-spin" />
                    Sampling pixels...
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

              {asset.palette && asset.palette.length > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {asset.palette.slice(0, 4).map((hex, i) => (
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
              ) : (
                <div
                  className="p-3 rounded-lg border text-xs font-mono text-center"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {isExtractingColors
                    ? 'Extracting dominant tones...'
                    : 'Palette unavailable (remote CORS protected)'}
                </div>
              )}
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={isDownloading}
                onClick={handleDownloadClick}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all hover:brightness-110 disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast)',
                }}
              >
                {isDownloading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Fetching Original File...</span>
                  </>
                ) : (
                  <>
                    <Download size={16} strokeWidth={1.75} />
                    <span>Download Original {asset.format}</span>
                  </>
                )}
              </button>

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
            {similarAssets.length > 0 && (
              <div
                className="pt-2 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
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
                    Related in Vault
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
                        src={sim.thumbUrl || sim.fullUrl}
                        alt={sim.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
