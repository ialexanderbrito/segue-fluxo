// Sintetizador leve de efeitos sonoros via Web Audio API para o Modo Presencial (Telão / TV)

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainValue = 0.14,
  delay = 0,
  endFreq?: number
) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      now + duration
    );
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainValue, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const tvSounds = {
  /** Som alegre de bolha/entrada quando um jogador entra no lobby */
  playPlayerJoin(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.11, 'sine', 0.14, 0, 659.25);
    playTone(659.25, 0.16, 'triangle', 0.12, 0.08, 880);
  },

  /** Tique-taque nos últimos segundos do timer */
  playTick(muted: boolean, urgent = false) {
    if (muted) return;
    playTone(urgent ? 980 : 720, 0.06, 'square', urgent ? 0.09 : 0.05, 0);
  },

  /** Acorde curto quando todos enviaram resposta */
  playAllAnswered(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.18, 'triangle', 0.12, 0);
    playTone(659.25, 0.2, 'triangle', 0.12, 0.07);
    playTone(783.99, 0.28, 'triangle', 0.14, 0.14);
  },

  /** Tambor / pulso de suspense antes da revelação dramática */
  playSuspensePulse(muted: boolean) {
    if (muted) return;
    playTone(130, 0.18, 'triangle', 0.18, 0, 75);
    playTone(145, 0.2, 'triangle', 0.18, 0.22, 85);
  },

  /** Som divertido de peixe/splash para quem ficou fora da maioria */
  playFishPenalty(muted: boolean) {
    if (muted) return;
    playTone(392, 0.18, 'sawtooth', 0.09, 0, 311);
    playTone(311, 0.26, 'sawtooth', 0.09, 0.16, 207);
  },

  /** Som brilhante para revelar o fluxo vencedor */
  playMajorityWin(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.16, 'triangle', 0.14, 0);
    playTone(659.25, 0.16, 'triangle', 0.14, 0.09);
    playTone(783.99, 0.2, 'triangle', 0.14, 0.18);
    playTone(1046.5, 0.36, 'sine', 0.16, 0.27);
  },

  /** Fanfarra final quando o jogo termina */
  playVictoryFanfare(muted: boolean) {
    if (muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.11, 0.22, 0.33, 0.5, 0.62];
    const durations = [0.14, 0.14, 0.14, 0.22, 0.12, 0.48];
    notes.forEach((n, i) => {
      playTone(n, durations[i], 'triangle', 0.15, delays[i]);
    });
  },
};
