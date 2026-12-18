export type ChessSoundType = 'move' | 'capture' | 'castle' | 'check' | 'gameEnd';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'triangle',
  delaySec = 0,
): void {
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + durationSec);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.01);
}

export function playChessMoveSound(soundType: ChessSoundType, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (soundType) {
      case 'move':
        playTone(ctx, 210, 110, 0.065, 0.14, 'triangle');
        break;
      case 'capture':
        playTone(ctx, 320, 95, 0.085, 0.22, 'sawtooth');
        break;
      case 'castle':
        playTone(ctx, 220, 120, 0.06, 0.14, 'triangle', 0);
        playTone(ctx, 260, 140, 0.06, 0.14, 'triangle', 0.075);
        break;
      case 'check':
        playTone(ctx, 560, 420, 0.11, 0.16, 'sine');
        break;
      case 'gameEnd':
        playTone(ctx, 440, 330, 0.14, 0.14, 'sine', 0);
        playTone(ctx, 554, 440, 0.2, 0.14, 'sine', 0.09);
        break;
    }
  } catch {
    // Ignore audio context restrictions gracefully
  }
}
