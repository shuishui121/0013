import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import Modal from "./Modal";
import { usePlayer } from "@/audio/store";
import { PITCH_MAX, PITCH_MIN, PITCH_STEP } from "@/audio/types";

interface Props {
  open: boolean;
  trackIds: string[];
  onClose: () => void;
}

export default function BatchPitchModal({ open, trackIds, onClose }: Props) {
  const tracks = usePlayer((s) => s.tracks);
  const batchSetPitch = usePlayer((s) => s.batchSetPitch);
  const setLoading = usePlayer((s) => s.setLoading);

  const [pitch, setPitch] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setPitch(0);
      setBusy(false);
    }
  }, [open]);

  const preview = useMemo(() => {
    return tracks
      .filter((t) => trackIds.includes(t.id))
      .map((t) => ({
        id: t.id,
        name: t.name,
        oldPitch: t.pitch,
      }));
  }, [tracks, trackIds]);

  const stepPitch = (delta: number) => {
    const next = Math.max(PITCH_MIN, Math.min(PITCH_MAX, pitch + delta));
    setPitch(Number(next.toFixed(2)));
  };

  const handleConfirm = async () => {
    if (busy || trackIds.length === 0) return;
    setBusy(true);
    setLoading(true);
    try {
      await batchSetPitch(trackIds, pitch);
      onClose();
    } finally {
      setBusy(false);
      setLoading(false);
    }
  };

  const cents = Math.round(pitch * 100);
  const pitchLabel = pitch >= 0 ? `+${pitch.toFixed(2)}` : pitch.toFixed(2);

  return (
    <Modal open={open} title={`批量调门 (${trackIds.length} 首)`} onClose={onClose}>
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="label">目标调门 · 半音</span>
            <button onClick={() => setPitch(0)} className="btn-mini">
              <RotateCcw size={12} /> 归零
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => stepPitch(-PITCH_STEP)}
              className="btn-gold"
              aria-label="降调五音分"
              disabled={busy}
            >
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
              disabled={busy}
            />
            <button
              onClick={() => stepPitch(PITCH_STEP)}
              className="btn-gold"
              aria-label="升调五音分"
              disabled={busy}
            >
              <Plus size={16} />
            </button>
          </div>
          <div className="flex items-baseline justify-between font-song">
            <span className="gold-text text-lg tabular-nums">{pitchLabel}</span>
            <span className="text-xs text-parchment-dim tabular-nums">{cents} 音分</span>
          </div>
        </div>

        <div className="space-y-1">
          <span className="label text-xs">效果预览</span>
          <div className="max-h-40 overflow-y-auto rounded border border-gold/20 bg-ink-800/40 p-2 text-xs font-song">
            {preview.length === 0 ? (
              <p className="text-parchment-dim">未选中曲目</p>
            ) : (
              preview.map((p) => {
                const newPitch = pitch;
                const oldTxt = p.oldPitch
                  ? `${p.oldPitch > 0 ? "+" : ""}${p.oldPitch.toFixed(2)}`
                  : "原调";
                const newTxt = newPitch
                  ? `${newPitch > 0 ? "+" : ""}${newPitch.toFixed(2)}`
                  : "原调";
                return (
                  <div key={p.id} className="flex items-center justify-between py-1">
                    <span className="truncate text-parchment">{p.name}</span>
                    <span className="tabular-nums text-parchment-dim">
                      {oldTxt} →{" "}
                      <span className="gold-text">{newTxt}</span>
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn-mini" disabled={busy}>
            取消
          </button>
          <button
            onClick={handleConfirm}
            disabled={busy || trackIds.length === 0}
            className="btn-mini border-gold/60 bg-gold/10 gold-text hover:bg-gold/20 disabled:opacity-40"
          >
            {busy ? "处理中…" : "确认修改"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
