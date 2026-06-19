export function computePeaks(buffer: AudioBuffer, buckets: number): Float32Array {
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0;
  const len = ch0.length;
  const blockSize = Math.max(1, Math.floor(len / buckets));
  const peaks = new Float32Array(buckets);
  for (let i = 0; i < buckets; i++) {
    const start = i * blockSize;
    const end = Math.min(start + blockSize, len);
    let max = 0;
    for (let j = start; j < end; j++) {
      const v = Math.abs((ch0[j] + ch1[j]) * 0.5);
      if (v > max) max = v;
    }
    peaks[i] = max;
  }
  return peaks;
}

/**
 * 按调门比例对峰值数组重采样到目标宽度，用于波形随调门同步显示。
 * pitchRatio > 1（升调）→ 波形在时间轴上被压缩（更密）。
 */
export function resamplePeaksForPitch(
  peaks: Float32Array,
  pitchRatio: number,
  width: number,
): Float32Array {
  const srcLen = peaks.length;
  const ratio = Math.max(0.05, pitchRatio);
  const out = new Float32Array(width);
  const span = Math.max(1, Math.min(srcLen, Math.floor(srcLen / ratio)));
  for (let x = 0; x < width; x++) {
    const srcPos = (x / width) * span;
    const i = Math.min(srcLen - 1, Math.floor(srcPos));
    out[x] = peaks[i] ?? 0;
  }
  return out;
}
