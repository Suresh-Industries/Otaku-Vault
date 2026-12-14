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

export default function VaultDrawer({
  isOpen,
  onClose,
  boards,
  allAssets,
  savedSnapshots,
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
    if (savedSnapshots) {
      Object.values(savedSnapshots).forEach((a) => {
        if (a?.id) map.set(a.id, a);
      });
    }
    allAssets.forEach((a) => map.set(a.id, a));
    return map;
  }, [allAssets, savedSnapshots]);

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
          <motion.div
            key="vault-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm"
          />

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
                    {isBatchTab
                      ? 'Batch queue is empty'
                      : 'This board has no pins yet'}
                  </p>
                  <p
                    className="text-xs max-w-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Hover any anime still or sakuga card in the gallery and
                    click the bookmark or queue icon to save it here.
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
                        className="relative aspect-video w-full overflow-hidden text-left bg-black/40"
                      >
                        <img
                          src={asset.thumbUrl || asset.fullUrl}
                          alt={asset.title}
                          referrerPolicy="no-referrer"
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

                        {movingAssetId === asset.id &&
                          !isBatchTab &&
                          activeBoard && (
                            <div
                              className="pt-1.5 border-t flex flex-wrap gap-1"
                              style={{ borderColor: 'var(--border-hairline)' }}
                            >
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
                    <span>Bundling Real Files + credits.txt ({exportProgress}%)</span>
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
