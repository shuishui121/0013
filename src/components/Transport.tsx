import { Pause, Play, SkipBack, SkipForward, Square } from "lucide-react";
import { usePlayer } from "@/audio/store";
import { engine } from "@/audio/AudioEngine";
import { cn, formatTime } from "@/lib/utils";

export default function Transport() {
  const isPlaying = usePlayer((s) => s.isPlaying);
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const tracks = usePlayer((s) => s.tracks);
  const currentTrackId = usePlayer((s) => s.currentTrackId);
  const setPlaying = usePlayer((s) => s.setPlaying);
  const setCurrentTime = usePlayer((s) => s.setCurrentTime);
  const selectTrack = usePlayer((s) => s.selectTrack);

  const toggle = async () => {
    if (!currentTrackId) return;
    await engine.init();
    if (isPlaying) {
      engine.pause();
      setPlaying(false);
    } else {
      engine.play();
      setPlaying(true);
    }
  };

  const stop = () => {
    engine.stop();
    setPlaying(false);
    setCurrentTime(0);
  };

  const go = (delta: number) => {
    if (!tracks.length) return;
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const base = idx < 0 ? 0 : idx;
    const n = tracks[(base + delta + tracks.length) % tracks.length];
    void selectTrack(n.id);
  };

  const onSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    engine.seek(Number(e.target.value));
  };

  const disabled = !currentTrackId;
  const pct = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <button onClick={() => go(-1)} disabled={!tracks.length} className="btn-gold" aria-label="上一曲">
          <SkipBack size={18} />
        </button>
        <button
          onClick={toggle}
          disabled={disabled}
          className={cn("btn-play", disabled && "opacity-40")}
          aria-label={isPlaying ? "暂停" : "播放"}
        >
          {isPlaying ? <Pause size={22} /> : <Play size={22} />}
        </button>
        <button onClick={stop} disabled={disabled} className="btn-gold" aria-label="停止">
          <Square size={18} />
        </button>
        <button onClick={() => go(1)} disabled={!tracks.length} className="btn-gold" aria-label="下一曲">
          <SkipForward size={18} />
        </button>
        <div className="ml-1 font-song text-sm tracking-wider tabular-nums">
          <span className="gold-text">{formatTime(currentTime)}</span>
          <span className="text-parchment-dim"> / {formatTime(duration)}</span>
        </div>
      </div>
      <input
        type="range"
        className="gold-range w-full"
        min={0}
        max={duration || 0}
        step={0.01}
        value={Math.min(currentTime, duration || 0)}
        onChange={onSeek}
        disabled={disabled}
      />
      <div className="flex justify-between text-xs text-parchment-dim font-song">
        <span>板眼刻度</span>
        <span className="tabular-nums">{pct.toFixed(1)} 成</span>
      </div>
    </div>
  );
}
