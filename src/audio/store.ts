import { create } from "zustand";
import * as db from "./db";
import type { Marker, TrackRecord } from "./types";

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
    if (id) db.updateTrackMeta(id, { pitch: p });
  },

  setTempo: (t) => {
    set({ tempo: t });
    const id = get().currentTrackId;
    if (id) db.updateTrackMeta(id, { tempo: t });
  },

  setAB: (start, end) => {
    set({ abStart: start, abEnd: end });
    const id = get().currentTrackId;
    if (id) db.updateTrackMeta(id, { abStart: start, abEnd: end });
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
    if (id) db.updateTrackMeta(id, { abEnabled: enabled });
  },

  setVolume: (v) => set({ volume: v }),
  setReady: (v) => set({ ready: v }),
  setLoading: (v) => set({ loading: v }),
}));
