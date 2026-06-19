import { create } from "zustand";
import * as db from "./db";
import type { BatchResult, Marker, RenameMode, TrackRecord } from "./types";
import { audioBufferToWav, uid } from "@/lib/utils";
import { engine } from "./AudioEngine";

interface PlayerState {
  tracks: TrackRecord[];
  currentTrackId: string | null;
  currentPeaks: Float32Array | null;
  markers: Marker[];

  isPlaying: boolean;
  currentTime: number;
  duration: number;
  pitch: number;
  tempo: number;
  abStart: number;
  abEnd: number;
  abEnabled: boolean;
  volume: number;
  ready: boolean;
  loading: boolean;

  selectedTrackIds: Set<string>;
  lastSelectedIndex: number | null;
  batchResult: BatchResult | null;

  loadTracks: () => Promise<void>;
  addTrack: (t: TrackRecord) => Promise<void>;
  removeTrack: (id: string) => Promise<void>;
  renameTrack: (id: string, name: string) => Promise<void>;
  selectTrack: (id: string | null) => Promise<void>;

  reloadMarkers: (trackId: string) => Promise<void>;
  addMarker: (m: Marker) => Promise<void>;
  updateMarker: (m: Marker) => Promise<void>;
  removeMarker: (id: string) => Promise<void>;

  setCurrentPeaks: (p: Float32Array | null) => void;
  setPlaying: (v: boolean) => void;
  setCurrentTime: (t: number) => void;
  setDuration: (t: number) => void;
  setPitch: (p: number) => void;
  setTempo: (t: number) => void;
  setAB: (start: number, end: number) => void;
  setABPoint: (which: "a" | "b", time: number) => void;
  toggleAB: (v?: boolean) => void;
  setVolume: (v: number) => void;
  setReady: (v: boolean) => void;
  setLoading: (v: boolean) => void;

  toggleSelectTrack: (id: string, index: number, shift?: boolean) => void;
  selectAllTracks: () => void;
  clearSelection: () => void;
  setBatchResult: (r: BatchResult | null) => void;

  batchSetPitch: (ids: string[], pitch: number) => Promise<BatchResult>;
  batchRename: (
    ids: string[],
    mode: RenameMode,
    prefix: string,
    suffix: string,
    search: string,
    replace: string,
  ) => Promise<BatchResult>;
  batchMerge: (orderedIds: string[]) => Promise<BatchResult>;
}

