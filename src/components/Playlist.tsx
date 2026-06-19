import { useMemo, useRef, useState } from "react";
import {
  CheckSquare,
  Combine,
  Music,
  Pencil,
  SlidersHorizontal,
  Square,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { usePlayer } from "@/audio/store";
import { engine } from "@/audio/AudioEngine";
import type { TrackRecord } from "@/audio/types";
import { cn, formatTime, uid } from "@/lib/utils";
import PromptModal from "./PromptModal";
import BatchPitchModal from "./BatchPitchModal";
import BatchRenameModal from "./BatchRenameModal";
import BatchReportModal from "./BatchReportModal";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const AUDIO_RE = /\.(mp3|wav|ogg|m4a|flac|aac|weba|opus)$/i;

export default function Playlist() {
  const inputRef = useRef<HTMLInputElement>(null);
  const tracks = usePlayer((s) => s.tracks);
  const currentTrackId = usePlayer((s) => s.currentTrackId);
  const loading = usePlayer((s) => s.loading);
  const addTrack = usePlayer((s) => s.addTrack);
  const selectTrack = usePlayer((s) => s.selectTrack);
  const removeTrack = usePlayer((s) => s.removeTrack);
  const renameTrack = usePlayer((s) => s.renameTrack);

  const selectedTrackIds = usePlayer((s) => s.selectedTrackIds);
  const toggleSelectTrack = usePlayer((s) => s.toggleSelectTrack);
  const selectAllTracks = usePlayer((s) => s.selectAllTracks);
  const clearSelection = usePlayer((s) => s.clearSelection);
  const batchMerge = usePlayer((s) => s.batchMerge);
  const setLoading = usePlayer((s) => s.setLoading);
  const batchResult = usePlayer((s) => s.batchResult);
  const setBatchResult = usePlayer((s) => s.setBatchResult);

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameId, setRenameId] = useState<string>("");
  const [renameValue, setRenameValue] = useState("");

  const [pitchOpen, setPitchOpen] = useState(false);
  const [renameBatchOpen, setRenameBatchOpen] = useState(false);
  const [mergeBusy, setMergeBusy] = useState(false);

  const selectedIds = useMemo(() => Array.from(selectedTrackIds), [selectedTrackIds]);
  const hasSelection = selectedIds.length > 0;
  const allSelected = tracks.length > 0 && selectedIds.length === tracks.length;

  const orderedSelectedIds = useMemo(
    () => tracks.filter((t) => selectedTrackIds.has(t.id)).map((t) => t.id),
    [tracks, selectedTrackIds],
  );

  const onUpload = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("audio") && !AUDIO_RE.test(file.name)) continue;
      usePlayer.getState().setLoading(true);
      try {
        await engine.init();
        const { buffer } = await engine.decode(file);
        const track: TrackRecord = {
          id: uid(),
          name: file.name.replace(/\.[^.]+$/, ""),
          duration: buffer.duration,
          sampleRate: buffer.sampleRate,
          channels: buffer.numberOfChannels,
          mimeType: file.type || "audio",
          size: file.size,
          pitch: 0,
          tempo: 1,
          abStart: 0,
          abEnd: 0,
          abEnabled: false,
          createdAt: Date.now(),
          audioBlob: file,
        };
        await addTrack(track);
        await selectTrack(track.id);
      } catch (e) {
        console.error("音频解码失败", e);
      } finally {
        usePlayer.getState().setLoading(false);
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const openRename = (id: string, name: string) => {
    setRenameId(id);
    setRenameValue(name);
    setRenameOpen(true);
  };

  const confirmRename = async (name: string) => {
    await renameTrack(renameId, name);
    setRenameOpen(false);
  };

  const handleRowClick = (e: React.MouseEvent, id: string, index: number) => {
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      e.stopPropagation();
      toggleSelectTrack(id, index, e.shiftKey);
    } else {
      selectTrack(id);
    }
  };

  const handleCheckboxClick = (
    e: React.MouseEvent | React.ChangeEvent,
    id: string,
    index: number,
  ) => {
    e.stopPropagation();
    const isMouseEvent = "shiftKey" in e;
    toggleSelectTrack(id, index, isMouseEvent ? e.shiftKey : false);
  };

  const handleToggleAll = () => {
    if (allSelected) {
      clearSelection();
    } else {
      selectAllTracks();
    }
  };

  const handleMerge = async () => {
    if (orderedSelectedIds.length < 2 || mergeBusy) return;
    setMergeBusy(true);
    setLoading(true);
    try {
      await batchMerge(orderedSelectedIds);
    } finally {
      setMergeBusy(false);
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <button
          onClick={handleToggleAll}
          className="flex items-center gap-2 cursor-pointer"
          title={allSelected ? "取消全选" : "全选"}
        >
          {allSelected ? (
            <CheckSquare size={14} className="gold-text" />
          ) : hasSelection ? (
            <CheckSquare size={14} className="text-gold/50" />
          ) : (
            <Square size={14} className="text-parchment-dim" />
          )}
          <span className="label">曲 目</span>
        </button>
        <button onClick={() => inputRef.current?.click()} className="btn-mini">
          <Upload size={12} /> 导入
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={(e) => onUpload(e.target.files)}
        />
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto pr-1">
        {tracks.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
            <Music size={28} className="text-gold/30" />
            <p className="font-song text-xs text-parchment-dim">
              尚无曲目 · 点击「导入」上传本地伴奏
            </p>
          </div>
        )}
        {tracks.map((t, i) => {
          const active = t.id === currentTrackId;
          const selected = selectedTrackIds.has(t.id);
          const pitchTxt = t.pitch
            ? `${t.pitch > 0 ? "+" : ""}${t.pitch.toFixed(2)}`
            : "原调";
          return (
            <div
              key={t.id}
              className={cn(
                "group flex cursor-pointer items-center gap-2 rounded border px-2 py-2 transition select-none",
                active
                  ? "border-gold/60 bg-gold/10 shadow-gold-glow"
                  : selected
                  ? "border-gold/40 bg-gold/5"
                  : "border-gold/15 bg-ink-800/40 hover:border-gold/35 hover:bg-ink-700/50",
              )}
              onClick={(e) => handleRowClick(e, t.id, i)}
            >
              <label
                className="flex items-center cursor-pointer"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={selected}
                  onChange={(e) => handleCheckboxClick(e, t.id, i)}
                />
                {selected ? (
                  <CheckSquare
                    size={14}
                    className="gold-text cursor-pointer"
                    onClick={(e) => handleCheckboxClick(e, t.id, i)}
                  />
                ) : (
                  <Square
                    size={14}
                    className="text-parchment-dim/50 cursor-pointer opacity-0 group-hover:opacity-100 transition"
                    onClick={(e) => handleCheckboxClick(e, t.id, i)}
                  />
                )}
              </label>
              <span
                className={cn(
                  "w-5 text-center font-song text-xs flex-shrink-0",
                  active ? "gold-text" : "text-parchment-dim",
                )}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <div
                  className={cn(
                    "truncate font-song text-sm",
                    active ? "gold-text" : "text-parchment",
                  )}
                >
                  {t.name}
                </div>
                <div className="font-song text-[10px] tabular-nums text-parchment-dim">
                  {formatTime(t.duration)} · {formatSize(t.size)} · {pitchTxt}
                  {t.tempo !== 1 ? ` · ${t.tempo.toFixed(2)}×` : ""}
                  {t.mergePoints?.length ? " · 合集" : ""}
                </div>
              </div>
              <div
                className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => openRename(t.id, t.name)}
                  className="btn-gold h-7 w-7"
                  aria-label="重命名"
                >
                  <Pencil size={12} />
                </button>
                <button
                  onClick={() => removeTrack(t.id)}
                  className="btn-gold h-7 w-7"
                  aria-label="删除"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {loading && <div className="font-song text-xs text-gold-dark">处理中…</div>}

      {hasSelection && (
        <div className="rounded border border-gold/30 bg-gold/5 p-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-song text-xs gold-text tabular-nums">
              已选 {selectedIds.length} / {tracks.length} 首
            </span>
            <button
              onClick={clearSelection}
              className="btn-mini h-6 px-2 text-[10px]"
              title="取消选择"
            >
              <X size={10} /> 清除
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setPitchOpen(true)}
              disabled={selectedIds.length === 0}
              className="btn-mini flex items-center justify-center gap-1 text-[11px] disabled:opacity-40"
              title="批量调整调门"
            >
              <SlidersHorizontal size={12} /> 调门
            </button>
            <button
              onClick={() => setRenameBatchOpen(true)}
              disabled={selectedIds.length === 0}
              className="btn-mini flex items-center justify-center gap-1 text-[11px] disabled:opacity-40"
              title="批量重命名"
            >
              <Pencil size={12} /> 重命名
            </button>
            <button
              onClick={handleMerge}
              disabled={orderedSelectedIds.length < 2 || mergeBusy}
              className="btn-mini border-gold/60 bg-gold/10 gold-text hover:bg-gold/20 flex items-center justify-center gap-1 text-[11px] disabled:opacity-40"
              title="按顺序合并为新合集（至少2首）"
            >
              <Combine size={12} />
              {mergeBusy ? "合并中" : "合并"}
            </button>
          </div>
        </div>
      )}

      <PromptModal
        open={renameOpen}
        title="为曲目命名"
        defaultValue={renameValue}
        placeholder="请输入曲目名称"
        confirmText="保存"
        cancelText="取消"
        onConfirm={confirmRename}
        onCancel={() => setRenameOpen(false)}
      />

      <BatchPitchModal
        open={pitchOpen}
        trackIds={selectedIds}
        onClose={() => setPitchOpen(false)}
      />

      <BatchRenameModal
        open={renameBatchOpen}
        trackIds={selectedIds}
        onClose={() => setRenameBatchOpen(false)}
      />

      <BatchReportModal
        open={!!batchResult}
        result={batchResult}
        onClose={() => setBatchResult(null)}
      />
    </div>
  );
}
