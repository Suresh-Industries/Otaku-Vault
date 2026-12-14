import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Sparkles, X, Radio } from 'lucide-react';
import {
  CATEGORIES,
  INITIAL_BOARDS,
} from './data/vaultAssets';
import { CURATED_HERO_PINS, VISUAL_SERIES_CHIPS } from './data/curatedHeroPins';
import {
  getFallbackAssets,
  matchesSearchRelevance,
  searchAllSources,
} from './services/animeAggregator';
import { matchesColorVibe } from './utils/colorMatcher';
import { deduplicateAssets } from './utils/deduplicateAssets';
import { interleaveDiverseFeed } from './utils/interleaveFeed';
import { downloadSingleAsset, exportAssetsAsZip } from './utils/downloadHelper';
import Navbar from './components/Navbar';
import FilterRibbon from './components/FilterRibbon';
import MasonryGrid from './components/MasonryGrid';
import AssetModal from './components/AssetModal';
import VaultDrawer from './components/VaultDrawer';
import UploadModal from './components/UploadModal';

const STORAGE_BOARDS_KEY = 'otakuvault_boards_v2';
const STORAGE_SNAPSHOTS_KEY = 'otakuvault_saved_snapshots_v2';
const STORAGE_THEME_KEY = 'otakuvault_theme_v1';

const JP_RAIL_LABELS = [
  { jp: '壁紙', label: 'Wallpapers' },
  { jp: '動画', label: 'Clips' },
  { jp: '原画', label: 'Sakuga' },
  { jp: '素材', label: 'Renders' },
  { jp: '漫画', label: 'Manga Ink' },
];

