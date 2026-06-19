import { useEffect } from "react";
import { usePlayer } from "@/audio/store";
import { useEngineSync } from "@/audio/useEngineSync";
import Playlist from "@/components/Playlist";
import Waveform from "@/components/Waveform";
import Transport from "@/components/Transport";
import PitchSpeed from "@/components/PitchSpeed";
import ABLoop from "@/components/ABLoop";
import Markers from "@/components/Markers";

export default function Home() {
  useEngineSync();
  const loadTracks = usePlayer((s) => s.loadTracks);

  useEffect(() => {
    void loadTracks();
  }, [loadTracks]);

  return (
    <div className="relative min-h-screen w-full">
      <header className="mx-auto max-w-6xl px-4 pt-8 pb-4 text-center">
        <h1 className="font-kai text-4xl gold-text tracking-[0.3em] sm:text-5xl">梨园雅韵</h1>
        <p className="mt-2 font-song text-sm tracking-[0.2em] text-parchment-dim">
          戏曲伴奏播放器 · 调门升降 · 板式打点 · AB 循环
        </p>
        <div className="cloud-divider mx-auto mt-3 max-w-md" />
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 pb-10 lg:grid-cols-[300px_1fr]">
        <section className="panel h-[460px] lg:h-auto">
          <Playlist />
        </section>
        <section className="flex flex-col gap-4">
          <div className="panel">
            <Waveform />
          </div>
          <div className="panel">
            <Transport />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="panel">
              <PitchSpeed />
            </div>
            <div className="panel">
              <ABLoop />
            </div>
          </div>
          <div className="panel">
            <Markers />
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-center font-song text-[10px] tracking-widest text-parchment-dim">
        纯前端 · Web Audio API · 断网可用 · 伴奏留存于本机
      </footer>
    </div>
  );
}
