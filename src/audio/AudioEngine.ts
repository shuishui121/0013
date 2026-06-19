import { SoundTouchNode } from "@soundtouchjs/audio-worklet";
import processorUrl from "@soundtouchjs/audio-worklet/processor?url";
import { computePeaks } from "./peaks";
import { PEAK_BUCKETS } from "./types";

export interface Decoded {
  buffer: AudioBuffer;
  peaks: Float32Array;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private stNode: SoundTouchNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;
  private registered = false;

  private playing = false;
  private startTime = 0;
  private startOffset = 0;
  private currentTime = 0;
  private rafId = 0;

  pitch = 0;
  tempo = 1;
  abStart = 0;
  abEnd = 0;
  abEnabled = false;
  duration = 0;
  loadedTrackId: string | null = null;

  onTimeUpdate: ((t: number) => void) | null = null;
  onEnded: (() => void) | null = null;

  get ready() {
    return this.registered && !!this.ctx;
  }

  async init(): Promise<void> {
    if (this.ctx) {
      await this.ctx.resume?.();
      return;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    this.ctx = new Ctor();
    if (!this.registered) {
      await SoundTouchNode.register(this.ctx, processorUrl);
      this.registered = true;
    }
    this.gain = this.ctx.createGain();
    this.gain.connect(this.ctx.destination);
    this.stNode = new SoundTouchNode({ context: this.ctx });
    this.stNode.connect(this.gain);
  }

  async decode(blob: Blob): Promise<Decoded> {
    await this.init();
    const arr = await blob.arrayBuffer();
    const buffer = await this.ctx!.decodeAudioData(arr);
    const peaks = computePeaks(buffer, PEAK_BUCKETS);
    return { buffer, peaks };
  }

  loadBuffer(buffer: AudioBuffer, id?: string): void {
    this.stop();
    this.buffer = buffer;
    this.duration = buffer.duration;
    this.currentTime = 0;
    if (id !== undefined) this.loadedTrackId = id;
    this.onTimeUpdate?.(0);
  }

  play(offset?: number): void {
    if (!this.ctx || !this.buffer || !this.stNode) return;
    void this.ctx.resume?.();
    this.stopSource();
    let off = offset ?? this.currentTime;
    if (this.abEnabled && this.abEnd > this.abStart) {
      if (off < this.abStart || off >= this.abEnd) off = this.abStart;
    } else {
      off = Math.max(0, Math.min(off, this.duration || off));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer;
    src.playbackRate.value = this.tempo;
    src.connect(this.stNode);
    if (this.abEnabled && this.abEnd > this.abStart) {
      src.loop = true;
      src.loopStart = this.abStart;
      src.loopEnd = this.abEnd;
    }
    this.stNode.playbackRate.value = this.tempo;
    this.stNode.pitch.value = 1;
    this.stNode.pitchSemitones.value = this.pitch;
    src.onended = () => {
      if (this.source === src && !src.loop && this.playing) {
        this.playing = false;
        this.currentTime = this.duration;
        this.stopRAF();
        this.onEnded?.();
        this.onTimeUpdate?.(this.currentTime);
      }
    };
    try {
      src.start(0, off);
    } catch {
      return;
    }
    this.source = src;
    this.startOffset = off;
    this.startTime = this.ctx.currentTime;
    this.playing = true;
    this.startRAF();
  }

  pause(): void {
    if (!this.playing) return;
    this.currentTime = this.getCurrentTime();
    this.stopSource();
    this.playing = false;
    this.stopRAF();
  }

  stop(): void {
    this.stopSource();
    this.playing = false;
    this.currentTime = 0;
    this.stopRAF();
  }

  seek(time: number): void {
    const wasPlaying = this.playing;
    if (wasPlaying) this.pause();
    this.currentTime = Math.max(0, Math.min(time, this.duration || time));
    this.onTimeUpdate?.(this.currentTime);
    if (wasPlaying) this.play(this.currentTime);
  }

  setPitch(semitones: number): void {
    this.pitch = semitones;
    if (this.stNode) this.stNode.pitchSemitones.value = semitones;
  }

  setTempo(rate: number): void {
    this.tempo = rate;
    if (this.source) this.source.playbackRate.value = rate;
    if (this.stNode) this.stNode.playbackRate.value = rate;
    if (this.playing && this.ctx) {
      this.startOffset = this.getCurrentTime();
      this.startTime = this.ctx.currentTime;
    }
  }

  setVolume(v: number): void {
    if (this.gain) this.gain.gain.value = v;
  }

  setAB(start: number, end: number, enabled: boolean): void {
    this.abStart = start;
    this.abEnd = end;
    this.abEnabled = enabled;
    if (this.source) {
      if (enabled && end > start) {
        this.source.loop = true;
        this.source.loopStart = start;
        this.source.loopEnd = end;
      } else {
        this.source.loop = false;
      }
    }
  }

  getIsPlaying(): boolean {
    return this.playing;
  }

  getCurrentTime(): number {
    if (!this.ctx) return this.currentTime;
    if (!this.playing) return this.currentTime;
    const elapsed = (this.ctx.currentTime - this.startTime) * this.tempo;
    let t = this.startOffset + elapsed;
    if (this.abEnabled && this.abEnd > this.abStart) {
      const span = this.abEnd - this.abStart;
      if (t > this.abEnd || t < this.abStart) {
        t = this.abStart + ((((t - this.abStart) % span) + span) % span);
      }
    } else if (this.duration && t >= this.duration) {
      t = this.duration;
    }
    return t;
  }

  private startRAF(): void {
    const tick = () => {
      if (!this.playing) return;
      this.currentTime = this.getCurrentTime();
      this.onTimeUpdate?.(this.currentTime);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopRAF(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  private stopSource(): void {
    if (this.source) {
      try {
        this.source.onended = null;
        this.source.stop();
      } catch {
        // already stopped
      }
      try {
        this.source.disconnect();
      } catch {
        // ignore
      }
      this.source = null;
    }
  }

  async destroy(): Promise<void> {
    this.stopSource();
    this.stopRAF();
    try {
      this.stNode?.disconnect();
      this.gain?.disconnect();
      await this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.registered = false;
  }
}

export const engine = new AudioEngine();
