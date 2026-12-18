/**
 * Reduce interleaved PCM samples to a fixed number of normalised peak bars for waveform rendering.
 * The result is deterministic for the same input and always lies in [0, 1].
 */
export function computeWaveformPeaks(audio: Float32Array, channels: number, buckets = 160): number[] {
  const ch = Math.max(1, Math.floor(channels) || 1);
  const frames = Math.floor(audio.length / ch);
  if (frames <= 0 || buckets <= 0) return Array.from({ length: Math.max(0, buckets) }, () => 0);
  const peaks: number[] = new Array(buckets);
  let maxPeak = 0;
  for (let b = 0; b < buckets; b += 1) {
    const start = Math.floor((b * frames) / buckets);
    const end = Math.max(start + 1, Math.floor(((b + 1) * frames) / buckets));
    let peak = 0;
    for (let f = start; f < end && f < frames; f += 1) {
      // A light stride keeps long tracks fast while still sampling every region.
      const step = Math.max(1, Math.floor((f - start) / 256) + 1);
      let sum = 0;
      for (let c = 0; c < ch; c += 1) sum += Math.abs(audio[f * ch + c] ?? 0);
      const amp = sum / ch;
      if (amp > peak) peak = amp;
      if (step > 1) f += step - 1;
    }
    peaks[b] = peak;
    if (peak > maxPeak) maxPeak = peak;
  }
  const norm = maxPeak > 1e-6 ? maxPeak : 1;
  return peaks.map((p) => Math.min(1, p / norm));
}
