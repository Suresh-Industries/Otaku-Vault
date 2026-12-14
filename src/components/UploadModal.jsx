import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  UploadCloud,
  Sparkles,
  Image as ImageIcon,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { CATEGORIES, ASPECT_RATIOS } from '../data/vaultAssets';
import { extractDominantColors } from '../utils/colorMatcher';
import { importPinterestBoard } from '../services/pinterestImporter';

const UPLOAD_CATEGORIES = CATEGORIES.filter((c) => c.id !== 'All Vault');
const UPLOAD_RATIOS = ASPECT_RATIOS.filter((r) => r.id !== 'All Ratios');

const SAMPLE_PINTEREST_BOARDS = [
  {
    label: 'Shinkai Skyscapes',
    url: 'https://www.pinterest.com/anime/anime-scenery-wallpapers/',
  },
  {
    label: 'Sakuga & Action',
    url: 'https://www.pinterest.com/anime/anime-aesthetic/',
  },
  {
    label: 'Manga Ink Panels',
    url: 'https://www.pinterest.com/anime/manga-panels/',
  },
  {
    label: 'Character Renders',
    url: 'https://www.pinterest.com/anime/anime-character-art/',
  },
];

function inferAspectRatio(w, h) {
  if (!w || !h) return '16:9';
  const r = w / h;
  if (r > 2.0) return '21:9';
  if (r >= 1.45) return '16:9';
  if (r >= 0.92 && r <= 1.12) return '1:1';
  if (r <= 0.72) return '9:16';
  return '4:5';
}