export const usePlayer = create<PlayerState>((set, get) => ({
  tracks: [],
  currentTrackId: null,
  currentPeaks: null,
  markers: [],

  isPlaying: false,
  currentTime: 0,
  duration: 0,
  pitch: 0,
  tempo: 1,
  abStart: 0,
  abEnd: 0,
  abEnabled: false,
  volume: 1,
  ready: false,
  loading: false,

  selectedTrackIds: new Set<string>(),
  lastSelectedIndex: null,
  batchResult: null,

  loadTracks: async () => {
    const tracks = await db.getAllTracks();
    set({ tracks });
  },

  addTrack: async (t) => {
    await db.putTrack(t);
    await get().loadTracks();
  },

  removeTrack: async (id) => {
    await db.deleteTrack(id);
    if (get().currentTrackId === id) {
      set({
        currentTrackId: null,
        currentPeaks: null,
        markers: [],
        isPlaying: false,
        currentTime: 0,
        duration: 0,
      });
    }
    const sel = new Set(get().selectedTrackIds);
    sel.delete(id);
    set({ selectedTrackIds: sel });
    await get().loadTracks();
  },

  renameTrack: async (id, name) => {
    await db.updateTrackMeta(id, { name });
    await get().loadTracks();
  },

  selectTrack: async (id) => {
    if (id === null) {
      set({
        currentTrackId: null,
        currentPeaks: null,
        markers: [],
        isPlaying: false,
        currentTime: 0,
        duration: 0,
      });
      return;
    }
    const track = get().tracks.find((t) => t.id === id);
    if (!track) return;
    set({
      currentTrackId: id,
      pitch: track.pitch,
      tempo: track.tempo,
      abStart: track.abStart,
      abEnd: track.abEnd,
      abEnabled: track.abEnabled,
      duration: track.duration,
      currentTime: 0,
      isPlaying: false,
      currentPeaks: null,
    });
    await get().reloadMarkers(id);
  },

  reloadMarkers: async (trackId) => {
    const markers = await db.getMarkers(trackId);
    set({ markers });
  },

  addMarker: async (m) => {
    await db.putMarker(m);
    await get().reloadMarkers(m.trackId);
  },

  updateMarker: async (m) => {
    await db.putMarker(m);
    await get().reloadMarkers(m.trackId);
  },

  removeMarker: async (id) => {
    const tid = get().currentTrackId;
    await db.deleteMarker(id);
    if (tid) await get().reloadMarkers(tid);
  },

  setCurrentPeaks: (p) => set({ currentPeaks: p }),
  setPlaying: (v) => set({ isPlaying: v }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setDuration: (t) => set({ duration: t }),

  setPitch: (p) => {
    set({ pitch: p });
    const id = get().currentTrackId;
    if (id) void db.updateTrackMeta(id, { pitch: p });
  },

  setTempo: (t) => {
    set({ tempo: t });
    const id = get().currentTrackId;
    if (id) void db.updateTrackMeta(id, { tempo: t });
  },

  setAB: (start, end) => {
    set({ abStart: start, abEnd: end });
    const id = get().currentTrackId;
    if (id) void db.updateTrackMeta(id, { abStart: start, abEnd: end });
  },

  setABPoint: (which, time) => {
    const s = get();
    const start = which === "a" ? time : s.abStart;
    const end = which === "b" ? time : s.abEnd;
    get().setAB(start, end);
  },

  toggleAB: (v) => {
    const enabled = v ?? !get().abEnabled;
    set({ abEnabled: enabled });
    const id = get().currentTrackId;
    if (id) void db.updateTrackMeta(id, { abEnabled: enabled });
  },

  setVolume: (v) => set({ volume: v }),
  setReady: (v) => set({ ready: v }),
  setLoading: (v) => set({ loading: v }),

  toggleSelectTrack: (id, index, shift) => {
    const s = get();
    const next = new Set(s.selectedTrackIds);
    if (shift && s.lastSelectedIndex !== null) {
      const lo = Math.min(s.lastSelectedIndex, index);
      const hi = Math.max(s.lastSelectedIndex, index);
      for (let i = lo; i <= hi; i++) {
        const t = s.tracks[i];
        if (t) next.add(t.id);
      }
    } else {
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
    }
    set({ selectedTrackIds: next, lastSelectedIndex: index });
  },

  selectAllTracks: () => {
    const ids = new Set(get().tracks.map((t) => t.id));
    set({ selectedTrackIds: ids });
  },

  clearSelection: () => {
    set({ selectedTrackIds: new Set(), lastSelectedIndex: null });
  },

  setBatchResult: (r) => set({ batchResult: r }),

  batchSetPitch: async (ids, pitch) => {
    const tracks = get().tracks;
    const items: BatchResult["items"] = [];
    const patches: Array<{ id: string; patch: Partial<TrackRecord> }> = [];
    for (const id of ids) {
      const t = tracks.find((x) => x.id === id);
      if (!t) {
        items.push({ id, name: "(未知)", success: false, error: "曲目不存在" });
        continue;
      }
      try {
        patches.push({ id, patch: { pitch } });
        items.push({ id, name: t.name, success: true });
      } catch (e) {
        items.push({
          id,
          name: t.name,
          success: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }
    if (patches.length > 0) {
      try {
        await db.bulkUpdateTrackMeta(patches);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        for (const p of patches) {
          const item = items.find((x) => x.id === p.id);
          if (item && item.success) {
            item.success = false;
            item.error = msg;
          }
        }
      }
    }
    await get().loadTracks();
    const currentId = get().currentTrackId;
    if (currentId && ids.includes(currentId)) {
      set({ pitch });
    }
    const succeeded = items.filter((x) => x.success).length;
    const result: BatchResult = {
      total: ids.length,
      succeeded,
      failed: ids.length - succeeded,
      items,
      operation: "批量调门",
    };
    set({ batchResult: result });
    return result;
  },

  batchRename: async (ids, mode, prefix, suffix, search, replaceStr) => {
    const tracks = get().tracks;
    const items: BatchResult["items"] = [];
    const patches: Array<{ id: string; patch: Partial<TrackRecord> }> = [];
    for (const id of ids) {
      const t = tracks.find((x) => x.id === id);
      if (!t) {
        items.push({ id, name: "(未知)", success: false, error: "曲目不存在" });
        continue;
      }
      try {
        let newName = t.name;
        if (mode === "prefix") {
          newName = prefix + t.name;
        } else if (mode === "suffix") {
          newName = t.name + suffix;
        } else if (mode === "replace") {
          newName = search ? t.name.split(search).join(replaceStr) : t.name;
        }
        newName = newName.trim() || "(未命名)";
        patches.push({ id, patch: { name: newName } });
        items.push({ id, name: newName, success: true });
      } catch (e) {
        items.push({
          id,
          name: t.name,
          success: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }
    if (patches.length > 0) {
      try {
        await db.bulkUpdateTrackMeta(patches);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        for (const p of patches) {
          const item = items.find((x) => x.id === p.id);
          if (item && item.success) {
            item.success = false;
            item.error = msg;
          }
        }
      }
    }
    await get().loadTracks();
    const succeeded = items.filter((x) => x.success).length;
    const result: BatchResult = {
      total: ids.length,
      succeeded,
      failed: ids.length - succeeded,
      items,
      operation: "批量重命名",
    };
    set({ batchResult: result });
    return result;
  },

  batchMerge: async (orderedIds) => {
    const tracks = get().tracks;
    const items: BatchResult["items"] = [];
    let generatedId: string | null = null;

    try {
      await engine.init();
      const buffers: AudioBuffer[] = [];
      const sourceTrackIds: string[] = [];
      let maxSampleRate = 0;
      let maxChannels = 0;

      for (const id of orderedIds) {
        const t = tracks.find((x) => x.id === id);
        if (!t) {
          items.push({ id, name: "(未知)", success: false, error: "曲目不存在" });
          continue;
        }
        try {
          const decoded = await engine.decode(t.audioBlob);
          buffers.push(decoded.buffer);
          sourceTrackIds.push(id);
          maxSampleRate = Math.max(maxSampleRate, decoded.buffer.sampleRate);
          maxChannels = Math.max(maxChannels, decoded.buffer.numberOfChannels);
          items.push({ id, name: t.name, success: true });
        } catch (e) {
          items.push({
            id,
            name: t.name,
            success: false,
            error: e instanceof Error ? e.message : String(e),
          });
        }
      }

      const validCount = items.filter((i) => i.success && !i.id.startsWith("generated-")).length;
      if (validCount < 2) {
        throw new Error("至少需要2首有效曲目才能合并");
      }

      const win = window as unknown as {
        OfflineAudioContext: typeof OfflineAudioContext;
        webkitOfflineAudioContext?: typeof OfflineAudioContext;
        AudioContext: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const OfflineCtor = win.OfflineAudioContext || win.webkitOfflineAudioContext!;
      const ACtor = win.AudioContext || win.webkitAudioContext!;

      const resampled: AudioBuffer[] = [];
      for (let i = 0; i < buffers.length; i++) {
        if (!items[i].success) continue;
        const buf = buffers[i];
        if (buf.sampleRate !== maxSampleRate || buf.numberOfChannels !== maxChannels) {
          const targetLen = Math.ceil(buf.length * maxSampleRate / buf.sampleRate);
          const offline = new OfflineCtor(maxChannels, targetLen, maxSampleRate);
          const srcBuf = offline.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
          for (let c = 0; c < buf.numberOfChannels; c++) {
            srcBuf.copyToChannel(buf.getChannelData(c), c);
          }
          const srcNode = offline.createBufferSource();
          srcNode.buffer = srcBuf;
          srcNode.connect(offline.destination);
          srcNode.start(0);
          const dest = await offline.startRendering();
          resampled.push(dest);
        } else {
          resampled.push(buf);
        }
      }

      const totalLength = resampled.reduce((sum, b) => sum + b.length, 0);
      const ctx = new ACtor();
      const merged = ctx.createBuffer(maxChannels, totalLength, maxSampleRate);

      let offset = 0;
      const adjustedMergePoints: number[] = [];
      for (let i = 0; i < resampled.length; i++) {
        const buf = resampled[i];
        if (i > 0) {
          adjustedMergePoints.push(offset / maxSampleRate);
        }
        for (let c = 0; c < maxChannels; c++) {
          const srcCh = c < buf.numberOfChannels ? buf.getChannelData(c) : buf.getChannelData(0);
          const destCh = merged.getChannelData(c);
          destCh.set(srcCh, offset);
        }
        offset += buf.length;
      }

      const wav = audioBufferToWav(merged);
      const ts = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const name = `合集_${ts.getFullYear()}${pad(ts.getMonth() + 1)}${pad(ts.getDate())}_${pad(ts.getHours())}${pad(ts.getMinutes())}${pad(ts.getSeconds())}`;
      generatedId = uid();

      const firstSource = tracks.find((t) => t.id === sourceTrackIds[0]);
      const newTrack: TrackRecord = {
        id: generatedId,
        name,
        duration: merged.duration,
        sampleRate: merged.sampleRate,
        channels: merged.numberOfChannels,
        mimeType: "audio/wav",
        size: wav.size,
        pitch: firstSource?.pitch ?? 0,
        tempo: firstSource?.tempo ?? 1,
        abStart: firstSource?.abStart ?? 0,
        abEnd: firstSource?.abEnd ?? 0,
        abEnabled: false,
        createdAt: Date.now(),
        mergePoints: adjustedMergePoints,
        sourceTrackIds,
        audioBlob: wav,
      };
      items.push({ id: generatedId, name, success: true });
      await db.putTrack(newTrack);

      const allMarkers: Marker[] = [];
      let cumTime = 0;
      let bufferIdx = 0;
      for (let i = 0; i < orderedIds.length; i++) {
        if (!items[i].success) continue;
        const srcId = orderedIds[i];
        const curBuf = resampled[bufferIdx++];
        if (!curBuf) continue;
        const markers = await db.getMarkers(srcId);
        for (const m of markers) {
          allMarkers.push({
            ...m,
            id: uid(),
            trackId: generatedId,
            time: m.time + cumTime,
          });
        }
        cumTime += curBuf.duration;
      }
      if (allMarkers.length > 0) {
        await db.bulkPutMarkers(allMarkers);
      }
      await get().loadTracks();
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : String(e);
      if (generatedId) {
        const last = items[items.length - 1];
        if (last.id === generatedId) {
          last.success = false;
          last.error = errMsg;
        } else {
          items.push({ id: "", name: "合并结果", success: false, error: errMsg });
        }
      } else {
        items.push({ id: "", name: "合并操作", success: false, error: errMsg });
      }
    }

    const succeeded = items.filter((x) => x.success).length;
    const result: BatchResult = {
      total: orderedIds.length,
      succeeded,
      failed: items.length - succeeded,
      items,
      operation: "批量合并",
    };
    set({ batchResult: result });
    return result;
  },
}));
