export interface Marker {
  id: string;
  trackId: string;
  time: number;
  banshi: string;
  label: string;
}

export interface TrackMeta {
  id: string;
  name: string;
  duration: number;
  sampleRate: number;
  channels: number;
  mimeType: string;
  size: number;
  pitch: number;
  tempo: number;
  abStart: number;
  abEnd: number;
  abEnabled: boolean;
  createdAt: number;
  mergePoints?: number[];
  sourceTrackIds?: string[];
}

export type RenameMode = "prefix" | "suffix" | "replace";

export interface BatchResultItem {
  id: string;
  name: string;
  success: boolean;
  error?: string;
}

export interface BatchResult {
  total: number;
  succeeded: number;
  failed: number;
  items: BatchResultItem[];
  operation: string;
}

export interface TrackRecord extends TrackMeta {
  audioBlob: Blob;
}

export const BANSHI_OPTIONS = [
  "导板",
  "回龙",
  "原板",
  "慢板",
  "快三眼",
  "慢三眼",
  "流水",
  "二六",
  "散板",
  "摇板",
  "垛板",
  "快板",
] as const;

export type Banshi = (typeof BANSHI_OPTIONS)[number];

export const PITCH_MIN = -6;
export const PITCH_MAX = 6;
export const PITCH_STEP = 0.05;
export const TEMPO_MIN = 0.5;
export const TEMPO_MAX = 1.5;
export const PEAK_BUCKETS = 1800;
