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
