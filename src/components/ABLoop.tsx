import { MapPin, Repeat, Trash2 } from "lucide-react";
import { usePlayer } from "@/audio/store";
import { cn, formatTime } from "@/lib/utils";

export default function ABLoop() {
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const abStart = usePlayer((s) => s.abStart);
  const abEnd = usePlayer((s) => s.abEnd);
  const abEnabled = usePlayer((s) => s.abEnabled);
  const setABPoint = usePlayer((s) => s.setABPoint);
  const setAB = usePlayer((s) => s.setAB);
  const toggleAB = usePlayer((s) => s.toggleAB);

  const valid = abEnabled && abEnd > abStart;
  const disabled = !duration;

  const setA = () => setABPoint("a", currentTime);
  const setB = () => setABPoint("b", currentTime);
  const clear = () => {
    setAB(0, 0);
    toggleAB(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-2">
        <span className="seal flex h-7 w-7 items-center justify-center rounded font-kai text-sm">A</span>
        <span className="font-song text-sm tabular-nums gold-text">{formatTime(abStart)}</span>
        <button onClick={setA} className="btn-mini" disabled={disabled}>
          <MapPin size={12} /> 设 A
        </button>
      </div>
      <div className="flex items-center gap-2">
        <span className="seal flex h-7 w-7 items-center justify-center rounded font-kai text-sm">B</span>
        <span className="font-song text-sm tabular-nums gold-text">{formatTime(abEnd)}</span>
        <button onClick={setB} className="btn-mini" disabled={disabled}>
          <MapPin size={12} /> 设 B
        </button>
      </div>
      <button
        onClick={() => toggleAB()}
        className={cn("btn-mini", valid && "border-vermilion/60 text-vermilion-light")}
        disabled={disabled || !(abEnd > abStart)}
      >
        <Repeat size={12} /> {abEnabled ? "循环中" : "开循环"}
      </button>
      <button onClick={clear} className="btn-mini" disabled={disabled}>
        <Trash2 size={12} /> 清除
      </button>
    </div>
  );
}
