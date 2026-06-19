import { useState } from "react";
import { Bookmark, Play, Trash2 } from "lucide-react";
import { usePlayer } from "@/audio/store";
import { engine } from "@/audio/AudioEngine";
import { BANSHI_OPTIONS } from "@/audio/types";
import { formatTime, uid } from "@/lib/utils";

export default function Markers() {
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const markers = usePlayer((s) => s.markers);
  const currentTrackId = usePlayer((s) => s.currentTrackId);
  const addMarker = usePlayer((s) => s.addMarker);
  const removeMarker = usePlayer((s) => s.removeMarker);

  const [banshi, setBanshi] = useState<string>(BANSHI_OPTIONS[0]);

  const onAdd = async () => {
    if (!currentTrackId || !duration) return;
    await addMarker({
      id: uid(),
      trackId: currentTrackId,
      time: currentTime,
      banshi,
      label: banshi,
    });
  };

  const onJump = (t: number) => engine.seek(t);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="label">板式</span>
        <select
          value={banshi}
          onChange={(e) => setBanshi(e.target.value)}
          className="h-8 rounded border border-gold/30 bg-ink-700 px-2 font-song text-sm text-parchment outline-none focus:border-gold/60"
        >
          {BANSHI_OPTIONS.map((b) => (
            <option key={b} value={b} style={{ background: "#1c1813", color: "#e8dcc0" }}>
              {b}
            </option>
          ))}
        </select>
        <button onClick={onAdd} className="btn-mini" disabled={!currentTrackId || !duration}>
          <Bookmark size={12} /> 打点
        </button>
        <span className="ml-auto font-song text-xs text-parchment-dim tabular-nums">
          当前 {formatTime(currentTime)}
        </span>
      </div>
      <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
        {markers.length === 0 && (
          <div className="py-4 text-center font-song text-xs text-parchment-dim">
            尚无板式节点 · 播放时点击打点标记导板、回龙、原板等段落起始
          </div>
        )}
        {markers.map((m) => (
          <div
            key={m.id}
            className="flex items-center gap-2 rounded border border-gold/15 bg-ink-800/40 px-2 py-1.5"
          >
            <span className="chip font-kai">{m.banshi}</span>
            <span className="font-song text-xs tabular-nums text-parchment-muted">
              {formatTime(m.time)}
            </span>
            <div className="ml-auto flex items-center gap-1">
              <button onClick={() => onJump(m.time)} className="btn-gold h-7 w-7" aria-label="跳转">
                <Play size={13} />
              </button>
              <button onClick={() => removeMarker(m.id)} className="btn-gold h-7 w-7" aria-label="删除">
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
