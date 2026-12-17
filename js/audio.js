/**
 * Sintetizador Web Audio API leve para efeitos sonoros táteis e retro-arcade.
 * Não requer ficheiros externos de áudio.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, duration, type = 'sine', gainPeak = 0.12, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Clique de interruptor de bit (mais agudo ao ligar, mais grave ao desligar) */
  toggleBit(isOn) {
    this._tone(isOn ? 620 : 340, 0.07, 'triangle', 0.09);
  }

  /** Clique suave de botão/tecla */
  click() {
    this._tone(480, 0.045, 'sine', 0.06);
  }

  /** Resposta correta */
  correct(streak = 1) {
    const pitchBoost = Math.min(streak - 1, 6) * 35;
    this._tone(523.25 + pitchBoost, 0.11, 'triangle', 0.12, 0);
    this._tone(659.25 + pitchBoost, 0.15, 'triangle', 0.12, 0.075);
  }

  /** Resposta incorreta */
  wrong() {
    this._tone(240, 0.14, 'sawtooth', 0.08, 0);
    this._tone(185, 0.2, 'sawtooth', 0.08, 0.1);
  }

  /** Nível concluído / Vitória */
  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.18, 'triangle', 0.13, idx * 0.09);
    });
  }

  /** Desbloquear conquista */
  badge() {
    this._tone(698.46, 0.1, 'sine', 0.11, 0);
    this._tone(880, 0.1, 'sine', 0.11, 0.08);
    this._tone(1174.66, 0.22, 'sine', 0.12, 0.16);
  }

  /** Aviso de tempo quase a terminar */
  tick() {
    this._tone(880, 0.04, 'square', 0.04);
  }
}

export const sound = new SoundEngine();
