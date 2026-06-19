import { useRef, useState } from "react";
import { Music, Pencil, Trash2, Upload } from "lucide-react";
import { usePlayer } from "@/audio/store";
import { engine } from "@/audio/AudioEngine";
import type { TrackRecord } from "@/audio/types";
import { cn, formatTime, uid } from "@/lib/utils";
import PromptModal from "./PromptModal";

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

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameId, setRenameId] = useState<string>("");
  const [renameValue, setRenameValue] = useState("");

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

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="label">曲 目</span>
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
            <p className="font-song text-xs text-parchment-dim">尚无曲目 · 点击「导入」上传本地伴奏</p>
          </div>
        )}
        {tracks.map((t, i) => {
          const active = t.id === currentTrackId;
          const pitchTxt = t.pitch ? `${t.pitch > 0 ? "+" : ""}${t.pitch.toFixed(2)}` : "原调";
          return (
            <div
              key={t.id}
              className={cn(
                "group flex cursor-pointer items-center gap-2 rounded border px-2 py-2 transition",
                active
                  ? "border-gold/60 bg-gold/10 shadow-gold-glow"
                  : "border-gold/15 bg-ink-800/40 hover:border-gold/35 hover:bg-ink-700/50",
              )}
              onClick={() => selectTrack(t.id)}
            >
              <span className={cn("w-5 text-center font-song text-xs", active ? "gold-text" : "text-parchment-dim")}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <div className={cn("truncate font-song text-sm", active ? "gold-text" : "text-parchment")}>
                  {t.name}
                </div>
                <div className="font-song text-[10px] tabular-nums text-parchment-dim">
                  {formatTime(t.duration)} · {formatSize(t.size)} · {pitchTxt}
                  {t.tempo !== 1 ? ` · ${t.tempo.toFixed(2)}×` : ""}
                </div>
              </div>
              <div
                className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100"
                onClick={(e) => e.stopPropagation()}
              >
                <button onClick={() => openRename(t.id, t.name)} className="btn-gold h-7 w-7" aria-label="重命名">
                  <Pencil size={12} />
                </button>
                <button onClick={() => removeTrack(t.id)} className="btn-gold h-7 w-7" aria-label="删除">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {loading && <div className="font-song text-xs text-gold-dark">解码中…</div>}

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
    </div>
  );
}
