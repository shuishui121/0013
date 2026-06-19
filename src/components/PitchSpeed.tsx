import { Minus, Plus, RotateCcw } from "lucide-react";
import { usePlayer } from "@/audio/store";
import { PITCH_MAX, PITCH_MIN, PITCH_STEP, TEMPO_MAX, TEMPO_MIN } from "@/audio/types";

export default function PitchSpeed() {
  const pitch = usePlayer((s) => s.pitch);
  const tempo = usePlayer((s) => s.tempo);
  const volume = usePlayer((s) => s.volume);
  const setPitch = usePlayer((s) => s.setPitch);
  const setTempo = usePlayer((s) => s.setTempo);
  const setVolume = usePlayer((s) => s.setVolume);

  const cents = Math.round(pitch * 100);
  const pitchLabel = pitch >= 0 ? `+${pitch.toFixed(2)}` : pitch.toFixed(2);

  const stepPitch = (delta: number) => {
    const next = Math.max(PITCH_MIN, Math.min(PITCH_MAX, pitch + delta));
    setPitch(Number(next.toFixed(2)));
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="label">调门 · 半音</span>
            <button onClick={() => setPitch(0)} className="btn-mini">
              <RotateCcw size={12} /> 归零
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => stepPitch(-PITCH_STEP)} className="btn-gold" aria-label="降调五音分">
              <Minus size={16} />
            </button>
            <input
              type="range"
              className="gold-range flex-1"
              min={PITCH_MIN}
              max={PITCH_MAX}
              step={PITCH_STEP}
              value={pitch}
              onChange={(e) => setPitch(Number(e.target.value))}
            />
            <button onClick={() => stepPitch(PITCH_STEP)} className="btn-gold" aria-label="升调五音分">
              <Plus size={16} />
            </button>
          </div>
          <div className="flex items-baseline justify-between font-song">
            <span className="gold-text text-lg tabular-nums">{pitchLabel}</span>
            <span className="text-xs text-parchment-dim tabular-nums">{cents} 音分</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="label">速度 · 倍速</span>
            <button onClick={() => setTempo(1)} className="btn-mini">
              <RotateCcw size={12} /> 原速
            </button>
          </div>
          <input
            type="range"
            className="gold-range w-full"
            min={TEMPO_MIN}
            max={TEMPO_MAX}
            step={0.05}
            value={tempo}
            onChange={(e) => setTempo(Number(e.target.value))}
          />
          <div className="flex items-baseline justify-between font-song">
            <span className="gold-text text-lg tabular-nums">{tempo.toFixed(2)}×</span>
            <span className="text-xs text-parchment-dim">
              {tempo < 1 ? "慢板" : tempo > 1 ? "紧板" : "原板"}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <span className="label">音量</span>
        <input
          type="range"
          className="gold-range w-full"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
