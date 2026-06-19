import { useEffect, useMemo, useRef } from "react";
import { usePlayer } from "@/audio/store";
import { engine } from "@/audio/AudioEngine";
import { resamplePeaksForPitch } from "@/audio/peaks";

export default function Waveform() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const peaks = usePlayer((s) => s.currentPeaks);
  const pitch = usePlayer((s) => s.pitch);
  const duration = usePlayer((s) => s.duration);
  const markers = usePlayer((s) => s.markers);
  const abStart = usePlayer((s) => s.abStart);
  const abEnd = usePlayer((s) => s.abEnd);
  const abEnabled = usePlayer((s) => s.abEnabled);
  const currentTrackId = usePlayer((s) => s.currentTrackId);
  const tracks = usePlayer((s) => s.tracks);

  const mergePoints = useMemo(() => {
    if (!currentTrackId) return undefined;
    const t = tracks.find((x) => x.id === currentTrackId);
    return t?.mergePoints;
  }, [currentTrackId, tracks]);

  const ref = useRef({ peaks, pitch, duration, markers, abStart, abEnd, abEnabled, mergePoints });
  ref.current = { peaks, pitch, duration, markers, abStart, abEnd, abEnabled, mergePoints };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) {
        raf = requestAnimationFrame(draw);
        return;
      }
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const st = ref.current;
      const mid = h / 2;

      if (st.abEnabled && st.abEnd > st.abStart && st.duration) {
        const x1 = (st.abStart / st.duration) * w;
        const x2 = (st.abEnd / st.duration) * w;
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "rgba(178,58,46,0.24)");
        grad.addColorStop(1, "rgba(155,45,32,0.08)");
        ctx.fillStyle = grad;
        ctx.fillRect(x1, 0, Math.max(1, x2 - x1), h);
      }

      ctx.strokeStyle = "rgba(197,160,89,0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, mid + 0.5);
      ctx.lineTo(w, mid + 0.5);
      ctx.stroke();

      if (st.peaks && st.peaks.length) {
        const ratio = Math.pow(2, st.pitch / 12);
        const samples = resamplePeaksForPitch(st.peaks, ratio, w);
        const amp = h * 0.46;
        ctx.strokeStyle = "rgba(212,175,55,0.85)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x < samples.length; x++) {
          const v = Math.max(0.6, samples[x] * amp);
          ctx.moveTo(x + 0.5, mid - v);
          ctx.lineTo(x + 0.5, mid + v);
        }
        ctx.stroke();
        ctx.strokeStyle = "rgba(240,217,138,0.4)";
        ctx.beginPath();
        for (let x = 0; x < samples.length; x++) {
          const v = Math.max(0.6, samples[x] * amp);
          ctx.moveTo(x + 0.5, mid - v);
          ctx.lineTo(x + 0.5, mid - v + 1.5);
        }
        ctx.stroke();
      }

      if (st.duration && st.markers.length) {
        st.markers.forEach((m) => {
          const x = (m.time / st.duration) * w;
          ctx.strokeStyle = "rgba(212,175,55,0.55)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(Math.round(x) + 0.5, 0);
          ctx.lineTo(Math.round(x) + 0.5, h);
          ctx.stroke();
          ctx.fillStyle = "#d4af37";
          ctx.beginPath();
          ctx.arc(x, 6, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      if (st.duration && st.mergePoints && st.mergePoints.length) {
        st.mergePoints.forEach((mp) => {
          const x = (mp / st.duration) * w;
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = "rgba(99,200,180,0.85)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(Math.round(x) + 0.5, 4);
          ctx.lineTo(Math.round(x) + 0.5, h - 4);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = "#63c8b4";
          const cx = Math.round(x);
          const cy = 8;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 4);
          ctx.lineTo(cx + 4, cy);
          ctx.lineTo(cx, cy + 4);
          ctx.lineTo(cx - 4, cy);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(30,60,55,0.9)";
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }

      if (st.duration) {
        const t = engine.getCurrentTime();
        const x = (t / st.duration) * w;
        ctx.strokeStyle = "#d4574a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, h);
        ctx.stroke();
        ctx.fillStyle = "#d4574a";
        ctx.beginPath();
        ctx.arc(x, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const seekTo = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !ref.current.duration) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    engine.seek(Math.max(0, Math.min(1, ratio)) * ref.current.duration);
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={(e) => seekTo(e.clientX)}
      className="h-32 w-full cursor-crosshair rounded sm:h-40"
    />
  );
}
