/**
 * OtakuVault Taxonomy & Starter Board Definitions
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
  { id: 'downloads', label: 'Most Popular' },
  { id: 'resolution', label: 'Highest Resolution' },
  { id: 'newest', label: 'Newest Drops' },
];

export const QUICK_SEARCH_PRESETS = [
  'Frieren',
  'Demon Slayer',
  'Cyberpunk',
  'Violet Evergarden',
  'Ghibli',
  'Jujutsu Kaisen',
  'Evangelion',
];

export const INITIAL_BOARDS = [
  {
    id: 'board-shinkai',
    name: 'Shinkai Skyscapes',
    description:
      'Luminous twilight horizons, atmospheric clouds, and anime scenery.',
    assetIds: [],
  },
  {
    id: 'board-sakuga',
    name: 'AMV Sakuga Cuts',
    description:
      'High-impact key animation cuts, MP4/WebM sequences, and GIF loops.',
    assetIds: [],
  },
  {
    id: 'board-minimal-dark',
    name: 'Minimalist Dark Wallpapers',
    description:
      'Deep Sumi-ink stills, monochrome manga covers, and transparent renders.',
    assetIds: [],
  },
];
