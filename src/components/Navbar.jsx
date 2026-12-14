import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  X,
  Upload,
  Bookmark,
  Sun,
  Moon,
  PackageCheck,
  Link2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { COLOR_VIBE_SWATCHES } from '../utils/colorMatcher';
import { CURATED_HERO_PINS } from '../data/curatedHeroPins';

const ANILIST_AUTOCOMPLETE_QUERY = `
query ($search: String) {
  Page(page: 1, perPage: 5) {
    media(search: $search, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
      id
      title {
        romaji
        english
      }
      coverImage {
        medium
      }
      studios(isMain: true) {
        nodes {
          name
        }
      }
      seasonYear
    }
  }
}
`;

export default function Navbar({
  searchQuery,
  onSearchChange,
  onSelectSuggestion,
  activeColorHex,
  onColorSelect,
  theme,
  onToggleTheme,
  onOpenUpload,
  onOpenPinterest,
  onOpenVault,
  totalSavedCount,
  batchQueueCount,
  onExportBatchQueue,
  searchInputRef,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchWrapperRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced AniList GraphQL autocomplete
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setIsSuggesting(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSuggesting(true);
      try {
        const res = await fetch('https://graphql.anilist.co', {
          method: 'POST',
          signal: AbortSignal.timeout(4500),
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            query: ANILIST_AUTOCOMPLETE_QUERY,
            variables: { search: q },
          }),
        });
        if (!res.ok) throw new Error('Autocomplete failed');
        const json = await res.json();
        const remote = json?.data?.Page?.media || [];
        if (!cancelled) {
          if (remote.length > 0) {
            setSuggestions(remote);
          } else {
            // Instant prefix match against curated showcase series for partial words
            const lowerQ = q.toLowerCase();
            const seenSeries = new Set();
            const localMatches = [];
            for (const pin of CURATED_HERO_PINS) {
              if (
                pin.series.toLowerCase().includes(lowerQ) &&
                !seenSeries.has(pin.series)
              ) {
                seenSeries.add(pin.series);
                localMatches.push({
                  id: pin.id,
                  title: { english: pin.series, romaji: pin.series },
                  coverImage: { medium: pin.thumbUrl },
                  studios: { nodes: [{ name: pin.studio }] },
                  seasonYear: null,
                });
              }
              if (localMatches.length >= 5) break;
            }
            setSuggestions(localMatches);
          }
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setIsSuggesting(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const handleChooseSuggestion = (media) => {
    const chosenTitle = media.title?.english || media.title?.romaji || '';
    setIsDropdownOpen(false);
    if (onSelectSuggestion) {
      onSelectSuggestion(chosenTitle);
    } else {
      onSearchChange(chosenTitle);
    }
  };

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
          <div
            className="relative w-10 h-10 flex items-center justify-center rounded-xl border transition-all duration-300 group-hover:border-[#D4AF37]/60"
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

        {/* Smart Search + Instant AniList Autocomplete + Color-Vibe Swatches */}
        <div className="flex-1 max-w-2xl flex items-center gap-2.5">
          <div ref={searchWrapperRef} className="relative flex-1">
            <div
              className="relative flex items-center rounded-full border transition-all duration-200 focus-within:border-[#D4AF37]/70"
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
                onFocus={() => setIsDropdownOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsDropdownOpen(false);
                  if (e.key === 'Enter') setIsDropdownOpen(false);
                }}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setIsDropdownOpen(true);
                }}
                placeholder="Search series, studio (Ufotable, KyoAni), character, 4K..."
                aria-label="Search OtakuVault assets"
                className="w-full bg-transparent px-3 py-2 text-sm focus:outline-none placeholder:text-[#8E939E]"
                style={{ color: 'var(--text-primary)' }}
              />
              {isSuggesting && (
                <Loader2
                  size={13}
                  className="animate-spin mr-2 shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                />
              )}
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    setSuggestions([]);
                    setIsDropdownOpen(false);
                  }}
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

            {/* Instant Glassmorphic Search Autocomplete Dropdown */}
            {isDropdownOpen &&
              searchQuery.trim().length >= 2 &&
              suggestions.length > 0 && (
                <div
                  className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border shadow-glass overflow-hidden py-1.5"
                  style={{
                    backgroundColor: 'var(--bg-glass)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div
                    className="px-3.5 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider border-b"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles
                        size={10}
                        style={{ color: 'var(--accent-primary)' }}
                      />
                      Instant Series Match
                    </span>
                    <span>AniList</span>
                  </div>

                  {suggestions.map((media) => {
                    const primaryTitle =
                      media.title?.english || media.title?.romaji;
                    const subTitle =
                      media.title?.english &&
                      media.title?.romaji &&
                      media.title.english !== media.title.romaji
                        ? media.title.romaji
                        : null;
                    const studioName = media.studios?.nodes?.[0]?.name;

                    return (
                      <button
                        key={media.id}
                        type="button"
                        onClick={() => handleChooseSuggestion(media)}
                        className="w-full px-3.5 py-2 flex items-center gap-3 text-left transition-colors hover:bg-[#D4AF37]/10"
                      >
                        <img
                          src={media.coverImage?.medium}
                          alt={primaryTitle}
                          className="w-8 h-11 rounded-md object-cover shrink-0 border border-white/10"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">
                            {primaryTitle}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] truncate">
                            {studioName && (
                              <span
                                className="font-mono text-[10px] px-1.5 py-0.2 rounded"
                                style={{
                                  backgroundColor: 'var(--accent-glow)',
                                  color: 'var(--accent-primary)',
                                }}
                              >
                                {studioName}
                              </span>
                            )}
                            {media.seasonYear && (
                              <span
                                className="font-mono text-[10px]"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {media.seasonYear}
                              </span>
                            )}
                            {subTitle && (
                              <span
                                className="truncate text-[10px]"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {subTitle}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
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

          <button
            type="button"
            onClick={onOpenPinterest}
            title="Import public Pinterest board pins"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border transition-all duration-200 hover:border-[#D4AF37]/60"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Link2
              size={14}
              strokeWidth={1.5}
              style={{ color: 'var(--accent-primary)' }}
            />
            <span className="hidden lg:inline">Pinterest</span>
          </button>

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
            <span className="hidden md:inline">Submit</span>
          </button>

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