export default function App() {
  const [assets, setAssets] = useState(() => CURATED_HERO_PINS);
  const [uploadedAssets, setUploadedAssets] = useState([]);
  const [brokenAssetIds, setBrokenAssetIds] = useState(() => new Set());
  const [sourcesStatus, setSourcesStatus] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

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

  const [savedSnapshots, setSavedSnapshots] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SNAPSHOTS_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch {
      // Ignore
    }
    return {};
  });

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All Vault');
  const [activeAspectRatio, setActiveAspectRatio] = useState('All Ratios');
  const [sortBy, setSortBy] = useState('featured');
  const [activeColorFilter, setActiveColorFilter] = useState(null);

  const [batchQueueIds, setBatchQueueIds] = useState(() => new Set());
  const [selectedAssetId, setSelectedAssetId] = useState(null);
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadInitialTab, setUploadInitialTab] = useState('local');
  const [toasts, setToasts] = useState([]);

  const searchInputRef = useRef(null);
  const activeRequestIdRef = useRef(0);
  const seenMediaKeysRef = useRef(new Set());

  // Sync theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  // Persist boards & saved asset snapshots
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BOARDS_KEY, JSON.stringify(boards));
    } catch {
      // Ignore
    }
  }, [boards]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SNAPSHOTS_KEY, JSON.stringify(savedSnapshots));
    } catch {
      // Ignore
    }
  }, [savedSnapshots]);

  // Debounce search query by 400ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch page 1 whenever debouncedQuery changes:
  // - On startup (empty query): keep 16 curated hero pins at top and append live results below
  // - On keyword search: show luxury Sumi shimmer skeletons while fetching, then swap in results
  useEffect(() => {
    const reqId = ++activeRequestIdRef.current;
    const isInitialHome = !debouncedQuery;

    // Reset persistent deduplication keys whenever query changes
    seenMediaKeysRef.current = new Set();

    setIsLoading(true);
    setPage(1);
    setHasMore(true);

    if (isInitialHome) {
      const initialUnique = deduplicateAssets(
        CURATED_HERO_PINS,
        seenMediaKeysRef.current
      );
      setAssets(interleaveDiverseFeed(initialUnique));
    } else {
      setAssets([]);
    }

    searchAllSources(debouncedQuery, 1)
      .then(({ items, sourcesStatus: status }) => {
        if (reqId !== activeRequestIdRef.current) return;

        if (isInitialHome) {
          const liveUnique = deduplicateAssets(items, seenMediaKeysRef.current);
          const diverseLive = interleaveDiverseFeed(liveUnique);
          setAssets((prev) => [...prev, ...diverseLive]);
        } else {
          const matchedItems = items.length > 0 ? items : getFallbackAssets(debouncedQuery);
          const uniqueSearch = deduplicateAssets(
            matchedItems,
            seenMediaKeysRef.current
          );
          setAssets(interleaveDiverseFeed(uniqueSearch));
        }
        setSourcesStatus(status);
        setHasMore(items.length > 0);
      })
      .catch((err) => {
        if (reqId !== activeRequestIdRef.current) return;
        console.warn('[OtakuVault] Feed refresh failed:', err);
        const fallbackList = isInitialHome
          ? CURATED_HERO_PINS
          : getFallbackAssets(debouncedQuery);
        const fallbackUnique = deduplicateAssets(
          fallbackList,
          seenMediaKeysRef.current
        );
        setAssets(interleaveDiverseFeed(fallbackUnique));
      })
      .finally(() => {
        if (reqId === activeRequestIdRef.current) {
          setIsLoading(false);
        }
      });
  }, [debouncedQuery]);

  // Global keyboard shortcut '/' focuses search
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

  const pushToast = useCallback((message, subtext = '') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, subtext }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const handleLoadMore = useCallback(async () => {
    if (isLoading || isLoadingMore || !hasMore) return;
    const nextPage = page + 1;
    const reqId = activeRequestIdRef.current;
    setIsLoadingMore(true);

    try {
      const { items, sourcesStatus: status } = await searchAllSources(
        debouncedQuery,
        nextPage
      );
      if (reqId !== activeRequestIdRef.current) return;

      setPage(nextPage);
      setSourcesStatus(status);
      setAssets((prev) => {
        const uniqueNew = deduplicateAssets(items, seenMediaKeysRef.current);
        const diverseNew = interleaveDiverseFeed(uniqueNew);
        if (items.length === 0 || nextPage >= 25) {
          setHasMore(false);
        }
        return [...prev, ...diverseNew];
      });
    } finally {
      if (reqId === activeRequestIdRef.current) {
        setIsLoadingMore(false);
      }
    }
  }, [isLoading, isLoadingMore, hasMore, page, debouncedQuery]);

  // Combine user uploads + live API feed, excluding broken remote images
  const allLiveAssets = useMemo(() => {
    return [...uploadedAssets, ...assets].filter(
      (a) => !brokenAssetIds.has(a.id)
    );
  }, [uploadedAssets, assets, brokenAssetIds]);

  const savedAssetIds = useMemo(() => {
    const set = new Set();
    boards.forEach((b) => b.assetIds.forEach((id) => set.add(id)));
    return set;
  }, [boards]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    CATEGORIES.forEach((c) => {
      counts[c.id] = 0;
    });
    allLiveAssets.forEach((asset) => {
      counts['All Vault'] = (counts['All Vault'] || 0) + 1;
      counts[asset.category] = (counts[asset.category] || 0) + 1;
    });
    return counts;
  }, [allLiveAssets]);

  const filteredAssets = useMemo(() => {
    const list = allLiveAssets.filter((asset) => {
      if (debouncedQuery && !matchesSearchRelevance(asset, debouncedQuery)) {
        return false;
      }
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
      return true;
    });

    if (sortBy === 'featured') {
      return list;
    }

    return [...list].sort((a, b) => {
      if (sortBy === 'downloads') return (b.downloads || 0) - (a.downloads || 0);
      if (sortBy === 'resolution') {
        return b.width * b.height - a.width * a.height;
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      return 0;
    });
  }, [
    allLiveAssets,
    debouncedQuery,
    activeCategory,
    activeAspectRatio,
    activeColorFilter,
    sortBy,
  ]);

  const selectedAsset = useMemo(() => {
    if (!selectedAssetId) return null;
    return (
      allLiveAssets.find((a) => a.id === selectedAssetId) ||
      savedSnapshots[selectedAssetId] ||
      null
    );
  }, [allLiveAssets, savedSnapshots, selectedAssetId]);

  const rememberSnapshot = useCallback(
    (assetId) => {
      const found =
        allLiveAssets.find((a) => a.id === assetId) || savedSnapshots[assetId];
      if (!found) return;
      const { uploadedBlob, ...serializable } = found;
      setSavedSnapshots((prev) => ({ ...prev, [assetId]: serializable }));
    },
    [allLiveAssets, savedSnapshots]
  );

  const handleMediaError = useCallback((assetId) => {
    setBrokenAssetIds((prev) => {
      if (prev.has(assetId)) return prev;
      const next = new Set(prev);
      next.add(assetId);
      return next;
    });
  }, []);

  const handleUpdatePalette = useCallback((assetId, colors) => {
    setAssets((prev) =>
      prev.map((a) => (a.id === assetId ? { ...a, palette: colors } : a))
    );
  }, []);

  const handleCategoryChange = useCallback(
    (newCategory) => {
      setActiveCategory(newCategory);
      if (
        newCategory !== 'All Vault' &&
        (categoryCounts[newCategory] || 0) < 12 &&
        hasMore &&
        !isLoadingMore &&
        !isLoading
      ) {
        handleLoadMore();
      }
    },
    [categoryCounts, hasMore, isLoadingMore, isLoading, handleLoadMore]
  );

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
      rememberSnapshot(assetId);
      setBoards((prev) =>
        prev.map((b, idx) =>
          idx === 0 && !b.assetIds.includes(assetId)
            ? { ...b, assetIds: [assetId, ...b.assetIds] }
            : b
        )
      );
      pushToast(
        `Saved to "${defaultBoard.name}"`,
        'Manage collections in My Vault'
      );
    }
  };

  const handleToggleAssetInBoard = (boardId, assetId) => {
    rememberSnapshot(assetId);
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
    rememberSnapshot(assetId);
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

  const handleDownloadAsset = async (asset) => {
    try {
      const { filename, method } = await downloadSingleAsset(asset);
      setAssets((prev) =>
        prev.map((item) =>
          item.id === asset.id
            ? { ...item, downloads: (item.downloads || 0) + 1 }
            : item
        )
      );
      pushToast(
        method === 'blob' ? 'Downloaded real file' : 'Opened source download',
        filename
      );
    } catch (err) {
      pushToast('Download failed', err?.message || 'Unable to fetch file');
    }
  };

  const resolveAssetById = (id) =>
    allLiveAssets.find((a) => a.id === id) || savedSnapshots[id];

  const handleExportBoardZip = async (board, onProgress) => {
    const boardAssets = board.assetIds.map(resolveAssetById).filter(Boolean);
    if (boardAssets.length === 0) return;

    const { zipFilename, packagedCount, totalCount } = await exportAssetsAsZip(
      board.name,
      boardAssets,
      onProgress
    );
    pushToast(
      `Exported ${packagedCount}/${totalCount} real files`,
      zipFilename
    );
  };

  const handleExportBatchZip = async (onProgress) => {
    const queueAssets = Array.from(batchQueueIds)
      .map(resolveAssetById)
      .filter(Boolean);
    if (queueAssets.length === 0) return;

    const { zipFilename, packagedCount, totalCount } = await exportAssetsAsZip(
      'Batch_Selection',
      queueAssets,
      onProgress
    );
    pushToast(
      `Exported Batch ZIP (${packagedCount}/${totalCount} files)`,
      zipFilename
    );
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
    setUploadedAssets((prev) => [newAsset, ...prev]);
    setActiveCategory('All Vault');
    pushToast('Published to OtakuVault', newAsset.title);
  };

  const handleImportPinterestPins = ({ boardName, pins }, createBoard) => {
    if (!pins || pins.length === 0) return;

    setUploadedAssets((prev) => {
      const seen = new Set(prev.map((a) => a.id));
      const fresh = pins.filter((p) => !seen.has(p.id));
      return [...fresh, ...prev];
    });

    setSavedSnapshots((prev) => {
      const next = { ...prev };
      pins.forEach((p) => {
        next[p.id] = p;
      });
      return next;
    });

    if (createBoard) {
      const newBoard = {
        id: `board-pin-${Date.now()}`,
        name: boardName || 'Pinterest Import',
        description: `Imported ${pins.length} public Pinterest pins.`,
        assetIds: pins.map((p) => p.id),
      };
      setBoards((prev) => [newBoard, ...prev]);
    }

    setActiveCategory('All Vault');
    pushToast(
      `Imported ${pins.length} Pinterest pins`,
      createBoard ? `Saved to board "${boardName}"` : 'Added to live gallery'
    );
  };

  return (
    <div id="top" className="min-h-screen relative flex flex-col">
      {/* Subtle fixed paper-grain overlay */}
      <div className="paper-grain-overlay" aria-hidden="true" />

      {/* Top Editorial Navigation */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectSuggestion={(title) => {
          setSearchQuery(title);
          setDebouncedQuery(title);
        }}
        activeColorHex={activeColorFilter?.hex || null}
        onColorSelect={handleColorSelect}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenUpload={() => {
          setUploadInitialTab('local');
          setIsUploadOpen(true);
        }}
        onOpenPinterest={() => {
          setUploadInitialTab('pinterest');
          setIsUploadOpen(true);
        }}
        onOpenVault={() => setIsVaultOpen(true)}
        totalSavedCount={savedAssetIds.size}
        batchQueueCount={batchQueueIds.size}
        onExportBatchQueue={() => handleExportBatchZip()}
        searchInputRef={searchInputRef}
      />

      {/* Sticky Category, Aspect Ratio & Sort Ribbon */}
      <FilterRibbon
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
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
        <div
          className="mb-6 flex flex-col gap-4 border-b pb-5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <span
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.22em]"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <Sparkles size={12} strokeWidth={1.6} />
                  Live Multi-Source Anime Archive
                </span>
                <span className="text-[11px] font-mono opacity-40">•</span>
                <span
                  className="text-[11px] font-mono"
                  style={{ color: 'var(--text-muted)' }}
                >
                  オタク蔵リアルタイム収集
                </span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-none">
                {debouncedQuery
                  ? `Results for "${debouncedQuery}"`
                  : 'Curated 4K Stills, Sakuga & Ink'}
              </h1>
              <p
                className="text-sm mt-2 max-w-2xl"
                style={{ color: 'var(--text-muted)' }}
              >
                Real-time aggregator querying Wallhaven, Sakugabooru, Nekosia,
                Safebooru, and Jikan v4 for original 4K wallpapers, MP4 sakuga
                cuts, transparent renders, and manga key visuals.
              </p>
            </div>

            {/* Active Source Health Indicators */}
            {sourcesStatus.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {sourcesStatus.map((src) => (
                  <span
                    key={src.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: src.ok ? 'var(--text-secondary)' : 'var(--text-muted)',
                    }}
                    title={
                      src.ok
                        ? `${src.name}: ${src.count} items loaded`
                        : `${src.name}: ${src.error}`
                    }
                  >
                    <Radio
                      size={10}
                      className={src.ok ? 'text-emerald-400' : 'text-amber-500/60'}
                    />
                    <span>{src.name}</span>
                    <span className="opacity-65">({src.count})</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Visual Series Explore Chips & Active Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              <span
                className="text-[11px] font-mono mr-0.5 shrink-0"
                style={{ color: 'var(--text-muted)' }}
              >
                Explore:
              </span>
              {VISUAL_SERIES_CHIPS.map((chip) => {
                const isCurrent =
                  debouncedQuery.toLowerCase() === chip.label.toLowerCase();
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      const next = isCurrent ? '' : chip.label;
                      setSearchQuery(next);
                      setDebouncedQuery(next);
                    }}
                    className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-all duration-200 ${
                      isCurrent
                        ? 'ring-2 ring-[#D4AF37] ring-offset-1 ring-offset-[#0E0F12]'
                        : 'hover:border-[#D4AF37]/60'
                    }`}
                    style={
                      isCurrent
                        ? {
                            backgroundColor: 'var(--accent-glow)',
                            borderColor: 'var(--accent-primary)',
                            color: 'var(--accent-primary)',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <img
                      src={chip.thumb}
                      alt={chip.label}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover border border-white/20 shrink-0"
                    />
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeColorFilter && (
                <button
                  type="button"
                  onClick={() => setActiveColorFilter(null)}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono border transition-colors hover:border-[#D4AF37]"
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
              {(searchQuery ||
                activeCategory !== 'All Vault' ||
                activeAspectRatio !== 'All Ratios' ||
                activeColorFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All Vault');
                    setActiveAspectRatio('All Ratios');
                    setActiveColorFilter(null);
                  }}
                  className="px-3 py-1 rounded-full text-xs font-mono border hover:border-[#D4AF37]"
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
        </div>

        {/* Responsive Variable-Aspect Masonry Gallery */}
        <MasonryGrid
          assets={filteredAssets}
          isLoading={isLoading}
          isLoadingMore={isLoadingMore}
          hasMore={hasMore}
          onLoadMore={handleLoadMore}
          savedAssetIds={savedAssetIds}
          batchQueueIds={batchQueueIds}
          onToggleSave={handleToggleSave}
          onToggleBatch={handleToggleBatch}
          onQuickDownload={handleDownloadAsset}
          onSelectAsset={(asset) => setSelectedAssetId(asset.id)}
          onColorSelect={handleColorSelect}
          onMediaError={handleMediaError}
        />
      </div>

      {/* Light-Table Asset Inspector Modal */}
      {selectedAsset && (
        <AssetModal
          asset={selectedAsset}
          allAssets={allLiveAssets}
          boards={boards}
          onClose={() => setSelectedAssetId(null)}
          onDownload={handleDownloadAsset}
          onToggleAssetInBoard={handleToggleAssetInBoard}
          onSelectAsset={(asset) => setSelectedAssetId(asset.id)}
          onUpdatePalette={handleUpdatePalette}
        />
      )}

      {/* Personal Vault Boards & Batch ZIP Drawer */}
      <VaultDrawer
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        boards={boards}
        allAssets={allLiveAssets}
        savedSnapshots={savedSnapshots}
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

      {/* Quick Upload & Pinterest Importer Modal */}
      <UploadModal
        isOpen={isUploadOpen}
        initialTab={uploadInitialTab}
        onClose={() => setIsUploadOpen(false)}
        onAddAsset={handleAddUploadedAsset}
        onImportPinterestPins={handleImportPinterestPins}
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
