import { useEffect } from "react";
import { usePlayer } from "./store";
import { engine } from "./AudioEngine";

export function useEngineSync() {
  const currentTrackId = usePlayer((s) => s.currentTrackId);
  const setCurrentPeaks = usePlayer((s) => s.setCurrentPeaks);
  const setDuration = usePlayer((s) => s.setDuration);
  const setCurrentTime = usePlayer((s) => s.setCurrentTime);
  const setPlaying = usePlayer((s) => s.setPlaying);
  const setLoading = usePlayer((s) => s.setLoading);
  const setReady = usePlayer((s) => s.setReady);

  const pitch = usePlayer((s) => s.pitch);
  const tempo = usePlayer((s) => s.tempo);
  const abStart = usePlayer((s) => s.abStart);
  const abEnd = usePlayer((s) => s.abEnd);
  const abEnabled = usePlayer((s) => s.abEnabled);
  const volume = usePlayer((s) => s.volume);

  useEffect(() => {
    let mounted = true;
    engine.onTimeUpdate = (t) => {
      if (mounted) setCurrentTime(t);
    };
    engine.onEnded = () => {
      if (mounted) setPlaying(false);
    };
    void engine.init().then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [setCurrentTime, setPlaying, setReady]);

  useEffect(() => {
    if (!currentTrackId) {
      engine.stop();
      return;
    }
    const track = usePlayer.getState().tracks.find((t) => t.id === currentTrackId);
    if (!track) return;
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        await engine.init();
        const { buffer, peaks } = await engine.decode(track.audioBlob);
        if (cancelled) return;
        engine.loadBuffer(buffer, track.id);
        engine.setVolume(usePlayer.getState().volume);
        setCurrentPeaks(peaks);
        setDuration(buffer.duration);
        setCurrentTime(0);
        setPlaying(false);
      } catch (e) {
        console.error("音频解码失败", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentTrackId, setCurrentPeaks, setDuration, setCurrentTime, setPlaying, setLoading]);

  useEffect(() => {
    engine.setPitch(pitch);
  }, [pitch]);

  useEffect(() => {
    engine.setTempo(tempo);
  }, [tempo]);

  useEffect(() => {
    engine.setAB(abStart, abEnd, abEnabled);
  }, [abStart, abEnd, abEnabled]);

  useEffect(() => {
    engine.setVolume(volume);
  }, [volume]);
}
