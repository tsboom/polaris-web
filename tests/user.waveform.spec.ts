import { test, expect } from '@playwright/test';

import { computeWaveform } from '../src/waveform';

// Silence is at 128
function makePeaks(amplitudes: number[]) {
    return Uint8Array.from(amplitudes.flatMap(a => [128 - a, 127 + a]));
}

test('music that is equally loud throughout still goes up and down', () => {
    // Every stretch has a beat at full volume, but some have more in between
    const peaks = makePeaks(Array.from({ length: 8000 }, (_, i) => i % 32 == 0 ? 127 : 60 + 20 * Math.sin(i / 150)));
    const bars = computeWaveform(peaks, 140);
    expect(bars).toHaveLength(140);
    expect(Math.max(...bars)).toBeGreaterThan(0.7);
    expect(Math.min(...bars)).toBeLessThan(0.3);
});

test('silence is flat', () => {
    expect(computeWaveform(makePeaks(Array(4000).fill(0)), 100).every(bar => bar < 0.05)).toBe(true);
});

test('a steady tone has no spikes', () => {
    const bars = computeWaveform(makePeaks(Array(4000).fill(80)), 100);
    expect(Math.max(...bars) - Math.min(...bars)).toBeLessThan(0.05);
});

test('very short and empty songs', () => {
    expect(computeWaveform(makePeaks([10, 100, 40]), 200)).toHaveLength(200);
    expect(computeWaveform(makePeaks([10, 100, 40]), 200).every(bar => bar >= 0 && bar <= 1)).toBe(true);
    expect(computeWaveform(new Uint8Array(), 200)).toEqual([]);
    expect(computeWaveform(makePeaks([10, 100, 40]), 0)).toEqual([]);
});