export default function UploadModal({
  isOpen,
  initialTab = 'local',
  onClose,
  onAddAsset,
  onImportPinterestPins,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  // Local upload state
  const [title, setTitle] = useState('');
  const [series, setSeries] = useState('');
  const [character, setCharacter] = useState('');
  const [studio, setStudio] = useState('Community Vault');
  const [category, setCategory] = useState('4K Wallpapers');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [palette, setPalette] = useState([]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadedBlob, setUploadedBlob] = useState(null);
  const [isVideo, setIsVideo] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 1920, height: 1080 });
  const [fileSizeLabel, setFileSizeLabel] = useState('Local File');
  const [isDragging, setIsDragging] = useState(false);

  // Pinterest importer state
  const [pinUrl, setPinUrl] = useState('');
  const [saveAsBoard, setSaveAsBoard] = useState(true);
  const [isImportingPins, setIsImportingPins] = useState(false);
  const [pinError, setPinError] = useState('');
  const [importedPreview, setImportedPreview] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setPinError('');
    }
  }, [isOpen, initialTab]);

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

  const handleSubmitLocal = (e) => {
    e.preventDefault();
    if (!previewUrl) return;

    const ext =
      uploadedBlob?.name?.split('.').pop()?.toLowerCase() ||
      (isVideo ? 'mp4' : 'png');
    const newAsset = {
      id: `ov-user-${Date.now()}`,
      sourceApi: 'Local Upload',
      title: title.trim() || 'Untitled Vault Submission',
      series: series.trim() || 'Original Archive',
      character: character.trim() || '',
      studio: studio.trim() || 'User Upload',
      category,
      aspectRatio,
      width: dimensions.width,
      height: dimensions.height,
      fileSize: fileSizeLabel,
      colorSpace: 'sRGB',
      format: ext.toUpperCase(),
      ext,
      duration: isVideo ? 'Uploaded Clip' : undefined,
      downloads: 1,
      createdAt: new Date().toISOString().slice(0, 10),
      timestamp: 'Local Upload',
      palette,
      tags: [
        series.toLowerCase(),
        studio.toLowerCase(),
        category.toLowerCase(),
        'upload',
      ].filter(Boolean),
      thumbUrl: previewUrl,
      fullUrl: previewUrl,
      uploadedUrl: previewUrl,
      uploadedBlob,
      isVideo,
      isVideoUpload: isVideo,
      featuredRank: 0,
    };

    onAddAsset(newAsset);
    setTitle('');
    setSeries('');
    setCharacter('');
    setPreviewUrl('');
    setUploadedBlob(null);
    setIsVideo(false);
    setPalette([]);
    onClose();
  };

  const runPinterestImport = async (urlToFetch) => {
    const target = (urlToFetch ?? pinUrl).trim();
    if (!target || isImportingPins) return;
    setPinError('');
    setIsImportingPins(true);
    setImportedPreview(null);

    try {
      const result = await importPinterestBoard(target);
      setImportedPreview(result);
    } catch (err) {
      setPinError(err?.message || 'Failed to import Pinterest board RSS.');
    } finally {
      setIsImportingPins(false);
    }
  };

  const handleFetchPinterest = async (e) => {
    e.preventDefault();
    await runPinterestImport(pinUrl);
  };

  const handleConfirmPinterestImport = () => {
    if (!importedPreview?.pins?.length) return;
    onImportPinterestPins(importedPreview, saveAsBoard);
    setPinUrl('');
    setImportedPreview(null);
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
                  投稿 • Contribute &amp; Import
                </p>
                <h2 className="font-serif text-2xl font-semibold">
                  {activeTab === 'pinterest'
                    ? 'Import Public Pinterest Board'
                    : 'Submit to OtakuVault'}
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

            {/* Mode Switcher Tabs */}
            <div
              className="px-6 pt-3 pb-0 flex items-center gap-2 border-b"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('local')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors ${
                  activeTab === 'local'
                    ? 'border-[#D4AF37]'
                    : 'border-transparent opacity-65 hover:opacity-100'
                }`}
              >
                <UploadCloud size={14} strokeWidth={1.6} />
                <span>Local Image / Video</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('pinterest')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition-colors ${
                  activeTab === 'pinterest'
                    ? 'border-[#D4AF37]'
                    : 'border-transparent opacity-65 hover:opacity-100'
                }`}
              >
                <Link2 size={14} strokeWidth={1.6} />
                <span>Pinterest Board Importer</span>
              </button>
            </div>

            {activeTab === 'pinterest' ? (
              <div className="p-6 flex flex-col gap-5 max-h-[78vh] overflow-y-auto">
                <form onSubmit={handleFetchPinterest} className="flex flex-col gap-3">
                  <label
                    className="text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Paste any public Pinterest board URL or{' '}
                    <code className="font-mono text-[#D4AF37]">username/board</code>
                  </label>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      required
                      value={pinUrl}
                      onChange={(e) => setPinUrl(e.target.value)}
                      placeholder="https://www.pinterest.com/username/anime-wallpapers/"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border text-sm bg-transparent focus:outline-none focus:border-[#D4AF37]"
                      style={{ borderColor: 'var(--border-strong)' }}
                    />
                    <button
                      type="submit"
                      disabled={isImportingPins}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold shrink-0 disabled:opacity-50 hover:brightness-110"
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                      }}
                    >
                      {isImportingPins ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          <span>Fetching RSS...</span>
                        </>
                      ) : (
                        <>
                          <Link2 size={14} />
                          <span>Fetch Pins</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                    Routes via Vite proxy (/proxy/pinterest/*.rss), parses pin images,
                    and upgrades to 736px / original resolution automatically.
                  </p>

                  {/* 4 One-Click Sample Public Anime Boards */}
                  <div className="pt-1 flex flex-wrap items-center gap-1.5">
                    <span
                      className="text-[11px] font-mono mr-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Quick Presets:
                    </span>
                    {SAMPLE_PINTEREST_BOARDS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={isImportingPins}
                        onClick={() => {
                          setPinUrl(preset.url);
                          runPinterestImport(preset.url);
                        }}
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors hover:border-[#D4AF37] disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </form>

                {pinError && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-300">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{pinError}</span>
                  </div>
                )}

                {importedPreview && (
                  <div
                    className="p-4 rounded-xl border flex flex-col gap-3.5"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          size={16}
                          style={{ color: 'var(--accent-primary)' }}
                        />
                        <span className="text-sm font-semibold">
                          Found {importedPreview.pins.length} pins in &ldquo;
                          {importedPreview.boardName}&rdquo;
                        </span>
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={saveAsBoard}
                          onChange={(e) => setSaveAsBoard(e.target.checked)}
                          className="accent-[#D4AF37]"
                        />
                        <span>Create Vault Board</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-44 overflow-y-auto pr-1">
                      {importedPreview.pins.slice(0, 18).map((pin) => (
                        <div
                          key={pin.id}
                          className="aspect-[4/5] rounded-lg overflow-hidden border border-white/10 bg-black/30"
                        >
                          <img
                            src={pin.thumbUrl}
                            alt={pin.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleConfirmPinterestImport}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold hover:brightness-110"
                        style={{
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <ImageIcon size={15} />
                        <span>
                          Import {importedPreview.pins.length} Pins to Gallery
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <form
                onSubmit={handleSubmitLocal}
                className="p-6 flex flex-col gap-5 max-h-[78vh] overflow-y-auto"
              >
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
                          {dimensions.width} × {dimensions.height} •{' '}
                          {fileSizeLabel}
                        </p>
                        <p className="text-sm font-medium mt-0.5 truncate">
                          Ready to archive into gallery
                        </p>
                        <p
                          className="text-xs mt-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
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
                        Drop an image, transparent PNG, GIF, or MP4/WebM clip
                      </p>
                      <p
                        className="text-xs mt-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Dominant hex colors &amp; aspect ratio are extracted from
                        the real file
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      className="block text-[11px] font-mono uppercase tracking-wider mb-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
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
                    <label
                      className="block text-[11px] font-mono uppercase tracking-wider mb-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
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
                    <label
                      className="block text-[11px] font-mono uppercase tracking-wider mb-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Animation Studio / Artist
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
                    <label
                      className="block text-[11px] font-mono uppercase tracking-wider mb-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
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
                    <label
                      className="block text-[11px] font-mono uppercase tracking-wider mb-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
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

                {palette.length > 0 && (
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
                        Extracted Color Tone
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {palette.map((hex, i) => (
                        <div key={i} className="flex items-center gap-1">
                          <span
                            className="w-5 h-5 rounded-full border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                          <span
                            className="hidden sm:inline font-mono text-[10px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {hex}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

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
                    disabled={!previewUrl}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold hover:brightness-110 transition-all disabled:opacity-45 disabled:cursor-not-allowed"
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
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
